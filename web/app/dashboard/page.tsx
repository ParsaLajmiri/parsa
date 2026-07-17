"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  applyDocumentLanguage,
  cartStorageKey,
  copy,
  getStoredLanguage,
  isRtl,
  languageStorageKey,
  type Language,
  userStorageKey
} from "../i18n";
import { BrandLogo } from "../components/BrandLogo";

type ProductSearchResult = {
  title: string;
  price: number;
  currency: string;
  source: string;
  url: string;
  imageUrl: string;
};

type SearchResponse = {
  query: string;
  results: ProductSearchResult[];
};

type UserProfile = {
  name: string;
  email: string;
  phone?: string;
  role?: "admin" | "user";
  token?: string;
};

type CartItem = ProductSearchResult & {
  quantity: number;
};

type SortMode = "recommended" | "price-asc" | "price-desc";
type ThemeMode = "dark" | "light";

type AssistantResponse = {
  query: string;
  answer: string;
  tips: string[];
};

type AssistantApiResponse = {
  answer?: string;
  intent?: "chat" | "product_search";
  searchQuery?: string;
  tips?: string[];
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  tips?: string[];
};

function HeaderIcon({ name }: { name: "cart" | "moon" | "translate" }) {
  const paths = {
    cart: (
      <>
        <path d="M6 6h15l-1.5 8.5H8L6 3H3" />
        <circle cx="9" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    moon: (
      <>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </>
    ),
    translate: (
      <>
        <path d="m5 8 6 6" />
        <path d="m4 14 6-6 2-3" />
        <path d="M2 5h12" />
        <path d="M7 2h1" />
        <path d="m22 22-5-10-5 10" />
        <path d="M14 18h6" />
      </>
    )
  };

  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
}

const themeStorageKey = "findora-theme";
const wishlistStorageKey = "findora-wishlist";
const wishlistItemsStorageKey = "findora-wishlist-items";

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.localStorage.getItem(themeStorageKey) === "light" ? "light" : "dark";
}

function initialChatStatus(language: Language) {
  if (language === "fa") {
    return "آماده بررسی و مقایسه محصولات";
  }
  if (language === "ar") {
    return "جاهز لمراجعة المنتجات ومقارنتها";
  }
  return "Ready to review and compare products";
}

export default function DashboardPage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>(getStoredLanguage);
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductSearchResult[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistUrls, setWishlistUrls] = useState<string[]>([]);
  const [wishlistItems, setWishlistItems] = useState<ProductSearchResult[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [wishlistLoaded, setWishlistLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginMode, setLoginMode] = useState<"user" | "admin">("user");
  const [loginName, setLoginName] = useState("");
  const [loginPhone, setLoginPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [selectedProduct, setSelectedProduct] = useState<ProductSearchResult | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [assistantResponse, setAssistantResponse] = useState<AssistantResponse | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState(() => initialChatStatus(getStoredLanguage()));
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const text = copy[language];
  const uiText = {
    en: {
      addToCart: "Add to cart",
      aiTitle: "Smart shopping assistant",
      askTitle: "Choose better. Buy with confidence.",
      bestProductTip: "Open Quick view to see the product details and actions.",
      chatTitle: "Findora Advisor",
      contact: "Contact",
      currentPrice: "Current sample price",
      detailsTitle: "Findora notes",
      emptyAnswer: (searchQuery: string) =>
        `I could not find sample offers for "${searchQuery}" yet. Try a more specific product name, brand, or model.`,
      emptyTipOne: "Use a model name if you have one.",
      emptyTipTwo: "Try words like phone, laptop, headphone, or brand names.",
      footerAbout: "About",
      footerSupport: "Support",
      guestMode: "Guest mode",
      light: "Light",
      dark: "Dark",
      modeDark: "Dark mode",
      modeLight: "Light mode",
      offer: "Offer",
      placeholder: "Example: A camera phone under $800",
      privacy: "Privacy",
      quickView: "Quick view",
      saved: "Saved",
      save: "Save",
      savedProduct: "Saved product",
      removedSaved: "Removed from saved",
      addedToCart: "Added to cart",
      send: "Send",
      source: "Source",
      thinking: "Thinking...",
      translate: "Translate",
      viewSource: "View source",
      signedIn: (role: string) => `${role} signed in`,
      answer: (count: number, searchQuery: string, currency: string, price: string, source: string) =>
        `I found ${count} offers for "${searchQuery}". The best sample price is ${currency} ${price} from ${source}.`,
      savingTip: (currency: string, amount: string) =>
        `You can save about ${currency} ${amount} by choosing the lowest offer.`,
      closePricesTip: "The sample offers are very close in price.",
      saveItemsTip: "Save items with the heart if you want to compare them later.",
      serviceError: "I could not reach the product service right now. Please make sure the scraper service is running."
    },
    fa: {
      addToCart: "افزودن به سبد",
      aiTitle: "دستیار هوشمند خرید",
      askTitle: "بهتر انتخاب کن، مطمئن‌تر بخر.",
      bestProductTip: "برای دیدن جزئیات و گزینه‌های محصول، نمای سریع را باز کن.",
      chatTitle: "مشاور خرید فایندورا",
      contact: "تماس",
      currentPrice: "قیمت نمونه فعلی",
      detailsTitle: "نکات Findora",
      emptyAnswer: (searchQuery: string) =>
        `فعلاً پیشنهادی برای «${searchQuery}» پیدا نکردم. نام محصول، برند یا مدل را دقیق‌تر وارد کن.`,
      emptyTipOne: "اگر مدل محصول را می‌دانی، همان را بنویس.",
      emptyTipTwo: "کلماتی مثل موبایل، لپ‌تاپ، هدفون یا نام برند را امتحان کن.",
      footerAbout: "درباره",
      footerSupport: "پشتیبانی",
      guestMode: "حالت مهمان",
      light: "روشن",
      dark: "تاریک",
      modeDark: "حالت تاریک",
      modeLight: "حالت روشن",
      offer: "پیشنهاد",
      placeholder: "مثلاً: گوشی مناسب عکاسی تا ۳۰ میلیون",
      privacy: "حریم خصوصی",
      quickView: "نمای سریع",
      saved: "ذخیره‌شده",
      save: "ذخیره",
      savedProduct: "محصول ذخیره شد",
      removedSaved: "از ذخیره‌ها حذف شد",
      addedToCart: "به سبد خرید اضافه شد",
      send: "ارسال",
      source: "منبع",
      thinking: "در حال فکر کردن...",
      translate: "ترجمه",
      viewSource: "مشاهده منبع",
      signedIn: (role: string) => `${role} وارد شده`,
      answer: (count: number, searchQuery: string, currency: string, price: string, source: string) =>
        `${count} پیشنهاد برای «${searchQuery}» پیدا کردم. بهترین قیمت نمونه ${currency} ${price} از ${source} است.`,
      savingTip: (currency: string, amount: string) =>
        `با انتخاب ارزان‌ترین پیشنهاد حدود ${currency} ${amount} صرفه‌جویی می‌کنی.`,
      closePricesTip: "قیمت‌های نمونه خیلی به هم نزدیک هستند.",
      saveItemsTip: "برای مقایسه بعدی، محصول‌ها را با قلب ذخیره کن.",
      serviceError: "الان به سرویس محصول وصل نشدم. مطمئن شو scraper روشن است."
    },
    ar: {
      addToCart: "أضف إلى السلة",
      aiTitle: "مساعد التسوق الذكي",
      askTitle: "اختر بشكل أفضل واشترِ بثقة.",
      bestProductTip: "افتح العرض السريع لرؤية تفاصيل المنتج والإجراءات.",
      chatTitle: "مستشار Findora",
      contact: "اتصال",
      currentPrice: "السعر التجريبي الحالي",
      detailsTitle: "ملاحظات Findora",
      emptyAnswer: (searchQuery: string) =>
        `لم أجد عروضاً تجريبية لـ "${searchQuery}" حالياً. جرّب اسم منتج أو علامة أو موديل أكثر تحديداً.`,
      emptyTipOne: "استخدم اسم الموديل إذا كنت تعرفه.",
      emptyTipTwo: "جرّب كلمات مثل هاتف أو لابتوب أو سماعة أو اسم العلامة.",
      footerAbout: "حول",
      footerSupport: "الدعم",
      guestMode: "وضع الزائر",
      light: "فاتح",
      dark: "داكن",
      modeDark: "الوضع الداكن",
      modeLight: "الوضع الفاتح",
      offer: "عرض",
      placeholder: "مثال: هاتف للتصوير ضمن ميزانيتي",
      privacy: "الخصوصية",
      quickView: "عرض سريع",
      saved: "محفوظ",
      save: "حفظ",
      savedProduct: "تم حفظ المنتج",
      removedSaved: "تمت إزالة الحفظ",
      addedToCart: "تمت الإضافة إلى السلة",
      send: "إرسال",
      source: "المصدر",
      thinking: "جار التفكير...",
      translate: "ترجمة",
      viewSource: "عرض المصدر",
      signedIn: (role: string) => `تم تسجيل الدخول كـ ${role}`,
      answer: (count: number, searchQuery: string, currency: string, price: string, source: string) =>
        `وجدت ${count} عروض لـ "${searchQuery}". أفضل سعر تجريبي هو ${currency} ${price} من ${source}.`,
      savingTip: (currency: string, amount: string) =>
        `يمكنك توفير حوالي ${currency} ${amount} باختيار أقل عرض.`,
      closePricesTip: "العروض التجريبية متقاربة جداً في السعر.",
      saveItemsTip: "احفظ المنتجات بالقلب إذا أردت مقارنتها لاحقاً.",
      serviceError: "تعذر الاتصال بخدمة المنتجات الآن. تأكد من تشغيل scraper."
    }
  }[language];
  const otpText = {
    en: {
      autoHint: "Enter the full code. If it is correct, you will be signed in automatically.",
      changePhone: "Change phone number",
      demoOtp: "Demo OTP",
      enterNamePhone: "Enter your name and phone number.",
      invalidOtp: "Invalid verification code.",
      invalidPhone: "Enter a valid phone number.",
      otpLabel: "Verification code",
      otpPlaceholder: "Enter 6-digit code",
      phoneLabel: "Phone number",
      phonePlaceholder: "09123456789",
      sendCode: "Send code"
    },
    fa: {
      autoHint: "کد را کامل وارد کن؛ اگر درست باشد خودکار وارد می‌شوی.",
      changePhone: "تغییر شماره",
      demoOtp: "کد تست",
      enterNamePhone: "نام و شماره موبایل را وارد کن.",
      invalidOtp: "کد تایید اشتباه است.",
      invalidPhone: "شماره موبایل معتبر وارد کن.",
      otpLabel: "کد تایید",
      otpPlaceholder: "کد ۶ رقمی را وارد کن",
      phoneLabel: "شماره موبایل",
      phonePlaceholder: "09123456789",
      sendCode: "ارسال کد"
    },
    ar: {
      autoHint: "أدخل الرمز كاملاً؛ إذا كان صحيحاً سيتم تسجيل الدخول تلقائياً.",
      changePhone: "تغيير الرقم",
      demoOtp: "رمز تجريبي",
      enterNamePhone: "أدخل الاسم ورقم الهاتف.",
      invalidOtp: "رمز التحقق غير صحيح.",
      invalidPhone: "أدخل رقم هاتف صحيحاً.",
      otpLabel: "رمز التحقق",
      otpPlaceholder: "أدخل الرمز المكون من 6 أرقام",
      phoneLabel: "رقم الهاتف",
      phonePlaceholder: "09123456789",
      sendCode: "إرسال الرمز"
    }
  }[language];
  const menuText = {
    en: {
      admin: "Admin panel",
      cart: "Cart",
      language: "Language",
      profile: "Profile"
    },
    fa: {
      admin: "پنل ادمین",
      cart: "سبد خرید",
      language: "زبان",
      profile: "پروفایل"
    },
    ar: {
      admin: "لوحة المدير",
      cart: "سلة التسوق",
      language: "اللغة",
      profile: "الملف الشخصي"
    }
  }[language];

  useEffect(() => {
    applyDocumentLanguage(language);
    const storedUser = window.localStorage.getItem(userStorageKey);

    if (!storedUser) {
      setUser(null);
      return;
    }

    try {
      setUser(JSON.parse(storedUser) as UserProfile);
    } catch {
      window.localStorage.removeItem(userStorageKey);
      setUser(null);
    }
  }, [language, router]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

  useEffect(() => {
    const storedCart = window.localStorage.getItem(cartStorageKey);

    if (!storedCart) {
      setCartLoaded(true);
      return;
    }

    try {
      setCartItems(JSON.parse(storedCart) as CartItem[]);
    } catch {
      window.localStorage.removeItem(cartStorageKey);
    } finally {
      setCartLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!cartLoaded) {
      return;
    }

    window.localStorage.setItem(cartStorageKey, JSON.stringify(cartItems));
    if (user?.phone) {
      fetch(`/api/backend/cart/${encodeURIComponent(user.phone)}`, {
        method: "PUT",
        headers: {
          ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ items: cartItems })
      }).catch(() => undefined);
    }
  }, [cartItems, cartLoaded, user?.phone]);

  useEffect(() => {
    const storedWishlist = window.localStorage.getItem(wishlistStorageKey);
    const storedWishlistItems = window.localStorage.getItem(wishlistItemsStorageKey);

    if (!storedWishlist && !storedWishlistItems) {
      setWishlistLoaded(true);
      return;
    }

    try {
      const savedUrls = storedWishlist ? (JSON.parse(storedWishlist) as string[]) : [];
      const savedItems = storedWishlistItems ? (JSON.parse(storedWishlistItems) as ProductSearchResult[]) : [];
      setWishlistItems(savedItems);
      setWishlistUrls(Array.from(new Set([...savedUrls, ...savedItems.map((item) => item.url)])));
    } catch {
      window.localStorage.removeItem(wishlistStorageKey);
      window.localStorage.removeItem(wishlistItemsStorageKey);
    } finally {
      setWishlistLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!wishlistLoaded) {
      return;
    }

    window.localStorage.setItem(wishlistStorageKey, JSON.stringify(wishlistUrls));
    window.localStorage.setItem(wishlistItemsStorageKey, JSON.stringify(wishlistItems));
    if (user?.phone) {
      fetch(`/api/backend/wishlist/${encodeURIComponent(user.phone)}`, {
        method: "PUT",
        headers: {
          ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ items: wishlistItems })
      }).catch(() => undefined);
    }
  }, [wishlistItems, wishlistLoaded, wishlistUrls, user?.phone, user?.token]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timer = window.setTimeout(() => setToastMessage(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chatMessages, status]);

  function handleLanguageChange(nextLanguage: Language) {
    setLanguage(nextLanguage);
    window.localStorage.setItem(languageStorageKey, nextLanguage);
    applyDocumentLanguage(nextLanguage);
    setMessage(initialChatStatus(nextLanguage));
    setLanguageOpen(false);
    setMenuOpen(false);
  }

  const initials = useMemo(() => {
    if (!user?.name) {
      return "U";
    }

    return user.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }, [user]);

  const cartCount = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  }, [cartItems]);

  const sourceOptions = useMemo(() => {
    return Array.from(new Set(results.map((result) => result.source)));
  }, [results]);

  const displayedResults = useMemo(() => {
    const filteredResults =
      sourceFilter === "all" ? results : results.filter((result) => result.source === sourceFilter);

    return [...filteredResults].sort((first, second) => {
      if (first.price === 0) {
        return 1;
      }

      if (second.price === 0) {
        return -1;
      }

      if (sortMode === "price-asc") {
        return first.price - second.price;
      }

      if (sortMode === "price-desc") {
        return second.price - first.price;
      }

      return results.indexOf(first) - results.indexOf(second);
    });
  }, [results, sortMode, sourceFilter]);

  function addToCart(product: ProductSearchResult) {
    setCartItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.url === product.url);
      let nextItems: CartItem[];

      if (existingItem) {
        nextItems = currentItems.map((item) =>
          item.url === product.url ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        nextItems = [...currentItems, { ...product, quantity: 1 }];
      }

      window.localStorage.setItem(cartStorageKey, JSON.stringify(nextItems));
      setToastMessage(uiText.addedToCart);
      return nextItems;
    });
  }

  function toggleWishlist(product: ProductSearchResult) {
    setWishlistUrls((currentUrls) => {
      if (currentUrls.includes(product.url)) {
        setToastMessage(uiText.removedSaved);
        setWishlistItems((currentItems) => currentItems.filter((item) => item.url !== product.url));
        return currentUrls.filter((url) => url !== product.url);
      }

      setToastMessage(uiText.savedProduct);
      setWishlistItems((currentItems) => {
        const withoutDuplicate = currentItems.filter((item) => item.url !== product.url);
        return [product, ...withoutDuplicate];
      });
      return [...currentUrls, product.url];
    });
  }

  function buildAssistantResponse(searchQuery: string, productResults: ProductSearchResult[]): AssistantResponse {
    const pricedResults = productResults.filter((product) => product.price > 0);

    if (pricedResults.length === 0) {
      return {
        query: searchQuery,
        answer: uiText.emptyAnswer(searchQuery),
        tips: [uiText.emptyTipOne, uiText.emptyTipTwo]
      };
    }

    const bestOffer = pricedResults[0];
    const highestOffer = pricedResults.reduce((highest, item) => (item.price > highest.price ? item : highest), bestOffer);
    const priceGap = Math.max(highestOffer.price - bestOffer.price, 0);

    return {
      query: searchQuery,
      answer: uiText.answer(productResults.length, searchQuery, bestOffer.currency, bestOffer.price.toFixed(2), bestOffer.source),
      tips: [
        priceGap > 0
          ? uiText.savingTip(bestOffer.currency, priceGap.toFixed(2))
          : uiText.closePricesTip,
        uiText.bestProductTip,
        uiText.saveItemsTip
      ]
    };
  }

  function getProductDetails(product: ProductSearchResult) {
    const title = product.title.toLowerCase();

    if (title.includes("phone") || title.includes("iphone") || title.includes("samsung")) {
      return ["Good fit for daily use, camera, and social apps.", "Check storage size, battery health, and warranty.", "Compare seller return policy before buying."];
    }

    if (title.includes("laptop") || title.includes("macbook")) {
      return ["Good fit for work, study, and portable productivity.", "Check RAM, storage, display size, and processor generation.", "Compare keyboard condition and warranty if buying used."];
    }

    if (title.includes("headphone") || title.includes("sony")) {
      return ["Good fit for music, calls, and travel.", "Check noise cancellation, battery life, and comfort.", "Compare replacement ear pads and warranty availability."];
    }

    return ["Check the exact model before buying.", "Compare price, source, warranty, and return policy.", "Use Save if you want to compare this item later."];
  }

  function handleLogout() {
    window.localStorage.removeItem(userStorageKey);
    setUser(null);
    setMenuOpen(false);
    router.push("/dashboard");
  }

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  }

  function completeUserLogin(name: string, phone: string, role: "admin" | "user" = "user", token?: string) {
    const nextUser: UserProfile = { name, email: phone, phone, role, token };
    window.localStorage.setItem(userStorageKey, JSON.stringify(nextUser));
    setUser(nextUser);
    setLoginError("");
    setOtpSent(false);
    setGeneratedOtp("");
    setOtpCode("");
    setLoginOpen(false);
    setMenuOpen(false);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loginMode === "admin") {
      const username = adminUsername.trim();

      try {
        const response = await fetch("/api/backend/auth/admin-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: adminPassword, username })
        });

        if (!response.ok) {
          throw new Error("Admin login failed");
        }

        const data = (await response.json()) as { token?: string; user: { name: string; phone: string; role: "admin" } };
        completeUserLogin(data.user.name, data.user.phone, data.user.role, data.token);
        return;
      } catch {
        // Fallback keeps the local demo usable if the backend is offline.
      }

      if (username !== "admin" || adminPassword !== "123455") {
        setLoginError("Invalid admin username or password.");
        return;
      }

      const nextUser: UserProfile = { name: "Admin", email: "admin@example.com", role: "admin" };
      window.localStorage.setItem(userStorageKey, JSON.stringify(nextUser));
      setUser(nextUser);
      setLoginError("");
      setLoginOpen(false);
      setMenuOpen(false);
      return;
    }

    const name = loginName.trim();
    const phone = loginPhone.trim();

    if (!name || !phone) {
      setLoginError(otpText.enterNamePhone);
      return;
    }

    if (!/^09\d{9}$/.test(phone) && !/^\+?\d{10,15}$/.test(phone)) {
      setLoginError(otpText.invalidPhone);
      return;
    }

    if (!otpSent) {
      try {
        const response = await fetch("/api/backend/auth/request-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone })
        });

        if (!response.ok) {
          throw new Error("OTP request failed");
        }

        const data = (await response.json()) as { code?: string };
        setGeneratedOtp(data.code ?? "");
        setOtpSent(true);
        setOtpCode("");
        setLoginError("");
      } catch {
        const nextOtp = Math.floor(100000 + Math.random() * 900000).toString();
        setGeneratedOtp(nextOtp);
        setOtpSent(true);
        setOtpCode("");
        setLoginError("");
      }
      return;
    }

    try {
      const response = await fetch("/api/backend/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode.trim(), phone })
      });

      if (response.ok) {
        const data = (await response.json()) as { token?: string; user: { name: string; phone: string; role: "user" } };
        completeUserLogin(data.user.name, data.user.phone, data.user.role, data.token);
        return;
      }
    } catch {
      // Fallback to local demo OTP below.
    }

    if (otpCode.trim() !== generatedOtp) {
      setLoginError(otpText.invalidOtp);
      return;
    }

    completeUserLogin(name, phone);
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setStatus("idle");
      setMessage(text.emptyQuery);
      return;
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmedQuery
    };
    const conversation = [...chatMessages, userMessage].slice(-8).map((chatMessage) => ({
      role: chatMessage.role,
      text: chatMessage.text
    }));

    setChatMessages((currentMessages) => [...currentMessages, userMessage]);
    setStatus("loading");
    setMessage(uiText.thinking);
    setQuery("");

    try {
      const routingResponse = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          messages: conversation,
          query: trimmedQuery,
          results: [],
          stage: "route"
        })
      });

      if (!routingResponse.ok) {
        throw new Error("Assistant request failed");
      }

      const routingData = (await routingResponse.json()) as AssistantApiResponse;

      if (routingData.intent !== "product_search") {
        const chatAnswer =
          routingData.answer ??
          (language === "fa"
            ? "متوجه شدم. کمی بیشتر توضیح بده تا بهتر کمکت کنم."
            : language === "ar"
              ? "فهمت. أخبرني بالمزيد حتى أساعدك بشكل أفضل."
              : "Got it. Tell me a little more so I can help.");
        const chatTips = Array.isArray(routingData.tips) ? routingData.tips.slice(0, 3) : [];

        setAssistantResponse({ query: trimmedQuery, answer: chatAnswer, tips: chatTips });
        setChatMessages((currentMessages) => [
          ...currentMessages,
          {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            text: chatAnswer,
            tips: chatTips
          }
        ]);
        setStatus("success");
        setMessage(uiText.aiTitle);
        return;
      }

      const productQuery = routingData.searchQuery?.trim() || trimmedQuery;
      setMessage(text.loadingPrices);
      const searchResponse = await fetch(`/api/search?q=${encodeURIComponent(productQuery)}`);

      if (!searchResponse.ok) {
        throw new Error("Search request failed");
      }

      const searchData = (await searchResponse.json()) as SearchResponse;
      const fallbackAssistant = buildAssistantResponse(searchData.query, searchData.results);
      let finalAssistant = fallbackAssistant;

      setResults(searchData.results);
      setSourceFilter("all");
      setSortMode("recommended");

      const answerResponse = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          messages: conversation,
          query: trimmedQuery,
          results: searchData.results,
          stage: "answer"
        })
      });

      if (answerResponse.ok) {
        const answerData = (await answerResponse.json()) as AssistantApiResponse;
        finalAssistant = {
          query: searchData.query,
          answer: answerData.answer ?? fallbackAssistant.answer,
          tips:
            Array.isArray(answerData.tips) && answerData.tips.length > 0
              ? answerData.tips.slice(0, 3)
              : fallbackAssistant.tips
        };
      }

      setAssistantResponse(finalAssistant);
      setChatMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: finalAssistant.answer,
          tips: finalAssistant.tips
        }
      ]);
      setStatus("success");
      setMessage(text.resultsFound(searchData.results.length, searchData.query));
    } catch {
      const errorAnswer =
        language === "fa"
          ? "الان نتونستم پاسخ کامل بدم. لطفاً دوباره امتحان کن."
          : language === "ar"
            ? "لم أتمكن من تقديم إجابة كاملة الآن. حاول مرة أخرى."
            : "I could not complete that response right now. Please try again.";

      setAssistantResponse({ query: trimmedQuery, answer: errorAnswer, tips: [] });
      setChatMessages((currentMessages) => [
        ...currentMessages,
        { id: `assistant-error-${Date.now()}`, role: "assistant", text: errorAnswer }
      ]);
      setStatus("error");
      setMessage(errorAnswer);
    }
  }

  return (
    <main className="findora-home-bg min-h-screen text-cyan-50" dir={isRtl(language) ? "rtl" : "ltr"}>
      <header className="sticky top-0 z-[300] overflow-visible border-b border-cyan-300/10 bg-slate-950/50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                aria-expanded={languageOpen}
                aria-label={uiText.translate}
                className="grid h-10 w-10 place-items-center rounded-2xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100 shadow-sm transition hover:border-cyan-200 hover:bg-cyan-300/20"
                onClick={() => setLanguageOpen((open) => !open)}
                title={uiText.translate}
                type="button"
              >
                <HeaderIcon name="translate" />
              </button>

              {languageOpen ? (
                <div className="absolute start-0 top-12 z-[9999] grid w-40 gap-2 rounded-2xl border border-cyan-300/20 bg-slate-950/95 p-2 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl">
                  {[
                    { code: "fa" as Language, label: "فارسی" },
                    { code: "en" as Language, label: "English" },
                    { code: "ar" as Language, label: "العربية" }
                  ].map((item) => (
                    <button
                      className={`rounded-xl border px-3 py-2 text-start text-xs font-black transition ${
                        language === item.code
                          ? "border-cyan-300/60 bg-cyan-300/20 text-cyan-100"
                          : "border-cyan-300/20 bg-cyan-300/10 text-slate-300 hover:border-cyan-300/40"
                      }`}
                      key={item.code}
                      onClick={() => handleLanguageChange(item.code)}
                      type="button"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              aria-label={theme === "dark" ? uiText.modeLight : uiText.modeDark}
              className="grid h-10 w-10 place-items-center rounded-2xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100 shadow-sm transition hover:border-cyan-200 hover:bg-cyan-300/20"
              onClick={toggleTheme}
              title={theme === "dark" ? uiText.modeLight : uiText.modeDark}
              type="button"
            >
              <HeaderIcon name="moon" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <BrandLogo iconOnly subtitle={text.searchWorkspace} />
            {user ? (
              <Link
                aria-label={menuText.cart}
                className="relative grid h-12 w-12 place-items-center rounded-2xl border border-lime-300/30 bg-lime-300/10 text-lime-100 shadow-[0_0_28px_rgba(132,204,22,0.12)] transition hover:border-lime-200 hover:bg-lime-300/20"
                href="/profile?section=cart"
                title={menuText.cart}
              >
                <HeaderIcon name="cart" />
                {cartCount > 0 ? (
                  <span className="absolute -end-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full border-2 border-slate-950 bg-rose-500 px-1 text-[11px] font-black leading-none text-white">
                    {cartCount > 99 ? "99+" : cartCount.toLocaleString(language === "fa" ? "fa-IR" : language)}
                  </span>
                ) : null}
              </Link>
            ) : (
              <Link
                aria-label={menuText.cart}
                className="relative grid h-12 w-12 place-items-center rounded-2xl border border-lime-300/30 bg-lime-300/10 text-lime-100 shadow-[0_0_28px_rgba(132,204,22,0.12)] transition hover:border-lime-200 hover:bg-lime-300/20"
                href="/login"
                title={menuText.cart}
              >
                <HeaderIcon name="cart" />
              </Link>
            )}
            {user ? (
              <Link
                aria-label="Open profile"
                className="grid h-12 w-12 place-items-center rounded-full border border-cyan-300/40 bg-cyan-300/10 text-base font-bold text-cyan-100 shadow-[0_0_28px_rgba(34,211,238,0.2)] transition hover:border-cyan-200 hover:bg-cyan-300/20"
                href="/profile"
                title="Profile"
              >
                {initials}
              </Link>
            ) : (
              <Link
                className="rounded-full border border-fuchsia-300/25 bg-fuchsia-300/10 px-4 py-2 text-sm font-bold text-fuchsia-100 transition hover:border-fuchsia-300/45 hover:bg-fuchsia-300/15"
                href="/login"
              >
                {text.signIn}
              </Link>
            )}
          </div>
        </div>
      </header>

      {loginOpen ? (
        <div className="fixed inset-0 z-[200] grid place-items-center overflow-y-auto bg-slate-950/75 px-4 py-6 backdrop-blur-sm">
          <div className="neon-panel max-h-[calc(100vh-48px)] w-full max-w-md overflow-y-auto rounded-lg p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-cyan-200">{text.welcome}</p>
                <h2 className="mt-2 text-3xl font-bold text-white">{text.signIn}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">{text.demoLogin}</p>
              </div>
              <button
                aria-label="Close login"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-cyan-100 transition hover:border-cyan-300/40"
                onClick={() => setLoginOpen(false)}
                type="button"
              >
                <span className="text-xl leading-none">x</span>
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2 rounded-lg border border-cyan-300/20 bg-slate-950/30 p-1">
              <button
                className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                  loginMode === "user" ? "bg-cyan-300/20 text-cyan-100" : "text-slate-400 hover:text-cyan-100"
                }`}
                onClick={() => {
                setLoginMode("user");
                setLoginError("");
                setOtpSent(false);
                setOtpCode("");
                setGeneratedOtp("");
              }}
                type="button"
              >
                User login
              </button>
              <button
                className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                  loginMode === "admin" ? "bg-fuchsia-300/20 text-fuchsia-100" : "text-slate-400 hover:text-fuchsia-100"
                }`}
                onClick={() => {
                setLoginMode("admin");
                setLoginError("");
                setOtpSent(false);
                setOtpCode("");
                setGeneratedOtp("");
              }}
                type="button"
              >
                Admin login
              </button>
            </div>

            <form className="mt-6 grid gap-4" onSubmit={handleLogin}>
              {loginMode === "user" ? (
                <>
                  <div>
                    <label className="text-sm font-semibold text-slate-200" htmlFor="name">
                      {text.name}
                    </label>
                    <input
                      className="neon-input mt-2 min-h-12 w-full rounded-lg px-4 outline-none transition placeholder:text-slate-500"
                      id="name"
                      onChange={(event) => setLoginName(event.target.value)}
                      placeholder={text.namePlaceholder}
                      type="text"
                      value={loginName}
                    />
                  </div>

                <div>
                  <label className="text-sm font-semibold text-slate-200" htmlFor="phone">
                    {otpText.phoneLabel}
                  </label>
                  <input
                    className="neon-input mt-2 min-h-12 w-full rounded-lg px-4 outline-none transition placeholder:text-slate-500"
                    disabled={otpSent}
                    id="phone"
                    onChange={(event) => setLoginPhone(event.target.value)}
                    placeholder={otpText.phonePlaceholder}
                    type="tel"
                    value={loginPhone}
                  />
                </div>

                {otpSent ? (
                  <div>
                    <label className="text-sm font-semibold text-slate-200" htmlFor="otp-code">
                      {otpText.otpLabel}
                    </label>
                    <input
                      className="neon-input mt-2 min-h-12 w-full rounded-lg px-4 outline-none transition placeholder:text-slate-500"
                      id="otp-code"
                      inputMode="numeric"
                      maxLength={6}
                      onChange={(event) => {
                        const nextCode = event.target.value.replace(/\D/g, "").slice(0, 6);
                        setOtpCode(nextCode);

                        if (nextCode.length === 6) {
                          if (nextCode === generatedOtp) {
                            completeUserLogin(loginName.trim(), loginPhone.trim());
                          } else {
                            setLoginError(otpText.invalidOtp);
                          }
                        } else {
                          setLoginError("");
                        }
                      }}
                      placeholder={otpText.otpPlaceholder}
                      type="text"
                      value={otpCode}
                    />
                    <div className="mt-3 rounded-lg border border-lime-300/20 bg-lime-300/10 px-3 py-2 text-sm font-semibold text-lime-100">
                      {otpText.demoOtp}: {generatedOtp}
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {otpText.autoHint}
                    </p>
                    <button
                      className="mt-3 rounded-lg border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-xs font-bold text-cyan-100"
                      onClick={() => {
                        setOtpSent(false);
                        setGeneratedOtp("");
                        setOtpCode("");
                        setLoginError("");
                      }}
                      type="button"
                    >
                      {otpText.changePhone}
                    </button>
                  </div>
                ) : null}
              </>
              ) : (
                <>
                  <div>
                    <label className="text-sm font-semibold text-slate-200" htmlFor="admin-username">
                      Username
                    </label>
                    <input
                      className="neon-input mt-2 min-h-12 w-full rounded-lg px-4 outline-none transition placeholder:text-slate-500"
                      id="admin-username"
                      onChange={(event) => setAdminUsername(event.target.value)}
                      placeholder="admin"
                      type="text"
                      value={adminUsername}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-slate-200" htmlFor="admin-password">
                      Password
                    </label>
                    <input
                      className="neon-input mt-2 min-h-12 w-full rounded-lg px-4 outline-none transition placeholder:text-slate-500"
                      id="admin-password"
                      onChange={(event) => setAdminPassword(event.target.value)}
                      placeholder="123455"
                      type="password"
                      value={adminPassword}
                    />
                  </div>
                </>
              )}

              {loginError ? <p className="text-sm font-medium text-rose-300">{loginError}</p> : null}

              {loginMode === "admin" || !otpSent ? (
                <button className="neon-button min-h-12 rounded-lg px-5 font-semibold text-white transition" type="submit">
                  {loginMode === "admin" ? "Enter admin panel" : otpText.sendCode}
                </button>
              ) : null}
            </form>
          </div>
        </div>
      ) : null}

      <section className="mx-auto max-w-5xl px-6 py-10">
        <section className="flex flex-col gap-6">
          <div className="neon-panel rounded-lg p-6 sm:p-8">
            <p className="text-sm font-semibold text-cyan-200">{uiText.aiTitle}</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight text-white sm:text-5xl">
              {uiText.askTitle}
            </h1>
          </div>

          <div className="neon-panel rounded-lg p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full border border-cyan-300/30 bg-cyan-300/10 text-sm font-bold text-cyan-100">
                AI
              </div>
              <div>
                <p className="text-sm font-bold text-white">{uiText.chatTitle}</p>
                <p className="text-xs text-slate-400">{message}</p>
              </div>
            </div>

            <div className="grid max-h-[440px] gap-4 overflow-y-auto pe-1">
              {chatMessages.length === 0 ? (
                <div className="rounded-lg border border-cyan-300/15 bg-cyan-300/5 p-4 text-sm leading-6 text-slate-300">
                  {language === "fa"
                    ? "محصول یا نیازت را بنویس؛ پیشنهادها را بررسی و مقایسه می‌کنم."
                    : language === "ar"
                      ? "اكتب المنتج أو احتياجك وسأراجع الخيارات وأقارنها."
                      : "Describe what you need and I’ll review and compare the options."}
                </div>
              ) : null}

              {chatMessages.map((chatMessage) => (
                <div
                  className={`flex ${chatMessage.role === "user" ? "justify-end" : "justify-start"}`}
                  key={chatMessage.id}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-lg ${
                      chatMessage.role === "user"
                        ? "bg-gradient-to-r from-cyan-400 to-fuchsia-500 text-white"
                        : "border border-cyan-300/15 bg-slate-950/60 text-slate-200"
                    }`}
                  >
                    <p>{chatMessage.text}</p>
                    {chatMessage.tips && chatMessage.tips.length > 0 ? (
                      <div className="mt-3 grid gap-2">
                        {chatMessage.tips.map((tip) => (
                          <div
                            className="rounded-lg border border-cyan-300/15 bg-cyan-300/5 px-3 py-2 text-xs text-slate-300"
                            key={tip}
                          >
                            {tip}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}

              {status === "loading" ? (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-cyan-300/15 bg-slate-950/60 px-4 py-3 text-sm font-semibold text-cyan-100">
                    {uiText.thinking}
                  </div>
                </div>
              ) : null}
              <div ref={chatEndRef} />
            </div>

            <form className="mt-5 flex flex-col gap-3 border-t border-cyan-300/10 pt-4 sm:flex-row" onSubmit={handleSearch}>
              <label className="sr-only" htmlFor="chat-query">
                {text.productName}
              </label>
              <input
                autoComplete="off"
                className="neon-input min-h-12 flex-1 rounded-lg px-4 text-base outline-none transition placeholder:text-slate-500"
                id="chat-query"
                onChange={(event) => setQuery(event.target.value)}
                placeholder={uiText.placeholder}
                type="text"
                value={query}
              />
              <button
                className="neon-button min-h-12 rounded-lg px-6 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                disabled={status === "loading" || !query.trim()}
                type="submit"
              >
                {status === "loading" ? uiText.thinking : uiText.send}
              </button>
            </form>
          </div>

          {results.length > 0 ? (
            <div className="neon-panel rounded-lg p-4">
              <div className="grid gap-3 md:grid-cols-[1fr_180px_180px] md:items-end">
                <div>
                  <p className="mt-1 text-sm text-slate-400">
                    Showing {displayedResults.length} of {results.length} offers.
                  </p>
                </div>
                <label className="grid gap-2 text-xs font-semibold text-slate-300">
                  {uiText.source}
                  <select
                    className="neon-input min-h-11 rounded-lg px-3 outline-none"
                    onChange={(event) => setSourceFilter(event.target.value)}
                    value={sourceFilter}
                  >
                    <option value="all">All sources</option>
                    {sourceOptions.map((source) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-xs font-semibold text-slate-300">
                  Sort
                  <select
                    className="neon-input min-h-11 rounded-lg px-3 outline-none"
                    onChange={(event) => setSortMode(event.target.value as SortMode)}
                    value={sortMode}
                  >
                    <option value="recommended">Recommended</option>
                    <option value="price-asc">Lowest price</option>
                    <option value="price-desc">Highest price</option>
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          {status === "success" && results.length > 0 && displayedResults.length === 0 ? (
            <div className="neon-panel rounded-lg border-dashed p-8 text-center">
              <p className="text-sm font-semibold text-white">No offers match this filter</p>
              <button
                className="mt-4 rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm font-semibold text-cyan-100"
                onClick={() => setSourceFilter("all")}
                type="button"
              >
                Show all sources
              </button>
            </div>
          ) : null}

          {status === "loading" ? (
            <div className="grid gap-4">
              {[0, 1, 2].map((item) => (
                <div className="neon-panel rounded-lg p-4" key={item}>
                  <div className="grid gap-4 md:grid-cols-[150px_1fr]">
                    <div className="h-40 animate-pulse rounded-lg bg-cyan-300/10" />
                    <div className="grid gap-3">
                      <div className="h-5 w-2/3 animate-pulse rounded bg-cyan-300/10" />
                      <div className="h-4 w-1/3 animate-pulse rounded bg-cyan-300/10" />
                      <div className="mt-auto h-10 w-full animate-pulse rounded bg-cyan-300/10" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="grid gap-4">
            {displayedResults.map((result, index) => (
              <article
                className="neon-panel rounded-lg p-4 transition hover:border-cyan-300/50"
                key={`${result.source}-${result.price}`}
              >
                <div className="grid gap-4 md:grid-cols-[150px_1fr]">
                  <div className="relative overflow-hidden rounded-lg border border-cyan-300/20 bg-slate-950/50">
                    <img
                      alt={result.title}
                      className="h-40 w-full object-cover transition duration-300 hover:scale-105 md:h-full"
                        src={result.imageUrl}
                      />
                    <button
                      aria-label="Save product"
                      className={`absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full border backdrop-blur ${
                        wishlistUrls.includes(result.url)
                          ? "border-rose-300/70 bg-rose-400/25 text-rose-100"
                          : "border-white/20 bg-slate-950/45 text-white hover:border-rose-300/60 hover:text-rose-100"
                      }`}
                      onClick={() => toggleWishlist(result)}
                      type="button"
                    >
                      <svg
                        aria-hidden="true"
                        className="h-4 w-4"
                        fill={wishlistUrls.includes(result.url) ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                      >
                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
                      </svg>
                    </button>
                    {index === 0 && sortMode !== "price-desc" ? (
                      <span className="absolute start-3 top-3 rounded-full bg-lime-300 px-2.5 py-1 text-xs font-bold text-slate-950">
                        Best
                      </span>
                    ) : null}
                  </div>
                  <div className="grid h-full gap-4 md:grid-cols-[1fr_200px]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold">{result.title}</h2>
                        {index === 0 && sortMode !== "price-desc" ? (
                          <span className="rounded-lg border border-lime-300/30 bg-lime-300/10 px-2.5 py-1 text-xs font-semibold text-lime-200">
                            {text.bestPrice}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{result.source}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-xs text-cyan-100">
                          {uiText.offer}
                        </span>
                        <span className="rounded-full border border-fuchsia-300/20 bg-fuchsia-300/10 px-2.5 py-1 text-xs text-fuchsia-100">
                          {uiText.source}
                        </span>
                      </div>
                    </div>
                    <div className="flex h-full flex-col gap-3 md:items-stretch">
                      <p className="text-xl font-bold text-cyan-200">
                        {result.price > 0 ? `${result.currency} ${result.price.toLocaleString("fa-IR")}` : "Search store"}
                      </p>
                      <div className="mt-auto grid gap-2">
                        {result.price > 0 ? (
                          <button
                            className="min-h-10 w-full rounded-lg border border-lime-300/30 bg-lime-300/10 px-3 py-2 text-center text-sm font-semibold text-lime-100 transition hover:border-lime-300/60 hover:bg-lime-300/20"
                            onClick={() => addToCart(result)}
                            type="button"
                          >
                            {uiText.addToCart}
                          </button>
                        ) : null}
                        <button
                          className="min-h-10 w-full rounded-lg border border-fuchsia-300/25 bg-fuchsia-300/10 px-3 py-2 text-center text-sm font-semibold text-fuchsia-100 transition hover:border-fuchsia-300/55 hover:bg-fuchsia-300/20"
                          onClick={() => setSelectedProduct(result)}
                          type="button"
                        >
                          {uiText.quickView}
                        </button>
                        <a
                          className="grid min-h-10 w-full place-items-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-center text-sm font-semibold text-cyan-100 transition hover:border-cyan-300/50"
                          href={result.url}
                          rel="noreferrer"
                          target="_blank"
                        >
                          {uiText.viewSource}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      <footer className="mx-auto flex max-w-5xl flex-col gap-3 border-t border-cyan-300/10 px-6 py-6 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <p>Findora</p>
        <div className="flex flex-wrap gap-4 sm:justify-end">
          <Link className="transition hover:text-cyan-100" href="/profile?section=about">
            {uiText.footerAbout}
          </Link>
          <Link className="transition hover:text-cyan-100" href="/profile?section=support">
            {uiText.footerSupport}
          </Link>
          <a className="transition hover:text-cyan-100" href="tel:+982100000000">
            {uiText.contact}
          </a>
        </div>
      </footer>

      {aboutOpen ? (
        <div className="fixed inset-0 z-[210] grid place-items-center bg-slate-950/75 px-4 backdrop-blur-sm">
          <div className="neon-panel w-full max-w-md rounded-lg p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-cyan-200">{uiText.footerAbout}</p>
                <h2 className="mt-2 text-2xl font-bold text-white">Findora</h2>
              </div>
              <button
                aria-label="Close about"
                className="grid h-10 w-10 place-items-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-cyan-100"
                onClick={() => setAboutOpen(false)}
                type="button"
              >
                <span className="text-xl leading-none">x</span>
              </button>
            </div>
            <div className="mt-5 rounded-lg border border-cyan-300/15 bg-cyan-300/5 p-4">
              <p className="text-sm text-slate-400">شماره تماس</p>
              <a className="mt-2 block text-2xl font-bold text-cyan-100" href="tel:+982100000000">
                021-00000000
              </a>
            </div>
          </div>
        </div>
      ) : null}

      {selectedProduct ? (
        <div className="fixed inset-0 z-[210] grid place-items-center bg-slate-950/75 px-4 backdrop-blur-sm">
          <div className="neon-panel max-h-[90vh] w-full max-w-3xl overflow-auto rounded-lg p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-cyan-200">{selectedProduct.source}</p>
                <h2 className="mt-2 text-3xl font-bold text-white">{selectedProduct.title}</h2>
              </div>
              <button
                aria-label="Close product details"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-cyan-100"
                onClick={() => setSelectedProduct(null)}
                type="button"
              >
                <span className="text-xl leading-none">x</span>
              </button>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-[260px_1fr]">
              <img
                alt={selectedProduct.title}
                className="h-64 w-full rounded-lg border border-cyan-300/20 object-cover"
                src={selectedProduct.imageUrl}
              />
              <div className="flex flex-col gap-4">
                <div className="rounded-lg border border-cyan-300/15 bg-cyan-300/5 p-4">
                  <p className="text-sm text-slate-400">{uiText.currentPrice}</p>
                  <p className="mt-2 text-4xl font-bold text-cyan-200">
                    {selectedProduct.price > 0
                      ? `${selectedProduct.currency} ${selectedProduct.price.toLocaleString("fa-IR")}`
                      : "Search store"}
                  </p>
                </div>
                <div className="rounded-lg border border-fuchsia-300/15 bg-fuchsia-300/5 p-4">
                  <p className="text-sm font-semibold text-fuchsia-100">{uiText.detailsTitle}</p>
                  <div className="mt-3 grid gap-2">
                    {getProductDetails(selectedProduct).map((detail) => (
                      <p className="text-sm leading-6 text-slate-300" key={detail}>
                        {detail}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedProduct.price > 0 ? (
                    <button
                      className="min-h-11 rounded-lg border border-lime-300/30 bg-lime-300/10 px-4 py-2 text-sm font-semibold text-lime-100"
                      onClick={() => addToCart(selectedProduct)}
                      type="button"
                    >
                      {uiText.addToCart}
                    </button>
                  ) : null}
                  <button
                    className="min-h-11 rounded-lg border border-rose-300/25 bg-rose-300/10 px-4 py-2 text-sm font-semibold text-rose-100"
                    onClick={() => toggleWishlist(selectedProduct)}
                    type="button"
                  >
                    {wishlistUrls.includes(selectedProduct.url) ? uiText.saved : uiText.save}
                  </button>
                </div>
                <a
                  className="grid min-h-11 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm font-semibold text-cyan-100"
                  href={selectedProduct.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  {uiText.viewSource}
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {toastMessage ? (
        <div className="fixed bottom-5 end-5 z-[220] rounded-lg border border-cyan-300/25 bg-slate-950/90 px-4 py-3 text-sm font-semibold text-cyan-100 shadow-[0_18px_55px_rgba(0,0,0,0.35)] backdrop-blur">
          {toastMessage}
        </div>
      ) : null}
    </main>
  );
}

