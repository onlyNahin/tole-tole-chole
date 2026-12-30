import { SiteConfig } from './types';

// Published site appearance used before the database responds.
export const DEFAULT_SITE_CONFIG: SiteConfig = {
  "appName": "তলে তলে চলে",
  "primaryColor": "#E63946",
  "secondaryColor": "#F4A261",
  "brandingIcon": "/branding/site-logo.png",
  "favicon": "/branding/site-logo.png",
  "heroTitle": "<span class=\"text-primary\">প্রেম</span> হোক, <br/> একটু <span class=\"text-secondary\">তলে তলে</span>\n",
  "heroSubtitle": "রাজশাহীর বাতাসে প্রেমের ঘ্রাণ! পদ্মা পাড়ের আড্ডার জন্য পারফেক্ট সঙ্গী খুঁজুন একদম গোপনে।",
  "heroImage": "/branding/padma-river.jpg",
  "featureTitle": "কেন 'তলে তলে চলে'?",
  "reviewsTitle": "রাজশাহীবাসীরা কি বলছে?",
  "showUserCount": true,
  "userCountText": "১,৫০+ রাজশাহী ইউজার",
  "reviews": [
    {
      "id": "rev-1",
      "name": "সুমাইয়া আক্তার",
      "role": "শিক্ষার্থী, রাজশাহী বিশ্ববিদ্যালয়",
      "image": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200",
      "rating": 5,
      "review": "পদ্মা পাড়ে এখন আর একা ঘুরতে হয় না। তলে তলে এর মাধ্যমে আমার সোলমেট কে খুঁজে পেয়েছি! অ্যাপটি একদম নিরাপদ।"
    },
    {
      "id": "rev-2",
      "name": "রাকিব হাসান",
      "role": "ফ্রিল্যান্সার, উপশহর",
      "image": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200",
      "rating": 5,
      "review": "রাজশাহীর জন্য এমন একটা অ্যাপ খুব দরকার ছিল। ফেইক প্রোফাইল নেই বললেই চলে, ভেরিফিকেশন সিস্টেমটা দারুণ।"
    },
    {
      "id": "rev-3",
      "name": "আনিকা তাবাসসুম",
      "role": "ব্যাংকার, আলুপট্টি",
      "image": "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=200",
      "rating": 4,
      "review": "অফিসের পর একটু আড্ডা দেওয়ার মতো মানুষ পাচ্ছিলাম না। এখন প্রায়ই টি-বাঁধে নতুন বন্ধুদের সাথে আড্ডা দেই।"
    }
  ],
  "termsAndConditions": "<h3>Terms and Conditions</h3><p>Welcome to <b>Tole Tole Chole</b>. By using this service, you agree to the following terms:</p><ul><li>You must be at least 18 years old to use this service.</li><li>Respect other users. Harassment, hate speech, or inappropriate content is strictly prohibited.</li><li>We are not responsible for offline interactions. Please stay safe when meeting in person.</li><li>Profile information must be accurate. Fake profiles will be banned.</li></ul><p><i>We reserve the right to modify these terms at any time.</i></p>",
  "premiumPlans": [
    {
      "id": "1m",
      "save": "",
      "price": "৪৯৯",
      "duration": "১ মাস"
    },
    {
      "id": "6m",
      "save": "৩৩% ছাড়",
      "price": "১৯৯৯",
      "popular": true,
      "duration": "৬ মাস"
    },
    {
      "id": "12m",
      "save": "৫০% ছাড়",
      "price": "২৯৯৯",
      "duration": "১২ মাস"
    }
  ],
  "premiumFeatures": [
    {
      "id": "1",
      "desc": "যত খুশি সোয়াইপ করুন, কোনো বাধা নেই।",
      "icon": "favorite",
      "title": "আনলিমিটেড লাইক"
    },
    {
      "id": "2",
      "desc": "ম্যাচ হওয়ার আগেই দেখুন কে আপনাকে পছন্দ করেছে।",
      "icon": "visibility",
      "title": "কে লাইক দিয়েছে"
    },
    {
      "id": "3",
      "desc": "রাজশাহীর বাইরেও অন্য শহরে ম্যাচ খুঁজুন।",
      "icon": "flight",
      "title": "পাসপোর্ট"
    },
    {
      "id": "4",
      "desc": "ভুল করে সোয়াইপ করেছেন? ফিরে যান পেছনে।",
      "icon": "replay",
      "title": "আনলিমিটেড রিওয়াইন্ড"
    },
    {
      "id": "5",
      "desc": "প্রতি সপ্তাহে ৫টি ফ্রি সুপার লাইক।",
      "icon": "star",
      "title": "৫টি সুপার লাইক"
    }
  ],
  "premiumPermissions": {
    "removeAds": true,
    "allowRewind": true,
    "allowPassport": true,
    "allowSeeLikes": true,
    "boostsPerMonth": 1,
    "allowReadReceipts": true,
    "allowIncognitoMode": false,
    "allowPriorityLikes": true,
    "dailyTopPicksCount": 10,
    "superLikesPerMonth": 5,
    "allowAdvancedFilters": true,
    "allowUnlimitedSwipes": true,
    "allowMessageBeforeMatch": false
  },
  "paymentGatewayUrl": "https://www.bkash.com/",
  "footerText": "© 2026 Tole Tole Chole. রাজশাহী, বাংলাদেশ। সর্বস্বত্ব সংরক্ষিত।",
  "socialLinks": {
    "twitter": "https://twitter.com",
    "facebook": "https://facebook.com",
    "instagram": "https://instagram.com"
  },
  "developerPageUrl": "#",
  "interests": [
    "☕ টং-এর চা",
    "📹 YouTuber",
    "📱 Facebooking",
    "📸 Insta Reels",
    "😴 ভাত ঘুম",
    "😏 প্যারানাই চিল",
    "🐸 Meme Lover",
    "🦗 আড্ডা",
    "🌶️ ফুচকা লাভার",
    "🚲 টোটো কোম্পানি",
    "🦉 রাত জাগা",
    "🛌 ল্যাধখোর",
    "🥘 বিরিয়ানি লাভার",
    "🌩️ বৃষ্টি বিলাস",
    "🤳 Selfie Expert",
    "🏍️ বাইক রাইড",
    "🕺 TikToker",
    "🎮 PUBG/FreeFire",
    "📖 আঁতেল",
    "👻 ভূতের গল্প",
    "🎞️ Netflix & Chill",
    "🏏 ক্রিকেট পাগল",
    "🛒 শপিং",
    "😺 বিড়াল প্রেমী",
    "🎸 গিটার",
    "✈️ Travel",
    "⚽ Sports",
    "🎬 Movies",
    "📚 Reading",
    "💻 Tech",
    "🎨 Art",
    "💃 Dancing"
  ],
  "aboutPage": {
    "title": "আমাদের সম্পর্কে",
    "subtitle": "রাজশাহীর প্রাণের স্পন্দন, ভালোবাসার নতুন ঠিকানা।",
    "storyTitle": "গল্পটা শুরু যেখানে",
    "whyUsTitle": "কেন আমরা আলাদা?",
    "whyUsPoints": [
      "শুধুমাত্র রাজশাহীর ভেরিফাইড ইউজার",
      "সম্পূর্ণ বাংলা ইন্টারফেস",
      "উন্নত নিরাপত্তা ব্যবস্থা ও মডারেশন",
      "প্রিমিয়াম ফিচার ও আনলিমিটেড লাইক",
      "লোকাল ইভেন্ট ও মিটআপ (শীঘ্রই আসছে)",
      "সার্বক্ষণিক সাপোর্ট টিম"
    ],
    "contactEmail": "contact@toletolechole.com",
    "contactTitle": "যোগাযোগ করুন",
    "missionTitle": "আমাদের লক্ষ্য",
    "storyContent": "পদ্মা পাড়ের আড্ডা, টি-বাঁধের বাতাস, আর রাজশাহী বিশ্ববিদ্যালয়ের সবুজ চত্বর - সব মিলিয়ে রাজশাহী এক ভালোবাসার শহর। কিন্তু ডিজিটাল যুগে সেই ভালোবাসাকে খুঁজে পাওয়ার জন্য কোনো বিশ্বস্ত এবং লোকাল মাধ্যম ছিল না। সেই অভাব থেকেই 'তলে তলে চলে' এর জন্ম। আমরা চেয়েছি এমন একটি প্ল্যাটফর্ম তৈরি করতে যা হবে একান্তই আমাদের, রাজশাহীর মানুষের জন্য।",
    "missionContent": "আমাদের মূল লক্ষ্য হলো একটি নিরাপদ, পরিচ্ছন্ন এবং বিশ্বস্ত কমিউনিটি গড়ে তোলা। আমরা বিশ্বাস করি, প্রযুক্তি মানুষকে কাছে টানার জন্য, দূরে ঠেলে দেওয়ার জন্য নয়। তাই আমরা ভেরিফাইড প্রোফাইল এবং কঠোর প্রাইভেসি পলিসির মাধ্যমে নিশ্চিত করি যেন আপনার ডেটিং অভিজ্ঞতা হয় সুখকর এবং নিরাপদ।",
    "contactSubtitle": "কোনো প্রশ্ন বা পরামর্শ আছে? আমাদের জানান। আমরা আপনার অপেক্ষায় আছি।"
  },
  "maintenanceMode": false,
  "allowNewRegistrations": true,
  "globalAnnouncement": "",
  "freeDailySwipes": 20
};
