/*
 * Firebase সংযোগ (compat SDK, index.html-এ CDN দিয়ে লোড হয়)
 * 1) নিচের firebaseConfig-এ আপনার প্রজেক্টের মান বসান (Project settings → Web app)।
 * 2) এই মানগুলো গোপন নয়; নিরাপত্তা আসে Firestore rules ও Cloud Functions থেকে।
 * 3) window.BDT_AUTH.ready একটি Promise: লগইন শেষ হলে {uid} দেয়, ব্যর্থ হলে null।
 */
window.BDT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBsKXEIlD9gc5PKMpTjuvaiK5PMOP8jtkc",
  authDomain: "green-earning-tk.firebaseapp.com",
  projectId: "green-earning-tk",
  storageBucket: "green-earning-tk.firebasestorage.app",
  messagingSenderId: "98880118856",
  appId: "1:98880118856:web:0280ea342e3a64d59bf87d"
};
const REGION = 'asia-south1';   // functions/index.js-এর region-এর সাথে মিলতে হবে

window.BDT_FIREBASE_READY = !String(window.BDT_FIREBASE_CONFIG.apiKey).startsWith('ADD_') && typeof firebase !== 'undefined';

window.BDT_AUTH = { ready: Promise.resolve(null), uid: null };

if (window.BDT_FIREBASE_READY) {
  firebase.initializeApp(window.BDT_FIREBASE_CONFIG);
  const auth = firebase.auth();
  const fns = firebase.app().functions(REGION);
  const db = firebase.firestore();

  window.BDT_AUTH.ready = (async () => {
    try {
      if (!auth.currentUser) {
        const tg = window.Telegram && window.Telegram.WebApp;
        const initData = tg && tg.initData;
        if (!initData) { console.warn('Telegram-এর বাইরে খোলা হয়েছে — লগইন হয়নি'); return null; }
        const res = await fns.httpsCallable('telegramLogin')({ initData });
        await auth.signInWithCustomToken(res.data.token);
      }
      window.BDT_AUTH.uid = auth.currentUser.uid;
      return { uid: auth.currentUser.uid };
    } catch (e) {
      console.error('লগইন ব্যর্থ', e);
      return null;
    }
  })();

  // নিজের ইউজার ডকুমেন্ট লাইভ শোনার সুবিধা (পরের ধাপে app.js এটা ব্যবহার করবে)
  window.BDT_AUTH.watchUser = (cb) => window.BDT_AUTH.ready.then(r => r && db.collection('users').doc(r.uid).onSnapshot(s => cb(s.data())));
}
