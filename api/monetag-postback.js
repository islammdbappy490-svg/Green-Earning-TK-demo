/*
 * Vercel API: GET /api/monetag-postback  (Monetag সার্ভার এটা নিজে ডাকে)
 * বিজ্ঞাপন "valued" হিসেবে যাচাই হলে adEvents/{ymid}-কে confirmed করে। পয়েন্ট এখানে দেওয়া হয় না।
 * Environment Variables: MONETAG_SECRET (লম্বা গোপন লেখা), FIREBASE_SERVICE_ACCOUNT
 */
const crypto = require('crypto');
const admin = require('firebase-admin');

function init() {
  if (admin.apps.length) return;
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
}
const same = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };

module.exports = async (req, res) => {
  try {
    const q = req.query || {};
    if (!process.env.MONETAG_SECRET || !process.env.FIREBASE_SERVICE_ACCOUNT) return res.status(500).send('config');
    if (!same(q.secret || '', process.env.MONETAG_SECRET)) return res.status(403).send('forbidden');
    const ymid = String(q.ymid || '');
    if (!/^[0-9a-f-]{36}$/.test(ymid)) return res.status(200).send('ignored');

    init();
    const db = admin.firestore(), ref = db.collection('adEvents').doc(ymid);
    const isImpression = q.event_type === 'impression';
    const valued = isImpression && q.reward_event_type === 'valued';
    const notValued = isImpression && !!q.reward_event_type && q.reward_event_type !== 'valued';

    await db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      if (!s.exists || s.data().status !== 'pending') return;
      const tg = String(q.telegram_id || '');
      if (tg && 'tg_' + tg !== s.data().uid) return; // অন্য ইউজারের ইভেন্ট হলে বাদ
      if (valued) tx.update(ref, { status: 'confirmed', price: Number(q.estimated_price) || 0, confirmedAt: admin.firestore.FieldValue.serverTimestamp() });
      else if (notValued) tx.update(ref, { status: 'rejected' });
    });
    return res.status(200).send('ok');
  } catch (e) {
    console.error(e);
    return res.status(500).send('error');
  }
};
