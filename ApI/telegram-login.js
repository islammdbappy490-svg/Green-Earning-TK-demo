/*
 * Vercel API: POST /api/telegram-login   body: { initData }
 * Telegram initData যাচাই করে Firebase custom token দেয় (পুরোপুরি ফ্রি প্ল্যানে চলে)।
 * গোপন মান Vercel Environment Variables-এ থাকে, কোডে নয়:
 *   BOT_TOKEN                — BotFather-এর টোকেন
 *   FIREBASE_SERVICE_ACCOUNT — Firebase থেকে নামানো service account JSON (পুরোটা)
 */
const crypto = require('crypto');
const admin = require('firebase-admin');

const MAX_AGE_SEC = 24 * 60 * 60;

function init() {
  if (admin.apps.length) return;
  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
  });
}

function verifyInitData(initData, botToken) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calc = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(calc, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > MAX_AGE_SEC) return null;

  try {
    const user = JSON.parse(params.get('user') || 'null');
    if (!user || !user.id) return null;
    return { user, startParam: params.get('start_param') || '' };
  } catch {
    return null;
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const initData = req.body && req.body.initData;
    if (typeof initData !== 'string' || initData.length < 20 || initData.length > 4096) {
      return res.status(400).json({ error: 'initData দরকার' });
    }
    if (!process.env.BOT_TOKEN || !process.env.FIREBASE_SERVICE_ACCOUNT) {
      return res.status(500).json({ error: 'server config missing' });
    }

    const v = verifyInitData(initData, process.env.BOT_TOKEN);
    if (!v) return res.status(401).json({ error: 'Telegram যাচাই ব্যর্থ' });

    init();
    const db = admin.firestore();
    const tgId = String(v.user.id);
    const uid = 'tg_' + tgId;
    const ref = db.collection('users').doc(uid);

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists) {
        tx.update(ref, { lastLogin: admin.firestore.FieldValue.serverTimestamp() });
        return;
      }
      let referredBy = '';
      const sp = v.startParam.replace(/[^0-9]/g, '').slice(0, 20);
      if (sp && sp !== tgId) {
        const refUser = await tx.get(db.collection('users').doc('tg_' + sp));
        if (refUser.exists) referredBy = 'tg_' + sp;
      }
      tx.set(ref, {
        tgId,
        name: String(v.user.first_name || 'User').slice(0, 20),
        username: String(v.user.username || '').slice(0, 40),
        balance: 0,
        adViews: 0,
        adsToday: 0,
        adsDay: '',
        referredBy,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        lastLogin: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    const token = await admin.auth().createCustomToken(uid, { tg: true });
    return res.status(200).json({ token, uid });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server error' });
  }
};

