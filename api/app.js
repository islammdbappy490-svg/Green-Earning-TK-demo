/*
 * Vercel API: POST /api/app   body: { initData, action, p }
 * ইউজার অ্যাপের সব আসল কাজ এখানে। Env: BOT_TOKEN, FIREBASE_SERVICE_ACCOUNT
 */
const crypto = require('crypto');
const admin = require('firebase-admin');

const MIN_WD = 100, CHECKIN_BONUS = 5, METHODS = ['bKash', 'Nagad', 'Rocket'];
const DEF_SLOT = [{ id: 'slot1', name: 'Slot Ad', sec: 10, min: 10, max: 30, limit: 100, on: true }];
const DEF_TYPES = [
  { id: 'quick', name: 'Quick Video', sec: 5, min: 10, max: 20, limit: 5, on: true },
  { id: 'full', name: 'Full Video', sec: 10, min: 20, max: 35, limit: 3, on: true },
  { id: 'bonus', name: 'Bonus Ad', sec: 15, min: 30, max: 50, limit: 2, on: true },
];
const today = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10); // বাংলাদেশ সময়
const bad = (m, status = 400) => Object.assign(new Error(m), { user: true, status });
const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
const r2 = (n) => +Number(n).toFixed(2);
// সপ্তাহ শুরু সোমবার (বাংলাদেশ তারিখ ধরে)
const weekKey = (day) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
// মোট আয়: নতুন ফিল্ড না থাকলে আগের adStats থেকে ধরা হয়
const earnBase = (u) => u.earnTotal != null ? u.earnTotal : Object.values(u.adStats || {}).reduce((a, x) => a + (x.pts || 0), 0);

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
  if (!ad || Date.now() / 1000 - ad > 86400 * 7) return null;
  try { const u = JSON.parse(params.get('user') || 'null'); return u && u.id ? { user: u, start: params.get('start_param') || '' } : null; } catch { return null; }
}
// চ্যানেলে আছে কিনা। বট চ্যানেলের অ্যাডমিন না হলে (কনফিগ ভুল) কাউকে আটকানো হয় না।
async function isMember(username, id) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/getChatMember?chat_id=${encodeURIComponent('@' + username)}&user_id=${id}`);
    const j = await r.json();
    if (!j.ok) { console.error('getChatMember', j.description); return true; }
    const st = j.result.status;
    return ['member', 'administrator', 'creator'].includes(st) || (st === 'restricted' && !!j.result.is_member);
  } catch { return true; }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const { initData, action, p = {} } = req.body || {};
    if (typeof initData !== 'string' || initData.length < 20 || initData.length > 4096) throw bad('Telegram-এর ভেতর থেকে খুলুন');
    if (!process.env.BOT_TOKEN || !process.env.FIREBASE_SERVICE_ACCOUNT) throw bad('সার্ভার কনফিগ নেই', 500);
    const v = verify(initData, process.env.BOT_TOKEN);
    if (!v) throw bad('Telegram যাচাই ব্যর্থ', 401);

    init();
    const db = admin.firestore(), FV = admin.firestore.FieldValue;
    const tgId = String(v.user.id), uid = 'tg_' + tgId, ref = db.collection('users').doc(uid);
    const day = today(), wk = weekKey(day);

    if (!(await ref.get()).exists) {
      let referredBy = '';
      const sp = v.start.replace(/\D/g, '').slice(0, 20);
      if (sp && sp !== tgId && (await db.collection('users').doc('tg_' + sp).get()).exists) referredBy = 'tg_' + sp;
      try {
        await ref.create({ tgId, name: String(v.user.first_name || 'User').slice(0, 20), username: String(v.user.username || '').slice(0, 40),
          balance: 0, adViews: 0, adsToday: 0, adsDay: '', adsByType: {}, adStats: {}, checkin: '', referredBy, refPaid: false, refGave: 0, refEarned: 0, nameEdited: false,
          lastNoticeTs: Date.now(), createdAt: FV.serverTimestamp(), lastLogin: FV.serverTimestamp() });
      } catch (e) { if (!/ALREADY_EXISTS|already exists/i.test(String(e.message))) throw e; }
    }
    const cfgSnap = await db.collection('config').doc('app').get(), cfg = cfgSnap.exists ? cfgSnap.data() : {};
    const types = Array.isArray(cfg.adTypes) && cfg.adTypes.length ? cfg.adTypes : DEF_TYPES;
    const dailyLimit = cfg.dailyLimit != null ? cfg.dailyLimit : 10, refBonus = cfg.refBonus != null ? cfg.refBonus : 20;
    const slotTypes = Array.isArray(cfg.slotTypes) && cfg.slotTypes.length ? cfg.slotTypes : DEF_SLOT, slotLimit = cfg.slotLimit != null ? cfg.slotLimit : 100, slotsEnabled = cfg.slotsEnabled !== false;
    // মোট সীমা কখনো চালু স্লট ঘরের যোগফলের বেশি হবে না (৩০০ বনাম ২০০ গরমিল ঠিক করে)
    const slotCap = slotTypes.filter((t) => t.on).reduce((s, t) => s + (t.limit || 0), 0), slotEff = Math.min(slotLimit, slotCap);
    const ia = cfg.inApp || {};
    const inApp = { on: ia.on === true, frequency: ia.frequency != null ? ia.frequency : 2, capping: ia.capping != null ? ia.capping : 0.1, interval: ia.interval != null ? ia.interval : 30, timeout: ia.timeout != null ? ia.timeout : 5, everyPage: ia.everyPage === true };
    const pp = cfg.popup || {}, dl = cfg.direct || {};
    const rate = cfg.rate > 0 ? cfg.rate : 0.1, refPercent = cfg.refPercent || 0, refMinAds = cfg.refMinAds != null ? cfg.refMinAds : 5, refDailyMax = cfg.refDailyMax || 0, minWd = cfg.minWd || MIN_WD, adsEnabled = cfg.adsEnabled !== false;
    const addTxn = (tx, uRef, t, a, n) => tx.set(uRef.collection('txns').doc(), { t, a: r2(a), n, ts: FV.serverTimestamp() });

    const blockOf = async (u) => {
      if (u.banned) return { type: 'ban', msg: u.banMsg || 'আপনার অ্যাকাউন্ট ব্যান করা হয়েছে।' };
      if (cfg.maintOn) return { type: 'maint', msg: cfg.maintMsg || 'অ্যাপে কাজ চলছে, একটু পরে আবার আসুন।' };
      if (cfg.chRequired && cfg.chUsername && !(await isMember(cfg.chUsername, tgId))) return { type: 'join', msg: 'চালিয়ে যেতে আমাদের Telegram চ্যানেলে জয়েন করুন।', link: cfg.chLink || 'https://t.me/' + cfg.chUsername };
      return null;
    };
    const guard = async () => { const u = (await ref.get()).data(), b = await blockOf(u); if (b) throw bad(b.msg, 403); return u; };

    async function state() {
      const [us, tq, wq, kq, rq, gq, iq] = await Promise.all([
        ref.get(), ref.collection('txns').orderBy('ts', 'desc').limit(50).get(),
        db.collection('withdrawals').where('uid', '==', uid).limit(50).get(),
        db.collection('tickets').where('uid', '==', uid).limit(50).get(),
        db.collection('users').where('referredBy', '==', uid).limit(50).get(),
        db.collection('notices').where('active', '==', true).limit(20).get(),
        ref.collection('inbox').where('read', '==', false).limit(10).get(),
      ]);
      const u = us.data(), same = u.adsDay === day, last = u.lastNoticeTs || 0;
      const nm = (d, kind) => { const x = d.data(); return { id: d.id, kind, title: x.title || '', text: x.text || '', style: x.style || 'info', banner: x.banner || '', btnText: x.btnText || '', btnLink: x.btnLink || '', ts: ms(x.createdAt) }; };
      const notices = [...gq.docs.map((d) => nm(d, 'global')).filter((n) => n.ts > last), ...iq.docs.map((d) => nm(d, 'personal'))].sort((a, b) => a.ts - b.ts).slice(0, 5);
      return { state: {
        balance: u.balance || 0, adViews: u.adViews || 0, adsToday: same ? u.adsToday || 0 : 0, adsByType: same ? u.adsByType || {} : {}, adsDay: day,
        slotTypes, slotLimit: slotEff, slotsEnabled, inApp, slotToday: u.slotDay === day ? u.slotToday || 0 : 0, slotByType: u.slotDay === day ? u.slotByType || {} : {},
        checkin: u.checkin || '', userName: u.name, nameEdited: !!u.nameEdited, referredBy: (u.referredBy || '').replace('tg_', ''),
        adTypes: types, dailyLimit, refBonus, refPercent, refMinAds, appLink: cfg.appLink || '', minWd, rate, adsEnabled, supportLink: cfg.supportLink || '', wdNotice: cfg.wdNotice || '',
        blocked: await blockOf(u), notices,
        direct: dl.on && dl.url ? { url: dl.url, every: dl.every || 1, perDay: dl.perDay || 0 } : null,
        popup: (() => {
          if (!pp.on || !(pp.title || pp.text || pp.banner)) return null;
          const same = u.popupRev === pp.rev, seen = same ? u.popupSeen || 0 : 0, td = same && u.popupDay === day ? u.popupToday || 0 : 0;
          if ((pp.maxTotal && seen >= pp.maxTotal) || (pp.perDay && td >= pp.perDay)) return null;
          return { title: pp.title || '', text: pp.text || '', style: pp.style || 'info', banner: pp.banner || '', btnText: pp.btnText || '', btnLink: pp.btnLink || '', rev: pp.rev || 0 };
        })(),
        txns: tq.docs.map((d) => ({ ...d.data(), ts: ms(d.data().ts) || Date.now() })),
        withdrawals: wq.docs.map((d) => ({ method: d.data().method, num: d.data().num, amount: d.data().amount, status: d.data().status, ts: ms(d.data().createdAt) })).sort((a, b) => b.ts - a.ts),
        tickets: kq.docs.map((d) => ({ id: 'T' + d.id.slice(0, 5).toUpperCase(), s: d.data().subject, m: d.data().message, st: d.data().status === 'Resolved' ? 'Resolved' : 'Open', ts: ms(d.data().createdAt) })).sort((a, b) => b.ts - a.ts),
        referrals: rq.docs.map((d) => ({ name: d.data().name || 'Friend', uid: '#' + d.data().tgId, earned: d.data().refGave || 0, ads: d.data().adViews || 0, paid: !!d.data().refPaid, ts: ms(d.data().createdAt) })),
      } };
    }
    const isSlot = p.kind === 'slot';
    const typeOf = () => { const a = (isSlot ? slotTypes : types).find((x) => x.id === String(p.adId) && x.on); if (!a) throw bad('এই বিজ্ঞাপন এখন বন্ধ'); return a; };
    const checkLimits = (u, a) => {
      if (isSlot) {
        const same = u.slotDay === day, n = same ? u.slotToday || 0 : 0, bt = same ? u.slotByType || {} : {};
        if (n >= slotEff) throw bad('আজকের স্লট বিজ্ঞাপন সীমা শেষ');
        if (a.limit && (bt[a.id] || 0) >= a.limit) throw bad('এই স্লটের আজকের সীমা শেষ');
        return { n, bt };
      }
      const same = u.adsDay === day, n = same ? u.adsToday || 0 : 0, bt = same ? u.adsByType || {} : {};
      if (n >= dailyLimit) throw bad('আজকের বিজ্ঞাপন সীমা শেষ');
      if (a.limit && (bt[a.id] || 0) >= a.limit) throw bad('এই বিজ্ঞাপনের আজকের সীমা শেষ');
      return { n, bt };
    };

    switch (action) {
      case 'balance': { // হালকা চেক (মাত্র ১টি ইউজার ডকুমেন্ট পড়ে), অ্যাডমিন ব্যালেন্স বদলালে অ্যাপ ধরতে পারে
        const u = (await ref.get()).data();
        return res.json({ bal: u.balance || 0, banned: !!u.banned, maint: !!cfg.maintOn });
      }
      case 'popupSeen': {
        const rev = Number(p.rev) || 0;
        await db.runTransaction(async (tx) => {
          const s = await tx.get(ref), u = s.data() || {};
          if (rev !== (cfg.popup && cfg.popup.rev)) return;
          const same = u.popupRev === rev;
          tx.update(ref, { popupRev: rev, popupSeen: (same ? u.popupSeen || 0 : 0) + 1, popupDay: day, popupToday: (same && u.popupDay === day ? u.popupToday || 0 : 0) + 1 });
        });
        return res.json({ ok: true });
      }
      case 'sync':
        await ref.update({ lastLogin: FV.serverTimestamp() });
        return res.json(await state());
      case 'ackNotice': {
        const ids = (Array.isArray(p.ids) ? p.ids : []).slice(0, 20).map(String).filter((x) => /^\w{1,40}$/.test(x));
        const b = db.batch();
        ids.forEach((id) => b.set(ref.collection('inbox').doc(id), { read: true }, { merge: true }));
        const g = Number(p.gts) || 0;
        if (g > 0) b.update(ref, { lastNoticeTs: g });
        await b.commit();
        return res.json(await state());
      }
      case 'adStart': {
        if (!(isSlot ? slotsEnabled : adsEnabled)) throw bad('বিজ্ঞাপন এখন বন্ধ আছে');
        const a = typeOf(), u = await guard();
        checkLimits(u, a);
        const ymid = crypto.randomUUID();
        await db.collection('adEvents').doc(ymid).set({ uid, adId: a.id, kind: isSlot ? 'slot' : 'ad', status: 'pending', createdAt: FV.serverTimestamp() });
        return res.json({ ymid });
      }
      case 'reward': {
        const a = typeOf(), ymid = String(p.ymid || '');
        if (!/^[0-9a-f-]{36}$/.test(ymid)) throw bad('ymid ভুল');
        await guard();
        const evRef = db.collection('adEvents').doc(ymid);
        const out = await db.runTransaction(async (tx) => {
          const es = await tx.get(evRef);
          if (!es.exists || es.data().uid !== uid || es.data().adId !== a.id || (es.data().kind || 'ad') !== (isSlot ? 'slot' : 'ad')) throw bad('বিজ্ঞাপন পাওয়া যায়নি');
          const st = es.data().status;
          if (st === 'paid') throw bad('এই বিজ্ঞাপনের পয়েন্ট আগেই দেওয়া হয়েছে');
          // অ্যাডমিনের 'Seconds': এর আগে বিজ্ঞাপন বন্ধ করলে সঙ্গে সঙ্গে বাতিল, কোনো Points নয়
          const t0 = ms(es.data().createdAt), need = Math.min(60, Math.max(0, Number(a.sec) || 0)) * 1000, since = Date.now() - t0;
          if ((st === 'pending' || st === 'confirmed') && t0 && since < need) {
            tx.update(evRef, { status: 'rejected', early: true });
            return { early: Math.max(1, Math.ceil((need - since) / 1000)) };
          }
          if (st === 'pending') return { pending: true };
          if (st !== 'confirmed') throw bad('বিজ্ঞাপনটি সম্পূর্ণ হিসেবে যাচাই হয়নি, Points মেলেনি');
          const s = await tx.get(ref), u = s.data();
          const { n, bt } = checkLimits(u, a);
          const lo = Math.min(a.min, a.max), hi = Math.max(a.min, a.max), rw = lo + Math.floor(Math.random() * (hi - lo + 1));
          let rRef = null, rSnap = null;
          if (u.referredBy) { rRef = db.collection('users').doc(u.referredBy); rSnap = await tx.get(rRef); }
          // ফেক রেফার ঠেকাতে: রেফারকারী বা বন্ধু ব্যান হলে কিছু নয়; বোনাস শুধু বন্ধু অন্তত refMinAds টি বিজ্ঞাপন দেখলে; দৈনিক সীমা থাকলে সেটাও মানা হয়
          const rd = rSnap && rSnap.exists ? rSnap.data() : null;
          const hasRef = !!rd && !rd.banned && !u.banned;
          const capOk = !refDailyMax || ((rd && rd.refBonusDay === day ? rd.refBonusToday || 0 : 0) < refDailyMax);
          const first = hasRef && !u.refPaid && (u.adViews || 0) + 1 >= refMinAds && capOk;
          const bonus = first ? refBonus : 0, com = hasRef ? r2(rw * refPercent / 100) : 0, give = r2(bonus + com);
          const sk = isSlot ? 's_' + a.id : a.id, stt = (u.adStats || {})[sk] || { n: 0, pts: 0 };
          tx.update(evRef, { status: 'paid', paidAt: FV.serverTimestamp(), reward: rw });
          tx.update(ref, { earnTotal: r2(earnBase(u) + rw), earnDay: { [day]: r2(((u.earnDay || {})[day] || 0) + rw) }, earnWeek: { [wk]: r2(((u.earnWeek || {})[wk] || 0) + rw) }, balance: r2((u.balance || 0) + rw), adViews: FV.increment(1), ...(isSlot ? { slotToday: n + 1, slotDay: day, slotByType: { ...bt, [a.id]: (bt[a.id] || 0) + 1 } } : { adsToday: n + 1, adsDay: day, adsByType: { ...bt, [a.id]: (bt[a.id] || 0) + 1 } }),
            adStats: { ...(u.adStats || {}), [sk]: { n: stt.n + 1, pts: r2(stt.pts + rw) } }, ...(first ? { refPaid: true } : {}), ...(give > 0 ? { refGave: FV.increment(give) } : {}) });
          addTxn(tx, ref, 'ad', rw, a.name + ' reward');
          if (give > 0) {
            tx.update(rRef, { balance: FV.increment(give), refEarned: FV.increment(give), ...(first ? { refBonusDay: day, refBonusToday: (rd.refBonusDay === day ? rd.refBonusToday || 0 : 0) + 1 } : {}) });
            if (bonus > 0) addTxn(tx, rRef, 'ref', bonus, 'Referral bonus');
            if (com > 0) addTxn(tx, rRef, 'ref', com, 'Referral commission');
          }
          return { reward: rw };
        });
        if (out.early) throw Object.assign(bad('আপনি বিজ্ঞাপন শেষ হওয়ার আগেই বন্ধ করেছেন। আপনার আরও ' + out.early + ' সেকেন্ড বাকি ছিল, তাই আমার অ্যাপ থেকে কোনো পয়েন্ট দেওয়া হবে না।'), { extra: { early: out.early } });
        if (out.pending) return res.json({ pending: true });
        return res.json({ reward: out.reward, ...(await state()) });
      }
      case 'leaderboard': {
        const u = await guard();
        const per = ['day', 'week', 'all'].includes(p.period) ? p.period : 'all';
        const FP = admin.firestore.FieldPath;
        const fld = per === 'day' ? new FP('earnDay', day) : per === 'week' ? new FP('earnWeek', wk) : 'earnTotal';
        const valOf = (x) => per === 'day' ? (x.earnDay || {})[day] || 0 : per === 'week' ? (x.earnWeek || {})[wk] || 0 : earnBase(x);
        const mine = valOf(u);
        const snap = await db.collection('users').orderBy(fld, 'desc').limit(15).get();
        const rows = snap.docs.filter((d) => !d.data().banned && valOf(d.data()) > 0).slice(0, 10).map((d) => ({ n: d.data().name || 'User', p: valOf(d.data()), me: d.id === uid }));
        let rank = 0;
        const idx = rows.findIndex((r) => r.me);
        if (idx >= 0) rank = idx + 1;
        else if (mine > 0) rank = (await db.collection('users').where(fld, '>', mine).count().get()).data().count + 1;
        return res.json({ period: per, rows, me: { p: mine, rank } });
      }
      case 'checkin': {
        await guard();
        await db.runTransaction(async (tx) => {
          const u = (await tx.get(ref)).data();
          if (u.checkin === day) throw bad('আজকের চেক-ইন নেওয়া হয়ে গেছে');
          tx.update(ref, { checkin: day, balance: r2((u.balance || 0) + CHECKIN_BONUS) });
          addTxn(tx, ref, 'bonus', CHECKIN_BONUS, 'Daily check-in');
        });
        return res.json(await state());
      }
      case 'withdraw': {
        const method = String(p.method), num = String(p.num || ''), amt = Math.floor((Number(p.amount) || 0) * 100) / 100;
        if (!METHODS.includes(method)) throw bad('পেমেন্ট মেথড ভুল');
        if (!/^01[3-9]\d{8}$/.test(num)) throw bad('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন');
        if (amt < minWd) throw bad('সর্বনিম্ন ' + minWd + ' Points withdraw করা যাবে');
        await guard();
        await db.runTransaction(async (tx) => {
          const u = (await tx.get(ref)).data();
          if (amt > (u.balance || 0)) throw bad('আপনার ব্যালেন্স যথেষ্ট নয়');
          tx.update(ref, { balance: r2(u.balance - amt) });
          tx.set(db.collection('withdrawals').doc(), { uid, name: u.name, method, num, amount: amt, status: 'Pending', createdAt: FV.serverTimestamp() });
          addTxn(tx, ref, 'withdraw', -amt, 'Withdraw · ' + method);
        });
        return res.json(await state());
      }
      case 'ticket': {
        await guard();
        const s = String(p.s || '').trim().slice(0, 80), m = String(p.m || '').trim().slice(0, 500);
        if (s.length < 3 || m.length < 5) throw bad('বিষয় ও বার্তা পূরণ করুন');
        await db.collection('tickets').add({ uid, subject: s, message: m, status: 'Open', createdAt: FV.serverTimestamp() });
        return res.json(await state());
      }
      case 'rename': {
        await guard();
        const n = String(p.name || '').trim().slice(0, 20);
        if (!n) throw bad('নাম খালি রাখা যাবে না');
        await ref.update({ name: n, nameEdited: true });
        return res.json(await state());
      }
      default: throw bad('অজানা action');
    }
  } catch (e) {
    if (!e.user) console.error(e);
    return res.status(e.status || 500).json({ error: e.user ? e.message : 'server error', ...(e.extra || {}) });
  }
};
