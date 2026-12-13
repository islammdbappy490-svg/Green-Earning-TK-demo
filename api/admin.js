/*
 * Vercel API: POST /api/admin   body: { initData, action, p }
 * শুধু ADMIN_IDS-এ থাকা Telegram ID এখানে ঢুকতে পারে (সার্ভারে যাচাই হয়)।
 * Environment Variables: BOT_TOKEN, ADMIN_BOT_TOKEN (অ্যাডমিন বট আলাদা হলে), FIREBASE_SERVICE_ACCOUNT, ADMIN_IDS (কমা দিয়ে, যেমন 123456789,987654321)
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

    switch (action) {
      case 'stats': {
        const col = db.collection('users');
        const [c, b, v, w] = await Promise.all([
          col.count().get(),
          col.aggregate({ bal: AggregateField.sum('balance') }).get(),
          col.aggregate({ views: AggregateField.sum('adViews') }).get(),
          db.collection('withdrawals').where('status', '==', 'Pending').count().get(),
        ]);
        return res.json({ users: c.data().count, balance: b.data().bal || 0, views: v.data().views || 0, pending: w.data().count });
      }
      case 'users': {
        const q = String(p.q || '').replace(/\D/g, '');
        const snaps = q ? [await db.collection('users').doc('tg_' + q).get()] : (await db.collection('users').orderBy('lastLogin', 'desc').limit(30).get()).docs;
        return res.json({ users: snaps.filter((s) => s.exists).map((s) => { const x = s.data(); return { uid: s.id, name: x.name, username: x.username, balance: x.balance || 0, adViews: x.adViews || 0, ts: ms(x.lastLogin) }; }) });
      }
      case 'adjust': {
        const uid = String(p.uid || ''), n = Number(p.amount);
        if (!/^tg_\d{1,20}$/.test(uid) || !Number.isFinite(n) || !n || Math.abs(n) > 1e6) throw bad('UID বা পরিমাণ ঠিক নয়');
        const ref = db.collection('users').doc(uid);
        const out = await db.runTransaction(async (tx) => {
          const s = await tx.get(ref);
          if (!s.exists) throw bad('ইউজার পাওয়া যায়নি', 404);
          const old = s.data().balance || 0, nb = Math.max(0, +(old + n).toFixed(2));
          tx.update(ref, { balance: nb });
          tx.set(ref.collection('txns').doc(), { t: nb >= old ? 'bonus' : 'adjust', a: +(nb - old).toFixed(2), n: 'Admin adjustment', ts: FV.serverTimestamp(), by });
          return nb;
        });
        return res.json({ balance: out });
      }
      case 'withdrawals': {
        const st = ['Pending', 'Approved', 'Rejected'].includes(p.status) ? p.status : null;
        const snap = await (st ? db.collection('withdrawals').where('status', '==', st) : db.collection('withdrawals')).limit(100).get();
        const list = snap.docs.map((s) => ({ id: s.id, ...s.data(), createdAt: ms(s.data().createdAt) })).sort((a, b) => b.createdAt - a.createdAt);
        return res.json({ list });
      }
      case 'wdSet': {
        if (!['Approved', 'Rejected'].includes(p.status)) throw bad('status ভুল');
        const ref = db.collection('withdrawals').doc(String(p.id || 'x'));
        await db.runTransaction(async (tx) => {
          const s = await tx.get(ref);
          if (!s.exists || s.data().status !== 'Pending') throw bad('অনুরোধটি আর Pending নেই');
          const w = s.data(), ur = db.collection('users').doc(String(w.uid));
          const us = p.status === 'Rejected' ? await tx.get(ur) : null;
          if (us && us.exists) tx.update(ur, { balance: FV.increment(Number(w.amount) || 0) });
          tx.update(ref, { status: p.status, reviewedBy: by, reviewedAt: FV.serverTimestamp() });
        });
        return res.json({ ok: true });
      }
      case 'tickets': {
        const snap = await db.collection('tickets').where('status', '==', 'Open').limit(100).get();
        return res.json({ list: snap.docs.map((s) => ({ id: s.id, ...s.data(), createdAt: ms(s.data().createdAt) })).sort((a, b) => b.createdAt - a.createdAt) });
      }
      case 'ticketResolve': {
        await db.collection('tickets').doc(String(p.id || 'x')).update({ status: 'Resolved', resolvedBy: by });
        return res.json({ ok: true });
      }
      case 'getConfig': {
        const s = await cfgRef.get();
        return res.json({ config: s.exists ? s.data() : null });
      }
      case 'saveConfig': {
        const types = (Array.isArray(p.adTypes) ? p.adTypes : []).slice(0, 20).map((t) => {
          const min = num(t.min, 0, 100000, 0);
          return { id: String(t.id || '').replace(/[^\w-]/g, '').slice(0, 24) || 'ad', name: String(t.name || 'Ad').slice(0, 24), sec: num(t.sec, 3, 60, 5), min, max: Math.max(min, num(t.max, 0, 100000, min)), limit: num(t.limit, 0, 1000, 0), on: !!t.on };
        });
        if (!types.length) throw bad('অন্তত একটি বিজ্ঞাপন রাখুন');
        await cfgRef.set({ adTypes: types, dailyLimit: num(p.dailyLimit, 0, 1000, 10), refBonus: num(p.refBonus, 0, 100000, 20), updatedBy: by, updatedAt: FV.serverTimestamp() }, { merge: true });
        return res.json({ ok: true });
      }
      default: throw bad('অজানা action');
    }
  } catch (e) {
    if (!e.user) console.error(e);
    return res.status(e.status || 500).json({ error: e.user ? e.message : (isAdmin ? 'server error: ' + String(e.message).slice(0, 600) : 'server error') });
  }
};
