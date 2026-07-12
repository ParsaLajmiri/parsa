export type Language = "en" | "fa" | "ar";

export const languageStorageKey = "ai-price-finder-language";
const languageDefaultMigrationKey = "ai-price-finder-language-default-fa-v1";
export const userStorageKey = "ai-price-finder-user";
export const cartStorageKey = "ai-price-finder-cart";

export const languages: Array<{ code: Language; label: string }> = [
  { code: "en", label: "EN" },
  { code: "fa", label: "FA" },
  { code: "ar", label: "AR" }
];

export function isRtl(language: Language) {
  return language === "fa" || language === "ar";
}

export function getStoredLanguage(): Language {
  if (typeof window === "undefined") {
    return "fa";
  }

  if (window.localStorage.getItem(languageDefaultMigrationKey) !== "done") {
    window.localStorage.setItem(languageStorageKey, "fa");
    window.localStorage.setItem(languageDefaultMigrationKey, "done");
    return "fa";
  }

  const storedLanguage = window.localStorage.getItem(languageStorageKey);
  return storedLanguage === "en" || storedLanguage === "fa" || storedLanguage === "ar" ? storedLanguage : "fa";
}

export function applyDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = isRtl(language) ? "rtl" : "ltr";
}

export const copy = {
  en: {
    loginBadge: "AI Product Price Search",
    loginTitle: "Neon price intelligence for modern shoppers.",
    loginSubtitle:
      "Sign in to open your personal profile, search products, and review the best sample offers through the Node.js scraper service.",
    fastTitle: "Fast",
    fastBody: "Search-first workflow.",
    profileTitle: "Profile",
    profileBody: "Personal dashboard.",
    readyTitle: "Ready",
    readyBody: "Node.js backend path.",
    welcome: "Welcome back",
    signIn: "Sign in",
    demoLogin: "This is a local demo login. Real authentication can be added later.",
    name: "Name",
    email: "Email",
    namePlaceholder: "Alex Morgan",
    emailPlaceholder: "alex@example.com",
    loginError: "Enter your name and email to continue.",
    continue: "Continue to profile",
    brand: "AI Price Finder",
    searchWorkspace: "Search workspace",
    productSearch: "Product search",
    compareTitle: "Compare prices faster.",
    dashboardDescription:
      "Search products here. Your profile lives separately behind the circle in the top-left.",
    productName: "Product name",
    productPlaceholder: "Example: iPhone 15",
    search: "Search",
    searching: "Searching...",
    initialMessage: "Search for a product to compare sample prices.",
    emptyQuery: "Enter a product name first.",
    loadingPrices: "Searching prices...",
    resultsFound: (count: number, query: string) => `Showing ${count} sample results for "${query}".`,
    connectionError: "Could not connect to the scraper service. Check that it is running on port 8000.",
    bestPrice: "Best price",
    bestPriceLine: (currency: string, price: string, source: string) =>
      `Best price: ${currency} ${price} at ${source}`,
    noSearch: "No search yet",
    noSearchBody: "Results and price comparison will appear here.",
    searchSummary: "Search summary",
    results: "Results",
    lowestPrice: "Lowest price",
    averageSample: "Average sample",
    signOut: "Sign out",
    userProfile: "User profile",
    backToSearch: "Back to search",
    loadingProfile: "Loading profile...",
    signedInAs: "Signed in as",
    accountType: "Account type",
    demoUser: "Demo user",
    session: "Session",
    localBrowser: "Local browser",
    profileDetails: "Profile details",
    profileDescription:
      "This page is separated from the product search workspace. It only contains user information and account status."
  },
  fa: {
    loginBadge: "جستجوی قیمت محصول با هوش مصنوعی",
    loginTitle: "داشبورد نئونی برای مقایسه سریع قیمت‌ها.",
    loginSubtitle:
      "وارد شو تا پروفایل شخصی، جستجوی محصول و بهترین قیمت‌های نمونه را از سرویس Node.js ببینی.",
    fastTitle: "سریع",
    fastBody: "جریان کاری مبتنی بر جستجو.",
    profileTitle: "پروفایل",
    profileBody: "داشبورد شخصی کاربر.",
    readyTitle: "آماده",
    readyBody: "مسیر بک‌اند با Node.js.",
    welcome: "خوش برگشتی",
    signIn: "ورود",
    demoLogin: "این ورود فقط برای دموی محلی است. احراز هویت واقعی بعدا اضافه می‌شود.",
    name: "نام",
    email: "ایمیل",
    namePlaceholder: "پارسا امیری",
    emailPlaceholder: "parsa@example.com",
    loginError: "برای ادامه، نام و ایمیل را وارد کن.",
    continue: "ورود به پروفایل",
    brand: "AI Price Finder",
    searchWorkspace: "محیط جستجو",
    productSearch: "جستجوی محصول",
    compareTitle: "قیمت‌ها را سریع‌تر مقایسه کن.",
    dashboardDescription: "محصول را اینجا جستجو کن. پروفایل کاربر جداست و از دایره بالای صفحه باز می‌شود.",
    productName: "نام محصول",
    productPlaceholder: "مثال: iPhone 15",
    search: "جستجو",
    searching: "در حال جستجو...",
    initialMessage: "نام محصول را وارد کن تا قیمت‌های نمونه مقایسه شوند.",
    emptyQuery: "اول نام محصول را وارد کن.",
    loadingPrices: "در حال جستجوی قیمت‌ها...",
    resultsFound: (count: number, query: string) => `${count} نتیجه نمونه برای «${query}» پیدا شد.`,
    connectionError: "اتصال به سرویس جستجو برقرار نشد. بررسی کن scraper روی پورت 8000 اجرا باشد.",
    bestPrice: "بهترین قیمت",
    bestPriceLine: (currency: string, price: string, source: string) =>
      `بهترین قیمت: ${currency} ${price} در ${source}`,
    noSearch: "هنوز جستجویی انجام نشده",
    noSearchBody: "نتایج و مقایسه قیمت اینجا نمایش داده می‌شود.",
    searchSummary: "خلاصه جستجو",
    results: "نتایج",
    lowestPrice: "کمترین قیمت",
    averageSample: "میانگین نمونه",
    signOut: "خروج",
    userProfile: "پروفایل کاربر",
    backToSearch: "بازگشت به جستجو",
    loadingProfile: "در حال بارگذاری پروفایل...",
    signedInAs: "وارد شده با",
    accountType: "نوع حساب",
    demoUser: "کاربر دمو",
    session: "نشست",
    localBrowser: "مرورگر محلی",
    profileDetails: "جزئیات پروفایل",
    profileDescription: "این صفحه از محیط جستجوی محصول جداست و فقط اطلاعات کاربر و وضعیت حساب را نشان می‌دهد."
  },
  ar: {
    loginBadge: "بحث أسعار المنتجات بالذكاء الاصطناعي",
    loginTitle: "واجهة نيون لمقارنة الأسعار بسرعة.",
    loginSubtitle:
      "سجّل الدخول لفتح ملفك الشخصي والبحث عن المنتجات ومراجعة أفضل الأسعار التجريبية من خدمة Node.js.",
    fastTitle: "سريع",
    fastBody: "تجربة تبدأ من البحث.",
    profileTitle: "الملف الشخصي",
    profileBody: "لوحة شخصية للمستخدم.",
    readyTitle: "جاهز",
    readyBody: "مسار بك‌اند باستخدام Node.js.",
    welcome: "مرحباً بعودتك",
    signIn: "تسجيل الدخول",
    demoLogin: "هذا تسجيل دخول تجريبي محلي. يمكن إضافة المصادقة الحقيقية لاحقاً.",
    name: "الاسم",
    email: "البريد الإلكتروني",
    namePlaceholder: "أحمد علي",
    emailPlaceholder: "ahmad@example.com",
    loginError: "أدخل الاسم والبريد الإلكتروني للمتابعة.",
    continue: "المتابعة إلى الملف الشخصي",
    brand: "AI Price Finder",
    searchWorkspace: "مساحة البحث",
    productSearch: "بحث المنتج",
    compareTitle: "قارن الأسعار بسرعة أكبر.",
    dashboardDescription: "ابحث عن المنتجات هنا. الملف الشخصي منفصل ويمكن فتحه من الدائرة أعلى الصفحة.",
    productName: "اسم المنتج",
    productPlaceholder: "مثال: iPhone 15",
    search: "بحث",
    searching: "جار البحث...",
    initialMessage: "ابحث عن منتج لمقارنة الأسعار التجريبية.",
    emptyQuery: "أدخل اسم المنتج أولاً.",
    loadingPrices: "جار البحث عن الأسعار...",
    resultsFound: (count: number, query: string) => `تم عرض ${count} نتائج تجريبية لـ "${query}".`,
    connectionError: "تعذر الاتصال بخدمة البحث. تأكد أن scraper يعمل على المنفذ 8000.",
    bestPrice: "أفضل سعر",
    bestPriceLine: (currency: string, price: string, source: string) =>
      `أفضل سعر: ${currency} ${price} لدى ${source}`,
    noSearch: "لا يوجد بحث بعد",
    noSearchBody: "ستظهر النتائج ومقارنة الأسعار هنا.",
    searchSummary: "ملخص البحث",
    results: "النتائج",
    lowestPrice: "أقل سعر",
    averageSample: "متوسط العينة",
    signOut: "تسجيل الخروج",
    userProfile: "ملف المستخدم",
    backToSearch: "العودة إلى البحث",
    loadingProfile: "جار تحميل الملف الشخصي...",
    signedInAs: "تم تسجيل الدخول باسم",
    accountType: "نوع الحساب",
    demoUser: "مستخدم تجريبي",
    session: "الجلسة",
    localBrowser: "متصفح محلي",
    profileDetails: "تفاصيل الملف الشخصي",
    profileDescription: "هذه الصفحة منفصلة عن مساحة بحث المنتجات وتعرض فقط معلومات المستخدم وحالة الحساب."
  }
};
