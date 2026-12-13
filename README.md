# BDT EARNING — Front-end Demo

এই প্যাকেজটি নতুন ও আলাদা BDT EARNING Telegram Mini App প্রজেক্টের প্রাথমিক HTML/CSS/JS সংস্করণ।

## ফাইল
- `index.html` — User panel
- `admin.html` — Admin demo panel
- `user.css` — User app UI, `admin.css` — Admin panel UI
- `app.js` — User-side demo navigation
- `admin.js` — Local demo settings and balance adjustment
- `firebase.js` — ভবিষ্যৎ Firebase configuration ও initialization-এর placeholder
- `database.rules.json` — নিরাপদ default-deny rules template

## এখনকার সীমাবদ্ধতা
- Firebase সংযুক্ত নয়।
- বিজ্ঞাপন নেটওয়ার্ক সংযুক্ত নয়; Watch Ads বোতামটি placeholder।
- Admin panel শুধুই local demo; এটি production admin security নয়।
- পয়েন্ট ও ব্যালেন্স local browser storage-এ থাকে, অন্য ডিভাইসে sync হয় না।
- বাস্তব টাকা জমা/উত্তোলন বা পেমেন্ট নেই।

## পরে Firebase যুক্ত করার পরিকল্পনা
1. আলাদা নতুন Firebase project তৈরি করুন।
2. Authentication ও Realtime Database/Firestore চালু করুন।
3. `firebase.js`-এ নতুন project-এর config এবং modular SDK initialization যোগ করুন।
4. User authentication, database reads/writes যুক্ত করুন।
5. Points awarding, ad verification, referral validation এবং admin-only changes trusted Cloud Functions/server-side code-এ করুন।
6. Database rules-এ user-owned data ও admin claims যাচাই করে অনুমতি দিন। Client-side JavaScript-এ admin password বা privileged secret রাখবেন না।

## চালানো
ফাইলগুলো একই ফোল্ডারে রেখে `index.html` খুলুন। Firebase বা ad network ছাড়াই UI demo দেখা যাবে।

## অ্যানিমেশন (user.css + app.js)
- লোগো ঢোকা + ভাসা, ব্যাজ/বাটনে শাইন, Watch Ads বাটনে গ্লো ও প্লে-পালস
- ব্যাকগ্রাউন্ডে মেঘ ভাসা, গাছ/পাতা দোলা, তারা ঝিলমিল
- কার্ড একে একে ঢোকা, ব্যালেন্স কাউন্ট-আপ, কয়েন লাফ, ট্রেন্ড অ্যারো, গিফট দোলা, Online ডট ব্লিঙ্ক, ক্রাউন গ্লো
- বাটনে টাচ রিপল ও প্রেস ইফেক্ট, পেজ বদলে স্লাইড, নেভ ট্যাবে পপ
- `prefers-reduced-motion` চালু থাকলে অ্যানিমেশন বন্ধ হয়

## পেজসমূহ (সবই ডেমো, localStorage-এ সেভ হয়)
- **Ads**: দৈনিক প্রগ্রেস, ডেইলি চেক-ইন (+5), ডেমো বিজ্ঞাপন (কাউন্টডাউন → Claim)। বিজ্ঞাপনের ধরন, সেকেন্ড, Min/Max Points ও দৈনিক সীমা অ্যাডমিন থেকে বদলায়
- **Referral**: লিংক কপি/শেয়ার, স্ট্যাট, কীভাবে কাজ করে, বন্ধুদের তালিকা (নমুনা)
- **Profile**: লেভেল (Bronze→Diamond), স্ট্যাট, নাম পরিবর্তন, মেনু
- **My Balance**: ব্যালেন্স, আজ/মোট/উইথড্র, ফিল্টারসহ লেনদেন
- **Withdraw**: bKash/Nagad/Rocket, নম্বর ও পরিমাণ যাচাই, ইতিহাস (বাস্তব পেমেন্ট নেই)
- **Leaderboard**: Today/Weekly/All Time (অন্যদের তালিকা নমুনা)
- **Settings**: অ্যানিমেশন/ভাইব্রেশন টগল, UID কপি, ডেমো ডেটা রিসেট
- **Support**: FAQ, মেসেজ ফর্ম
`RATE`, `MIN_WD` ধ্রুবক app.js-এর শুরুতে আছে (ডেমো মান)। আসল পয়েন্ট/পেমেন্ট সার্ভার-সাইডে করতে হবে।

## নতুন যোগ (v1.1)
- **Telegram Mini App সংযোগ**: Telegram-এর ভিতরে খুললে নাম/UID নিজে আসে, `start_param` থেকে "Invited by" ধরে, Telegram ব্যাক বাটন কাজ করে। `app.js`-এর শুরুতে `BOT='your_bot'` আপনার বটের username দিয়ে বদলান।
- **ব্যাক বাটন**: URL hash (`#app-ads` ইত্যাদি) দিয়ে নেভিগেশন, তাই ফোনের ব্যাক বাটন ও সরাসরি লিংক কাজ করে।
- **অ্যাডমিন প্যানেল নতুন**: Withdraw অনুরোধ Approve / Reject (Reject করলে Points ফেরত), সাপোর্ট টিকেট Resolved করা, ব্যালেন্স সমন্বয়, সেটিংস।
- **Terms & Privacy** পেজ (টেমপ্লেট; লাইভের আগে নিজের নিয়ম লিখুন)।
- বিজ্ঞাপনের টাইমার ট্যাব লুকানো থাকলে থামে; ESC দিয়ে বিজ্ঞাপন বন্ধ; কিবোর্ড ফোকাস স্টাইল।

## Firebase যুক্ত করার সময় মনে রাখবেন
Points, বিজ্ঞাপন যাচাই, referral ও withdraw অনুমোদন অবশ্যই সার্ভার/Cloud Functions-এ হবে। Telegram `initData` সার্ভারে যাচাই না করলে ইউজার আইডি নকল করা যায়।

## অ্যাডমিন থেকে বিজ্ঞাপন কাস্টমাইজ
**Ads Setup**: প্রতিটি বিজ্ঞাপনের নাম, সেকেন্ড, Min/Max Points, দৈনিক সীমা, চালু/বন্ধ; নতুন যোগ বা মুছে ফেলা। **Daily Limits**: সব ধরন মিলিয়ে মোট সীমা। হোমের "Earn X-Y Points" লেখা এখান থেকেই নিজে বদলায়।

## AI সহায়ক (ai.js)
- **ভাসমান রোবট**: নিজে ঘোরে (ডান/বাঁ কিনারায় হাঁটে, আধা উঁকি দেয়, লাফায়, হাত নাড়ে), চোখ পিটপিট করে ও আঙুল/মাউস অনুসরণ করে, প্রসঙ্গ অনুযায়ী টিপস দেয় ("চেক-ইন নিন", "বিজ্ঞাপন বাকি আছে" ইত্যাদি)। টেনে সরানো যায়; ট্যাপ করলে চ্যাট খোলে। Settings → AI Assistant দিয়ে বন্ধ করা যায়।
- **Get Help AI চ্যাট**: ব্যালেন্স, উইথড্র ("৩০০ টাকা উইথড্র করব" লিখলে হিসাব করে বলে পারবেন কিনা), কাজ/বিজ্ঞাপন, চেক-ইন, রেফার, নিয়ম, লেভেল, সাপোর্ট। উত্তরে পেজে যাওয়ার বাটন থাকে।
- **ট্যুর**: হোম স্ক্রিনের গুরুত্বপূর্ণ জায়গা স্পটলাইট করে ধাপে ধাপে বোঝায়।
- **কুইজ গেম**: ৫টি অঙ্কের প্রশ্ন (শুধু মজার জন্য, Points যোগ হয় না)।
- বর্তমানে এটি অফলাইন নিয়ম-ভিত্তিক। আসল LLM চাইলে `ai.js`-এর `AI_ENDPOINT`-এ আপনার সার্ভার/Cloud Function URL দিন (POST `{message, context}` → `{reply}`)। API key কখনো ফ্রন্টএন্ডে রাখবেন না।
