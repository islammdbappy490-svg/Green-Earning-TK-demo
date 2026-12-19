/*
 * Vercel API: POST /api/admin   body: { initData, action, p }
 * শুধু ADMIN_IDS-এ থাকা Telegram ID ঢুকতে পারে। Env: BOT_TOKEN, ADMIN_BOT_TOKEN (অ্যাডমিন বট আলাদা হলে), FIREBASE_SERVICE_ACCOUNT, ADMIN_IDS
 */
const crypto = require('crypto');
const admin = require('firebase-admin');
const { AggregateField } = require('firebase-admin/firestore');

function init() {
  if (admin.apps.length) return;
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
}
function verify(initData, botToken) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const dcs = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calc = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
  const a = Buffer.from(calc, 'hex'), b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const ad = Number(params.get('auth_date') || 0);
  if (!ad || Date.now() / 1000 - ad > 86400) return null;
  try { const u = JSON.parse(params.get('user') || 'null'); return u && u.id ? u : null; } catch { return null; }
}
const bad = (m, status = 400) => Object.assign(new Error(m), { user: true, status });
const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
const num = (x, lo, hi, d) => { x = Math.floor(Number(x)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
const dec = (x, lo, hi, d) => { x = Number(x); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, +x.toFixed(2))) : d; };
const today = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
const weekKey = (day) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
const r2 = (n) => +Number(n).toFixed(2);
const UID = /^tg_\d{1,20}$/;
const link = (x) => { x = String(x || '').trim().slice(0, 200); if (x && !/^https?:\/\/\S+$/.test(x)) throw bad('লিংক https:// দিয়ে শুরু হতে হবে'); return x; };
async function tgSend(chatId, text) {
  try { await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chatId, text }) }); } catch (e) { /* ইউজার বট চালু না করলে ব্যর্থ হতে পারে, সমস্যা নেই */ }
}

module.exports = async (req, res) => {
  let isAdmin = false;
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const { initData, action, p = {} } = req.body || {};
    if (typeof initData !== 'string' || initData.length < 20 || initData.length > 4096) throw bad('Telegram-এর ভেতর থেকে খুলুন');
    const { BOT_TOKEN, FIREBASE_SERVICE_ACCOUNT, ADMIN_IDS } = process.env;
    if (!BOT_TOKEN || !FIREBASE_SERVICE_ACCOUNT || !ADMIN_IDS) throw bad('সার্ভারে ADMIN_IDS/BOT_TOKEN/FIREBASE_SERVICE_ACCOUNT সেট নেই', 500);
    const user = [BOT_TOKEN, process.env.ADMIN_BOT_TOKEN].filter(Boolean).map((t) => verify(initData, t)).find(Boolean);
    if (!user) throw bad('Telegram যাচাই ব্যর্থ', 401);
    if (!ADMIN_IDS.split(',').map((s) => s.trim()).includes(String(user.id))) throw bad('আপনি অ্যাডমিন নন', 403);

    isAdmin = true;
    init();
    const db = admin.firestore(), FV = admin.firestore.FieldValue, by = String(user.id);
    const cfgRef = db.collection('config').doc('app');
    const uidOf = () => { const u = String(p.uid || ''); if (!UID.test(u)) throw bad('UID ঠিক নয়'); return u; };
    const ok = (x = {}) => res.json({ ok: true, ...x });

    switch (action) {
      case 'stats': {
        const col = db.collection('users');
        const [c, b, v, w, bn] = await Promise.all([
          col.count().get(),
          col.aggregate({ bal: AggregateField.sum('balance') }).get(),
          col.aggregate({ views: AggregateField.sum('adViews') }).get(),
          db.collection('withdrawals').where('status', '==', 'Pending').count().get(),
          col.where('banned', '==', true).count().get(),
        ]);
        return res.json({ users: c.data().count, balance: b.data().bal || 0, views: v.data().views || 0, pending: w.data().count, banned: bn.data().count });
      }
      case 'users': {
        const q = String(p.q || '').replace(/\D/g, '');
        const snaps = q ? [await db.collection('users').doc('tg_' + q).get()] : (await db.collection('users').orderBy('lastLogin', 'desc').limit(30).get()).docs;
        return res.json({ users: snaps.filter((s) => s.exists).map((s) => { const x = s.data(); return { uid: s.id, name: x.name, username: x.username, balance: x.balance || 0, adViews: x.adViews || 0, banned: !!x.banned, ts: ms(x.lastLogin) }; }) });
      }
      case 'userInfo': {
        const uid = uidOf(), ref = db.collection('users').doc(uid), s = await ref.get();
        if (!s.exists) throw bad('ইউজার পাওয়া যায়নি', 404);
        const u = s.data();
        const [refs, wds, tx, rl] = await Promise.all([
          db.collection('users').where('referredBy', '==', uid).count().get(),
          db.collection('withdrawals').where('uid', '==', uid).limit(100).get(),
          ref.collection('txns').orderBy('ts', 'desc').limit(15).get(),
          db.collection('users').where('referredBy', '==', uid).limit(30).get(),
        ]);
        const wd = wds.docs.map((d) => d.data());
        const sum = (st) => wd.filter((w) => w.status === st).reduce((a, w) => a + (w.amount || 0), 0);
        return res.json({ user: { uid, tgId: u.tgId, name: u.name, username: u.username, balance: u.balance || 0, adViews: u.adViews || 0, banned: !!u.banned, banMsg: u.banMsg || '',
          refCount: refs.data().count, referrals: rl.docs.map((d) => ({ uid: d.id, name: d.data().name || '', adViews: d.data().adViews || 0, paid: !!d.data().refPaid, banned: !!d.data().banned, createdAt: ms(d.data().createdAt) })), refEarned: u.refEarned || 0, referredBy: u.referredBy || '', adStats: u.adStats || {}, withdrawn: sum('Approved'), pending: sum('Pending'),
          createdAt: ms(u.createdAt), lastLogin: ms(u.lastLogin), txns: tx.docs.map((d) => ({ ...d.data(), ts: ms(d.data().ts) })) } });
      }
      case 'adjust': {
        const uid = uidOf(), n = Number(p.amount);
        if (!Number.isFinite(n) || !n || Math.abs(n) > 1e6) throw bad('পরিমাণ ঠিক নয়');
        const ref = db.collection('users').doc(uid);
        const out = await db.runTransaction(async (tx) => {
          const s = await tx.get(ref);
          if (!s.exists) throw bad('ইউজার পাওয়া যায়নি', 404);
          const old = s.data().balance || 0, nb = Math.max(0, +(old + n).toFixed(2));
          const upd = { balance: nb };
          if (n < 0) { // পয়েন্ট কাটলে লিডারবোর্ডের আয়ও (Today / Weekly / All Time) সমান কমে
            const u = s.data(), ded = -n, day = today(), wk = weekKey(day);
            const base = u.earnTotal != null ? u.earnTotal : Object.values(u.adStats || {}).reduce((a, x) => a + (x.pts || 0), 0);
            upd.earnTotal = Math.max(0, r2(base - ded));
            upd.earnDay = { [day]: Math.max(0, r2(((u.earnDay || {})[day] || 0) - ded)) };
            upd.earnWeek = { [wk]: Math.max(0, r2(((u.earnWeek || {})[wk] || 0) - ded)) };
          }
          tx.update(ref, upd);
          tx.set(ref.collection('txns').doc(), { t: nb >= old ? 'bonus' : 'adjust', a: +(nb - old).toFixed(2), n: 'Admin adjustment', ts: FV.serverTimestamp(), by });
          return nb;
        });
        return res.json({ balance: out });
      }
      case 'resetEarn': { // লিডারবোর্ডের আয় শূন্য (ব্যালেন্সে হাত পড়ে না)
        const ref = db.collection('users').doc(uidOf());
        if (!(await ref.get()).exists) throw bad('ইউজার পাওয়া যায়নি', 404);
        await ref.update({ earnTotal: 0, earnDay: {}, earnWeek: {} });
        return ok();
      }
      case 'ban': {
        const uid = uidOf(), banned = !!p.banned;
        await db.collection('users').doc(uid).update({ banned, banMsg: banned ? String(p.msg || '').slice(0, 200) : '' });
        return ok();
      }
      case 'withdrawals': {
        const st = ['Pending', 'Approved', 'Rejected'].includes(p.status) ? p.status : null;
        const snap = await (st ? db.collection('withdrawals').where('status', '==', st) : db.collection('withdrawals')).limit(100).get();
        return res.json({ list: snap.docs.map((s) => ({ id: s.id, ...s.data(), createdAt: ms(s.data().createdAt) })).sort((a, b) => b.createdAt - a.createdAt) });
      }
      case 'wdSet': {
        if (!['Approved', 'Rejected'].includes(p.status)) throw bad('status ভুল');
        const msg = String(p.msg || '').trim().slice(0, 300);
        const ref = db.collection('withdrawals').doc(String(p.id || 'x'));
        let w;
        await db.runTransaction(async (tx) => {
          const s = await tx.get(ref);
          if (!s.exists || s.data().status !== 'Pending') throw bad('অনুরোধটি আর Pending নেই');
          w = s.data();
          const ur = db.collection('users').doc(String(w.uid));
          const us = p.status === 'Rejected' ? await tx.get(ur) : null;
          if (us && us.exists) tx.update(ur, { balance: FV.increment(Number(w.amount) || 0) });
          tx.update(ref, { status: p.status, reviewedBy: by, reviewedAt: FV.serverTimestamp(), adminMsg: msg });
        });
        const head = p.status === 'Approved' ? `✅ আপনার ${w.amount} Points (${w.method}) উইথড্র অনুমোদিত হয়েছে।` : `❌ আপনার ${w.amount} Points উইথড্র বাতিল হয়েছে, Points ফেরত দেওয়া হয়েছে।`;
        const text = head + (msg ? '\n' + msg : '');
        await db.collection('users').doc(String(w.uid)).collection('inbox').add({ title: p.status === 'Approved' ? 'Withdraw Approved' : 'Withdraw Rejected', text, read: false, style: p.status === 'Approved' ? 'ok' : 'bad', createdAt: FV.serverTimestamp() });
        await tgSend(String(w.uid).replace('tg_', ''), text);
        return ok();
      }
      case 'notice': {
        const title = String(p.title || '').trim().slice(0, 60), text = String(p.text || '').trim().slice(0, 600);
        const style = ['info', 'promo', 'warn'].includes(p.style) ? p.style : 'info';
        let banner = '';
        if (p.banner) { banner = String(p.banner); if (banner.length > 300000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(banner)) throw bad('ব্যানার ছবি ঠিক নয় বা অনেক বড়'); }
        const btnLink = link(p.btnLink), btnText = btnLink ? String(p.btnText || '').trim().slice(0, 24) : '';
        if (btnLink && !btnText) throw bad('বাটনের লেখা দিন');
        if (!text && !banner) throw bad('নোটিশের লেখা বা ব্যানার দিন');
        const extra = { style, banner, btnText, btnLink };
        if (p.kind === 'personal') {
          const uid = uidOf();
          if (!(await db.collection('users').doc(uid).get()).exists) throw bad('ইউজার পাওয়া যায়নি', 404);
          await db.collection('users').doc(uid).collection('inbox').add({ title, text, read: false, createdAt: FV.serverTimestamp(), ...extra });
          if (p.telegram && text) await tgSend(uid.replace('tg_', ''), (title ? title + '\n' : '') + text);
        } else {
          await db.collection('notices').add({ title, text, active: true, createdAt: FV.serverTimestamp(), by, ...extra });
        }
        return ok();
      }
      case 'notices': {
        const snap = await db.collection('notices').where('active', '==', true).limit(30).get();
        return res.json({ list: snap.docs.map((s) => { const { banner, ...d } = s.data(); return { id: s.id, ...d, hasBanner: !!banner, createdAt: ms(d.createdAt) }; }).sort((a, b) => b.createdAt - a.createdAt) });
      }
      case 'noticeDel': {
        await db.collection('notices').doc(String(p.id || 'x')).update({ active: false });
        return ok();
      }
      case 'tickets': {
        const snap = await db.collection('tickets').where('status', '==', 'Open').limit(100).get();
        return res.json({ list: snap.docs.map((s) => ({ id: s.id, ...s.data(), createdAt: ms(s.data().createdAt) })).sort((a, b) => b.createdAt - a.createdAt) });
      }
      case 'ticketResolve': {
        await db.collection('tickets').doc(String(p.id || 'x')).update({ status: 'Resolved', resolvedBy: by });
        return ok();
      }
      case 'getConfig': {
        const s = await cfgRef.get();
        return res.json({ config: s.exists ? s.data() : null });
      }
      case 'saveConfig': { // শুধু যে ফিল্ডগুলো পাঠানো হয়েছে সেগুলোই বদলায়
        const upd = { updatedBy: by, updatedAt: FV.serverTimestamp() };
        if (p.adTypes !== undefined) {
          const types = (Array.isArray(p.adTypes) ? p.adTypes : []).slice(0, 20).map((t) => {
            const min = num(t.min, 0, 100000, 0);
            return { id: String(t.id || '').replace(/[^\w-]/g, '').slice(0, 24) || 'ad', name: String(t.name || 'Ad').slice(0, 24), sec: num(t.sec, 3, 60, 5), min, max: Math.max(min, num(t.max, 0, 100000, min)), limit: num(t.limit, 0, 1000, 0), on: !!t.on };
          });
          if (!types.length) throw bad('অন্তত একটি বিজ্ঞাপন রাখুন');
          upd.adTypes = types;
        }
        if (p.slotTypes !== undefined) {
          const st = (Array.isArray(p.slotTypes) ? p.slotTypes : []).slice(0, 10).map((t) => {
            const min = num(t.min, 0, 100000, 0);
            return { id: String(t.id || '').replace(/[^\w-]/g, '').slice(0, 24) || 'slot', name: String(t.name || 'Slot').slice(0, 24), sec: num(t.sec, 3, 60, 10), min, max: Math.max(min, num(t.max, 0, 100000, min)), limit: num(t.limit, 1, 1000, 10), on: !!t.on };
          });
          if (!st.length) throw bad('অন্তত একটি স্লট রাখুন');
          upd.slotTypes = st;
        }
        if (p.inApp !== undefined && p.inApp && typeof p.inApp === 'object') {
          const a = p.inApp;
          upd.inApp = { on: !!a.on, frequency: num(a.frequency, 1, 50, 2), capping: dec(a.capping, 0, 24, 0.1), interval: num(a.interval, 0, 3600, 30), timeout: num(a.timeout, 0, 60, 5), everyPage: !!a.everyPage };
        }
        if (p.popup !== undefined && p.popup && typeof p.popup === 'object') {
          const a = p.popup, title = String(a.title || '').trim().slice(0, 60), text = String(a.text || '').trim().slice(0, 800);
          const banner = String(a.banner || '');
          if (banner && (banner.length > 300000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(banner))) throw bad('ব্যানার ছবি ঠিক নয় বা বেশি বড়');
          const btnText = String(a.btnText || '').trim().slice(0, 24), btnLink = link(a.btnLink);
          if (btnLink && !btnText) throw bad('লিংক দিলে বাটনের লেখাও দিন');
          if (a.on && !title && !text && !banner) throw bad('চালু করতে শিরোনাম, লেখা বা ছবি দিন');
          upd.popup = { on: !!a.on, style: ['info', 'promo', 'warn', 'ok'].includes(a.style) ? a.style : 'info', title, text, banner, btnText, btnLink, maxTotal: num(a.maxTotal, 0, 1000, 0), perDay: num(a.perDay, 0, 100, 0), rev: Date.now() };
        }
        if (p.direct !== undefined && p.direct && typeof p.direct === 'object') {
          const a = p.direct, url = link(a.url);
          if (a.on && !url) throw bad('চালু করতে Direct Link দিন');
          upd.direct = { on: !!a.on, url, every: num(a.every, 1, 50, 1), perDay: num(a.perDay, 0, 500, 0) };
        }
        if (p.slotLimit !== undefined) upd.slotLimit = num(p.slotLimit, 0, 10000, 100);
        if (p.dailyLimit !== undefined) upd.dailyLimit = num(p.dailyLimit, 0, 1000, 10);
        if (p.refBonus !== undefined) upd.refBonus = dec(p.refBonus, 0, 100000, 20);
        if (p.refMinAds !== undefined) upd.refMinAds = num(p.refMinAds, 0, 100, 5);
        if (p.refDailyMax !== undefined) upd.refDailyMax = num(p.refDailyMax, 0, 1000, 0);
        if (p.appLink !== undefined) upd.appLink = link(p.appLink).replace(/[?#].*$/, '').replace(/\/+$/, '');
        if (p.refPercent !== undefined) upd.refPercent = dec(p.refPercent, 0, 100, 0);
        if (p.rate !== undefined) { const r = Number(p.rate); if (!Number.isFinite(r) || r <= 0 || r > 1000) throw bad('রেট ঠিক নয়'); upd.rate = +r.toFixed(6); }
        if (p.minWd !== undefined) upd.minWd = num(p.minWd, 1, 1000000, 100);
        for (const k of ['slotsEnabled', 'adsEnabled', 'maintOn', 'chRequired']) if (typeof p[k] === 'boolean') upd[k] = p[k];
        if (p.maintMsg !== undefined) upd.maintMsg = String(p.maintMsg).slice(0, 200);
        if (p.wdNotice !== undefined) upd.wdNotice = String(p.wdNotice).trim().slice(0, 600);
        if (p.supportLink !== undefined) upd.supportLink = link(p.supportLink);
        if (p.chLink !== undefined) upd.chLink = link(p.chLink);
        if (p.chUsername !== undefined) { const c = String(p.chUsername).trim().replace(/^@/, ''); if (!/^[A-Za-z0-9_]{0,40}$/.test(c)) throw bad('চ্যানেলের username ঠিক নয়'); upd.chUsername = c; }
        await cfgRef.set(upd, { merge: true });
        return ok();
      }
      default: throw bad('অজানা action');
    }
  } catch (e) {
    if (!e.user) console.error(e);
    return res.status(e.status || 500).json({ error: e.user ? e.message : (isAdmin ? 'server error: ' + String(e.message).slice(0, 600) : 'server error') });
  }
};
