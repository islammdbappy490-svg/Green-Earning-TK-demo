/*
 * Vercel API: POST /api/app   body: { initData, action, p }
 * ইউজার অ্যাপের সব আসল কাজ এখানে (পয়েন্ট, বিজ্ঞাপন, চেক-ইন, উইথড্র, টিকেট)।
 * Environment Variables: BOT_TOKEN, FIREBASE_SERVICE_ACCOUNT
 */
const crypto = require('crypto');
const admin = require('firebase-admin');

const MIN_WD = 100, CHECKIN_BONUS = 5, MIN_AD_MS = 5000, METHODS = ['bKash', 'Nagad', 'Rocket'];
const DEF_TYPES = [
  { id: 'quick', name: 'Quick Video', sec: 5, min: 10, max: 20, limit: 5, on: true },
  { id: 'full', name: 'Full Video', sec: 10, min: 20, max: 35, limit: 3, on: true },
  { id: 'bonus', name: 'Bonus Ad', sec: 15, min: 30, max: 50, limit: 2, on: true },
];
const today = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10); // বাংলাদেশ সময়
const bad = (m, status = 400) => Object.assign(new Error(m), { user: true, status });
const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
const r2 = (n) => +Number(n).toFixed(2);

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
    const day = today();

    // ইউজার না থাকলে তৈরি
    if (!(await ref.get()).exists) {
      let referredBy = '';
      const sp = v.start.replace(/\D/g, '').slice(0, 20);
      if (sp && sp !== tgId && (await db.collection('users').doc('tg_' + sp).get()).exists) referredBy = 'tg_' + sp;
      try {
        await ref.create({ tgId, name: String(v.user.first_name || 'User').slice(0, 20), username: String(v.user.username || '').slice(0, 40),
          balance: 0, adViews: 0, adsToday: 0, adsDay: '', adsByType: {}, checkin: '', referredBy, refPaid: false, nameEdited: false,
          createdAt: FV.serverTimestamp(), lastLogin: FV.serverTimestamp() });
      } catch (e) { if (!/ALREADY_EXISTS|already exists/i.test(String(e.message))) throw e; }
    }
    const cfgSnap = await db.collection('config').doc('app').get(), cfg = cfgSnap.exists ? cfgSnap.data() : {};
    const types = Array.isArray(cfg.adTypes) && cfg.adTypes.length ? cfg.adTypes : DEF_TYPES;
    const dailyLimit = cfg.dailyLimit != null ? cfg.dailyLimit : 10, refBonus = cfg.refBonus != null ? cfg.refBonus : 20;
    const addTxn = (tx, uRef, t, a, n) => tx.set(uRef.collection('txns').doc(), { t, a: r2(a), n, ts: FV.serverTimestamp() });

    async function state() {
      const [us, tq, wq, kq, rq] = await Promise.all([
        ref.get(), ref.collection('txns').orderBy('ts', 'desc').limit(50).get(),
        db.collection('withdrawals').where('uid', '==', uid).limit(50).get(),
        db.collection('tickets').where('uid', '==', uid).limit(50).get(),
        db.collection('users').where('referredBy', '==', uid).limit(50).get(),
      ]);
      const u = us.data(), same = u.adsDay === day;
      return { state: {
        balance: u.balance || 0, adViews: u.adViews || 0, adsToday: same ? u.adsToday || 0 : 0, adsByType: same ? u.adsByType || {} : {}, adsDay: day,
        checkin: u.checkin || '', userName: u.name, nameEdited: !!u.nameEdited, referredBy: (u.referredBy || '').replace('tg_', ''),
        adTypes: types, dailyLimit, refBonus,
        txns: tq.docs.map((d) => ({ ...d.data(), ts: ms(d.data().ts) || Date.now() })),
        withdrawals: wq.docs.map((d) => ({ method: d.data().method, num: d.data().num, amount: d.data().amount, status: d.data().status, ts: ms(d.data().createdAt) })).sort((a, b) => b.ts - a.ts),
        tickets: kq.docs.map((d, i) => ({ id: 'T' + d.id.slice(0, 5).toUpperCase(), s: d.data().subject, m: d.data().message, st: d.data().status === 'Resolved' ? 'Resolved' : 'Open', ts: ms(d.data().createdAt) })).sort((a, b) => b.ts - a.ts),
        referrals: rq.docs.map((d) => ({ name: d.data().name || 'Friend', uid: '#' + d.data().tgId, earned: d.data().refPaid ? refBonus : 0, ts: ms(d.data().createdAt) })),
      } };
    }
    const typeOf = (id) => { const a = types.find((x) => x.id === String(p.adId) && x.on); if (!a) throw bad('এই বিজ্ঞাপন এখন বন্ধ'); return a; };
    const checkLimits = (u, a) => {
      const same = u.adsDay === day, n = same ? u.adsToday || 0 : 0, bt = same ? u.adsByType || {} : {};
      if (n >= dailyLimit) throw bad('আজকের বিজ্ঞাপন সীমা শেষ');
      if (a.limit && (bt[a.id] || 0) >= a.limit) throw bad('এই বিজ্ঞাপনের আজকের সীমা শেষ');
      return { n, bt };
    };

    switch (action) {
      case 'sync':
        await ref.update({ lastLogin: FV.serverTimestamp() });
        return res.json(await state());
      case 'adStart': {
        const a = typeOf(), u = (await ref.get()).data();
        checkLimits(u, a);
        const ymid = crypto.randomUUID();
        await db.collection('adEvents').doc(ymid).set({ uid, adId: a.id, status: 'pending', createdAt: FV.serverTimestamp() });
        return res.json({ ymid });
      }
      case 'reward': {
        const a = typeOf(), ymid = String(p.ymid || '');
        if (!/^[0-9a-f-]{36}$/.test(ymid)) throw bad('ymid ভুল');
        const evRef = db.collection('adEvents').doc(ymid);
        const out = await db.runTransaction(async (tx) => {
          const es = await tx.get(evRef);
          if (!es.exists || es.data().uid !== uid || es.data().adId !== a.id) throw bad('বিজ্ঞাপন পাওয়া যায়নি');
          const st = es.data().status;
          if (st === 'pending') return { pending: true };
          if (st === 'paid') throw bad('এই বিজ্ঞাপনের পয়েন্ট আগেই দেওয়া হয়েছে');
          if (st !== 'confirmed') throw bad('বিজ্ঞাপনটি সম্পূর্ণ হিসেবে যাচাই হয়নি, Points মেলেনি');
          const s = await tx.get(ref), u = s.data();
          const { n, bt } = checkLimits(u, a);
          const lo = Math.min(a.min, a.max), hi = Math.max(a.min, a.max), rw = lo + Math.floor(Math.random() * (hi - lo + 1));
          let rRef = null, rSnap = null;
          if (u.referredBy && !u.refPaid) { rRef = db.collection('users').doc(u.referredBy); rSnap = await tx.get(rRef); }
          tx.update(evRef, { status: 'paid', paidAt: FV.serverTimestamp(), reward: rw });
          tx.update(ref, { balance: r2((u.balance || 0) + rw), adViews: FV.increment(1), adsToday: n + 1, adsDay: day, adsByType: { ...bt, [a.id]: (bt[a.id] || 0) + 1 }, ...(rRef ? { refPaid: true } : {}) });
          addTxn(tx, ref, 'ad', rw, a.name + ' reward');
          if (rSnap && rSnap.exists && refBonus > 0) { tx.update(rRef, { balance: FV.increment(refBonus) }); addTxn(tx, rRef, 'ref', refBonus, 'Referral bonus'); }
          return { reward: rw };
        });
        if (out.pending) return res.json({ pending: true });
        return res.json({ reward: out.reward, ...(await state()) });
      }
      case 'checkin': {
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
        if (amt < MIN_WD) throw bad('সর্বনিম্ন ' + MIN_WD + ' Points withdraw করা যাবে');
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
        const s = String(p.s || '').trim().slice(0, 80), m = String(p.m || '').trim().slice(0, 500);
        if (s.length < 3 || m.length < 5) throw bad('বিষয় ও বার্তা পূরণ করুন');
        await db.collection('tickets').add({ uid, subject: s, message: m, status: 'Open', createdAt: FV.serverTimestamp() });
        return res.json(await state());
      }
      case 'rename': {
        const n = String(p.name || '').trim().slice(0, 20);
        if (!n) throw bad('নাম খালি রাখা যাবে না');
        await ref.update({ name: n, nameEdited: true });
        return res.json(await state());
      }
      default: throw bad('অজানা action');
    }
  } catch (e) {
    if (!e.user) console.error(e);
    return res.status(e.status || 500).json({ error: e.user ? e.message : 'server error' });
  }
};
