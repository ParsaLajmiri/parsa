"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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

type UserProfile = {
  name: string;
  email: string;
  phone?: string;
  role?: "admin" | "user";
};

type CartItem = {
  title: string;
  price: number;
  currency: string;
  source: string;
  url: string;
  imageUrl: string;
  quantity: number;
};

type OrderHistoryItem = {
  id: string;
  createdAt: string;
  paymentMethod: string;
  total: number;
  items: CartItem[];
};

type ProfileSection = "account" | "devices" | "wallet" | "cards" | "cart" | "history" | "support";
type ThemeMode = "dark" | "light";

const themeStorageKey = "findora-theme";
const walletStorageKey = "findora-wallet-balance";
const supportTicketsStorageKey = "findora-support-tickets";
const orderHistoryStorageKey = "findora-order-history";

type SupportTicket = {
  id: string;
  message: string;
  status: "open" | "answered";
  subject: string;
};

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.localStorage.getItem(themeStorageKey) === "light" ? "light" : "dark";
}

const profileText = {
  en: {
    account: "Account settings",
    accountHint: "Profile, mobile number, and personal details",
    activeDevices: "Active devices",
    activeDevicesHint: "Devices connected to this account",
    bankCards: "Bank cards",
    browser: "Browser",
    cart: "Shopping cart",
    cartHint: "Items saved for checkout",
    cartTotal: "Cart total",
    currentDevice: "Current device",
    deleteAllDevices: "Remove all devices",
    deleteDevice: "Remove device",
    devices: "devices",
    firstLogin: "First login",
    ipAddress: "IP address",
    lastActivity: "Last activity",
    mobileNumber: "Mobile number",
    orderHistory: "Purchase history",
    pageTitle: "Profile",
    pageSubtitle: "Manage your account, devices, cart, and orders.",
    profile: "Profile",
    safe: "Trusted",
    searchPlaceholder: "Search products, prices, orders...",
    supportTickets: "Support tickets",
    unknown: "Unknown",
    viewCartPage: "Open full cart",
    wallet: "Wallet",
    walletBalance: "0",
    welcome: "Welcome back"
  },
  fa: {
    account: "تنظیمات حساب کاربری",
    accountHint: "پروفایل، شماره موبایل و اطلاعات شخصی",
    activeDevices: "دستگاه‌های فعال",
    activeDevicesHint: "فهرست دستگاه‌های متصل به این حساب",
    bankCards: "کارت‌های بانکی",
    browser: "مرورگر",
    cart: "سبد خرید",
    cartHint: "محصولات ذخیره‌شده برای خرید",
    cartTotal: "جمع سبد خرید",
    currentDevice: "دستگاه فعلی",
    deleteAllDevices: "حذف همه دستگاه‌ها",
    deleteDevice: "حذف دستگاه",
    devices: "دستگاه",
    firstLogin: "اولین ورود",
    ipAddress: "آی‌پی دستگاه",
    lastActivity: "آخرین فعالیت",
    mobileNumber: "شماره موبایل",
    orderHistory: "تاریخچه خرید",
    pageTitle: "پروفایل",
    pageSubtitle: "مدیریت پروفایل، کیف پول، کارت‌ها و سفارش‌ها",
    profile: "پروفایل",
    safe: "مطمئن",
    searchPlaceholder: "جستجوی محصول، قیمت، سفارش...",
    supportTickets: "تیکت‌های پشتیبانی",
    unknown: "نامشخص",
    viewCartPage: "باز کردن صفحه سبد خرید",
    wallet: "کیف پول",
    walletBalance: "۰",
    welcome: "خوش آمدی"
  },
  ar: {
    account: "إعدادات الحساب",
    accountHint: "الملف الشخصي ورقم الهاتف والمعلومات الشخصية",
    activeDevices: "الأجهزة النشطة",
    activeDevicesHint: "الأجهزة المتصلة بهذا الحساب",
    bankCards: "البطاقات البنكية",
    browser: "المتصفح",
    cart: "سلة التسوق",
    cartHint: "العناصر المحفوظة للدفع",
    cartTotal: "إجمالي السلة",
    currentDevice: "الجهاز الحالي",
    deleteAllDevices: "إزالة كل الأجهزة",
    deleteDevice: "إزالة الجهاز",
    devices: "أجهزة",
    firstLogin: "أول دخول",
    ipAddress: "عنوان الجهاز",
    lastActivity: "آخر نشاط",
    mobileNumber: "رقم الهاتف",
    orderHistory: "سجل الشراء",
    pageTitle: "الملف الشخصي",
    pageSubtitle: "إدارة الحساب والمحفظة والبطاقات والطلبات",
    profile: "الملف الشخصي",
    safe: "موثوق",
    searchPlaceholder: "ابحث عن المنتجات والأسعار والطلبات...",
    supportTickets: "تذاكر الدعم",
    unknown: "غير معروف",
    viewCartPage: "فتح صفحة السلة",
    wallet: "المحفظة",
    walletBalance: "٠",
    welcome: "مرحباً بعودتك"
  }
};

function Icon({ name }: { name: ProfileSection | "logout" | "search" | "device" | "translate" | "moon" }) {
  const common = "h-5 w-5";
  const paths = {
    account: (
      <>
        <path d="M20 21a8 8 0 0 0-16 0" />
        <circle cx="12" cy="7" r="4" />
      </>
    ),
    devices: (
      <>
        <rect height="12" rx="2" width="18" x="3" y="4" />
        <path d="M8 20h8" />
        <path d="M12 16v4" />
      </>
    ),
    wallet: (
      <>
        <path d="M19 7V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6" />
        <path d="M16 14h.01" />
      </>
    ),
    cards: (
      <>
        <rect height="14" rx="2" width="20" x="2" y="5" />
        <path d="M2 10h20" />
      </>
    ),
    cart: (
      <>
        <path d="M6 6h15l-1.5 8.5H8L6 3H3" />
        <circle cx="9" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <path d="M3 4v5h5" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    support: (
      <>
        <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
        <path d="M4 15a2 2 0 0 0 2 2h1v-6H6a2 2 0 0 0-2 2v2Z" />
        <path d="M20 15a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2v2Z" />
        <path d="M14 19h-3" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="M16 17l5-5-5-5" />
        <path d="M21 12H9" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </>
    ),
    device: (
      <>
        <rect height="16" rx="2" width="10" x="7" y="4" />
        <path d="M11 18h2" />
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
    ),
    moon: (
      <>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </>
    )
  };

  return (
    <svg
      aria-hidden="true"
      className={common}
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

function formatCartPrice(currency: string, price: number) {
  const label = currency === "USD" ? "تومان" : currency;
  return `${label} ${Math.round(price).toLocaleString("fa-IR")}`;
}

function formatToman(price: number) {
  return `${Math.round(price).toLocaleString("fa-IR")} تومان`;
}

function formatOrderDate(date: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date(date));
}

export default function ProfilePage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("en");
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [activeSection, setActiveSection] = useState<ProfileSection>("devices");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [walletAmount, setWalletAmount] = useState("");
  const [walletBalance, setWalletBalance] = useState(0);
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketSubject, setTicketSubject] = useState("");
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryItem[]>([]);
  const text = copy[language];
  const pText = profileText[language];
  const rtl = isRtl(language);

  useEffect(() => {
    const storedLanguage = getStoredLanguage();
    setLanguage(storedLanguage);
    applyDocumentLanguage(storedLanguage);
    const storedUser = window.localStorage.getItem(userStorageKey);
    const storedCart = window.localStorage.getItem(cartStorageKey);
    const storedWallet = window.localStorage.getItem(walletStorageKey);
    const storedTickets = window.localStorage.getItem(supportTicketsStorageKey);
    const storedOrders = window.localStorage.getItem(orderHistoryStorageKey);
    const requestedSection = new URLSearchParams(window.location.search).get("section") as ProfileSection | null;

    if (!storedUser) {
      router.replace("/");
      return;
    }

    if (
      requestedSection &&
      ["account", "devices", "wallet", "cards", "cart", "history", "support"].includes(requestedSection)
    ) {
      setActiveSection(requestedSection);
    }

    try {
      setUser(JSON.parse(storedUser) as UserProfile);
    } catch {
      window.localStorage.removeItem(userStorageKey);
      router.replace("/");
    }

    if (storedCart) {
      try {
        setCartItems(JSON.parse(storedCart) as CartItem[]);
      } catch {
        window.localStorage.removeItem(cartStorageKey);
      }
    }

    if (storedWallet) {
      setWalletBalance(Number(storedWallet) || 0);
    }

    if (storedTickets) {
      try {
        setSupportTickets(JSON.parse(storedTickets) as SupportTicket[]);
      } catch {
        window.localStorage.removeItem(supportTicketsStorageKey);
      }
    }

    if (storedOrders) {
      try {
        setOrderHistory(JSON.parse(storedOrders) as OrderHistoryItem[]);
      } catch {
        window.localStorage.removeItem(orderHistoryStorageKey);
      }
    }
  }, [router]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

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

  const cartTotal = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cartItems]);

  const devices = useMemo(
    () => [
      {
        id: "current-browser",
        name: "Windows (Chrome)",
        status: pText.currentDevice,
        ip: "127.0.0.1",
        firstLogin: "2026/07/08 - 09:10",
        lastActivity: "2026/07/08 - now"
      },
      {
        id: "mobile",
        name: "iPhone",
        status: pText.safe,
        ip: pText.unknown,
        firstLogin: "2026/07/05 - 14:20",
        lastActivity: "2026/07/07 - 21:45"
      },
      {
        id: "desktop",
        name: "macOS (Chrome)",
        status: pText.safe,
        ip: "10.89.80.104",
        firstLogin: "2026/07/01 - 23:05",
        lastActivity: "2026/07/06 - 18:16"
      }
    ],
    [pText]
  );

  const navItems: Array<{ key: ProfileSection; title: string; subtitle: string; count?: string | number }> = [
    { key: "account", title: pText.account, subtitle: pText.accountHint },
    { key: "devices", title: pText.activeDevices, subtitle: `${devices.length} ${pText.devices}`, count: devices.length },
    { key: "wallet", title: pText.wallet, subtitle: formatToman(walletBalance) },
    { key: "cards", title: pText.bankCards, subtitle: "1" },
    { key: "cart", title: pText.cart, subtitle: `${cartCount}` },
    { key: "history", title: pText.orderHistory, subtitle: orderHistory.length.toLocaleString("fa-IR") },
    { key: "support", title: pText.supportTickets, subtitle: supportTickets.length.toLocaleString("fa-IR") }
  ];

  function handleLogout() {
    window.localStorage.removeItem(userStorageKey);
    router.push("/");
  }

  function handleLanguageChange(nextLanguage: Language) {
    setLanguage(nextLanguage);
    window.localStorage.setItem(languageStorageKey, nextLanguage);
    applyDocumentLanguage(nextLanguage);
    setLanguageOpen(false);
  }

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  }

  function chargeWallet() {
    const amount = Number(walletAmount.replace(/[^\d]/g, ""));

    if (!amount || amount < 1000) {
      return;
    }

    const nextBalance = walletBalance + amount;
    setWalletBalance(nextBalance);
    setWalletAmount("");
    window.localStorage.setItem(walletStorageKey, String(nextBalance));
  }

  function submitTicket() {
    if (!ticketSubject.trim() || !ticketMessage.trim()) {
      return;
    }

    const nextTickets: SupportTicket[] = [
      {
        id: `TCK-${Date.now().toString().slice(-6)}`,
        message: ticketMessage.trim(),
        status: "open",
        subject: ticketSubject.trim()
      },
      ...supportTickets
    ];

    setSupportTickets(nextTickets);
    setTicketMessage("");
    setTicketSubject("");
    window.localStorage.setItem(supportTicketsStorageKey, JSON.stringify(nextTickets));
  }

  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-6 text-slate-900">
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-5 text-sm text-slate-500 shadow-sm">
          {text.loadingProfile}
        </div>
      </main>
    );
  }

  return (
    <main className="profile-neon min-h-screen text-cyan-50" dir={rtl ? "rtl" : "ltr"}>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3">
          <Link
            className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm hover:border-cyan-200 hover:text-cyan-700"
            href="/dashboard"
            title={text.backToSearch}
          >
            <span className="text-xl leading-none">{rtl ? "›" : "‹"}</span>
          </Link>

          <div className="relative mx-auto hidden w-full max-w-xl sm:block">
            <span className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${rtl ? "right-4" : "left-4"}`}>
              <Icon name="search" />
            </span>
            <input
              className={`h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 text-sm outline-none transition focus:border-cyan-300 focus:bg-white focus:ring-4 focus:ring-cyan-100 ${rtl ? "pr-12 pl-4" : "pl-12 pr-4"}`}
              placeholder={pText.searchPlaceholder}
              type="search"
            />
          </div>

          <div className="ms-auto flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  aria-expanded={languageOpen}
                  className="grid h-10 w-10 place-items-center rounded-2xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100 shadow-sm hover:border-cyan-200 hover:bg-cyan-300/20"
                  onClick={() => setLanguageOpen((isOpen) => !isOpen)}
                  type="button"
                >
                  <Icon name="translate" />
                </button>
                {languageOpen ? (
                  <div className="absolute end-0 top-12 z-50 grid w-40 gap-2 rounded-2xl border border-cyan-300/20 bg-slate-950/95 p-2 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl">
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
                className="grid h-10 w-10 place-items-center rounded-2xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100 shadow-sm hover:border-cyan-200 hover:bg-cyan-300/20"
                onClick={toggleTheme}
                title={theme === "dark" ? "Light mode" : "Dark mode"}
                type="button"
              >
                <Icon name="moon" />
              </button>
            </div>
            <div className="hidden text-end sm:block">
              <p className="text-sm font-extrabold text-slate-900">{user.name}</p>
              <p className="text-xs text-slate-500">{pText.profile}</p>
            </div>
            <div className="grid h-11 w-11 place-items-center overflow-hidden rounded-full border border-slate-200 bg-cyan-50 text-sm font-black text-cyan-700 shadow-sm">
              {initials}
            </div>
            <BrandLogo iconOnly />
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="order-2 grid gap-5 lg:order-1">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_20px_60px_rgba(15,23,42,0.07)] sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-bold text-cyan-700">{pText.pageTitle}</p>
                <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
                  {pText.welcome}, {user.name}
                </h1>
                <p className="mt-2 text-sm text-slate-500">{pText.pageSubtitle}</p>
              </div>
              <button
                className="inline-flex w-fit items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-600 hover:border-rose-200 hover:bg-rose-100"
                onClick={handleLogout}
                type="button"
              >
                <Icon name="logout" />
                {text.signOut}
              </button>
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_20px_60px_rgba(15,23,42,0.07)] sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl font-black text-slate-950">
                  {activeSection === "devices" ? pText.activeDevices : navItems.find((item) => item.key === activeSection)?.title}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {activeSection === "devices" ? pText.activeDevicesHint : navItems.find((item) => item.key === activeSection)?.subtitle}
                </p>
              </div>
              {activeSection === "devices" ? (
                <button
                  className="inline-flex w-fit items-center gap-2 rounded-2xl border border-rose-100 bg-white px-4 py-2 text-sm font-bold text-rose-500 shadow-sm hover:bg-rose-50"
                  type="button"
                >
                  <Icon name="logout" />
                  {pText.deleteAllDevices}
                </button>
              ) : null}
            </div>

            {activeSection === "account" ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <InfoTile label={text.name} value={user.name} />
                <InfoTile label={pText.mobileNumber} value={user.phone ?? user.email} />
                <InfoTile label={text.accountType} value={user.role === "admin" ? "Admin" : text.demoUser} />
                <InfoTile label={text.session} value={text.localBrowser} />
              </div>
            ) : null}

            {activeSection === "devices" ? (
              <div className="mt-6 grid gap-4">
                {devices.map((device) => (
                  <article
                    className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm transition hover:border-cyan-200 hover:shadow-md"
                    key={device.id}
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex items-center gap-3">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
                          <Icon name="device" />
                        </div>
                        <div>
                          <h3 className="text-base font-black text-slate-950">{device.name}</h3>
                          <span className="mt-1 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                            {device.status}
                          </span>
                        </div>
                      </div>

                      <div className="grid flex-1 gap-3 md:grid-cols-3 lg:max-w-2xl">
                        <InfoPill label={pText.ipAddress} value={device.ip} />
                        <InfoPill label={pText.firstLogin} value={device.firstLogin} />
                        <InfoPill label={pText.lastActivity} value={device.lastActivity} />
                      </div>

                      <button
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-100"
                        type="button"
                      >
                        {pText.deleteDevice}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}

            {activeSection === "cart" ? (
              <div className="mt-6 grid gap-4">
                {cartItems.length > 0 ? (
                  <>
                    {cartItems.map((item) => (
                      <article
                        className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm transition hover:border-cyan-200 hover:shadow-md"
                        key={item.url}
                      >
                        <div className="grid gap-4 sm:grid-cols-[86px_1fr_auto] sm:items-center">
                          <img
                            alt={item.title}
                            className="h-24 w-24 rounded-2xl border border-slate-200 object-cover sm:h-20 sm:w-20"
                            src={item.imageUrl}
                          />
                          <div className="min-w-0">
                            <h3 className="line-clamp-2 text-sm font-black text-slate-950">{item.title}</h3>
                            <p className="mt-1 text-xs font-bold text-slate-500">{item.source}</p>
                            <p className="mt-2 text-sm font-black text-cyan-700">
                              {formatCartPrice(item.currency, item.price)}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-slate-50 px-4 py-3 text-center">
                            <p className="text-xs font-bold text-slate-400">Qty</p>
                            <p className="mt-1 text-lg font-black text-slate-950">{item.quantity}</p>
                          </div>
                        </div>
                      </article>
                    ))}
                    <div className="flex flex-col gap-3 rounded-[24px] border border-cyan-100 bg-cyan-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-bold text-cyan-700">{pText.cartTotal}</p>
                        <p className="mt-1 text-2xl font-black text-slate-950">
                          {formatCartPrice("تومان", cartTotal)}
                        </p>
                      </div>
                      <Link
                        className="inline-flex justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-cyan-700"
                        href="/cart"
                      >
                        {pText.viewCartPage}
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                    <p className="text-sm font-bold text-slate-900">{pText.cart}</p>
                    <p className="mt-2 text-sm text-slate-500">{pText.cartHint}</p>
                  </div>
                )}
              </div>
            ) : null}

            {activeSection === "wallet" ? (
              <div className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
                <div className="rounded-[28px] border border-cyan-300/20 bg-cyan-300/10 p-5">
                  <p className="text-sm font-bold text-cyan-200">موجودی کیف پول</p>
                  <p className="mt-4 text-4xl font-black text-white">{formatToman(walletBalance)}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    کیف پول خودت را شارژ کن و در مرحله پرداخت از موجودی استفاده کن.
                  </p>
                </div>

                <div className="rounded-[28px] border border-slate-200 bg-white p-5">
                  <p className="text-sm font-black text-slate-950">شارژ کیف پول</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {[100000, 500000, 1000000].map((amount) => (
                      <button
                        className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-3 py-3 text-sm font-black text-cyan-100 hover:border-cyan-300/50"
                        key={amount}
                        onClick={() => setWalletAmount(String(amount))}
                        type="button"
                      >
                        {formatToman(amount)}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <input
                      className="min-h-12 flex-1 rounded-2xl border border-cyan-300/20 bg-slate-950/40 px-4 text-sm outline-none focus:border-cyan-300"
                      inputMode="numeric"
                      onChange={(event) => setWalletAmount(event.target.value)}
                      placeholder="مبلغ به تومان"
                      value={walletAmount}
                    />
                    <button
                      className="min-h-12 rounded-2xl bg-cyan-500 px-6 text-sm font-black text-white hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={!Number(walletAmount.replace(/[^\d]/g, ""))}
                      onClick={chargeWallet}
                      type="button"
                    >
                      شارژ
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {activeSection === "support" ? (
              <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_0.9fr]">
                <div className="rounded-[28px] border border-slate-200 bg-white p-5">
                  <p className="text-sm font-black text-slate-950">ثبت تیکت پشتیبانی</p>
                  <div className="mt-4 grid gap-3">
                    <input
                      className="min-h-12 rounded-2xl border border-cyan-300/20 bg-slate-950/40 px-4 text-sm outline-none focus:border-cyan-300"
                      onChange={(event) => setTicketSubject(event.target.value)}
                      placeholder="موضوع مشکل"
                      value={ticketSubject}
                    />
                    <textarea
                      className="min-h-32 resize-none rounded-2xl border border-cyan-300/20 bg-slate-950/40 px-4 py-3 text-sm outline-none focus:border-cyan-300"
                      onChange={(event) => setTicketMessage(event.target.value)}
                      placeholder="مشکل خودت را کامل توضیح بده..."
                      value={ticketMessage}
                    />
                    <button
                      className="min-h-12 rounded-2xl bg-fuchsia-500 px-6 text-sm font-black text-white hover:bg-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={!ticketSubject.trim() || !ticketMessage.trim()}
                      onClick={submitTicket}
                      type="button"
                    >
                      ارسال تیکت
                    </button>
                  </div>
                </div>

                <div className="rounded-[28px] border border-slate-200 bg-white p-5">
                  <p className="text-sm font-black text-slate-950">تیکت‌های اخیر</p>
                  <div className="mt-4 grid gap-3">
                    {supportTickets.length > 0 ? (
                      supportTickets.map((ticket) => (
                        <article className="rounded-2xl border border-cyan-300/15 bg-cyan-300/5 p-4" key={ticket.id}>
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-black text-slate-950">{ticket.subject}</p>
                            <span className="rounded-full bg-lime-300/10 px-3 py-1 text-xs font-black text-lime-200">
                              باز
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm text-slate-400">{ticket.message}</p>
                          <p className="mt-3 text-xs font-bold text-cyan-200">{ticket.id}</p>
                        </article>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-cyan-300/20 bg-cyan-300/5 p-6 text-center">
                        <p className="text-sm font-bold text-slate-400">هنوز تیکتی ثبت نشده است.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            {activeSection === "history" ? (
              <div className="mt-6 grid gap-4">
                {orderHistory.length > 0 ? (
                  orderHistory.map((order) => (
                    <article
                      className="rounded-[26px] border border-cyan-300/20 bg-slate-950/70 p-5 shadow-[0_18px_50px_rgba(8,47,73,0.18)]"
                      key={order.id}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-xs font-black uppercase tracking-wide text-cyan-200">{order.id}</p>
                          <h3 className="mt-2 text-lg font-black text-white">خرید اخیر</h3>
                          <p className="mt-1 text-sm text-slate-400">{formatOrderDate(order.createdAt)}</p>
                        </div>

                        <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-start">
                          <p className="text-xs font-bold text-emerald-200">مبلغ پرداختی</p>
                          <p className="mt-1 text-lg font-black text-white">{formatToman(order.total)}</p>
                          <p className="mt-1 text-xs text-slate-400">{order.paymentMethod}</p>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-3">
                        {order.items.map((item) => (
                          <div
                            className="grid gap-3 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-3 sm:grid-cols-[54px_1fr_auto] sm:items-center"
                            key={`${order.id}-${item.url}`}
                          >
                            <img
                              alt={item.title}
                              className="h-14 w-14 rounded-xl border border-cyan-300/10 object-cover"
                              src={item.imageUrl}
                            />
                            <div className="min-w-0">
                              <p className="line-clamp-2 text-sm font-black text-white">{item.title}</p>
                              <p className="mt-1 text-xs font-bold text-slate-400">{item.source}</p>
                            </div>
                            <div className="text-sm font-black text-cyan-100">
                              {item.quantity.toLocaleString("fa-IR")} × {formatCartPrice(item.currency, item.price)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="rounded-[24px] border border-dashed border-cyan-300/25 bg-cyan-300/5 p-8 text-center">
                    <p className="text-sm font-black text-white">هنوز خریدی ثبت نشده است.</p>
                    <p className="mt-2 text-sm text-slate-400">
                      بعد از پرداخت، نام محصول‌های خریداری‌شده اینجا نمایش داده می‌شود.
                    </p>
                  </div>
                )}
              </div>
            ) : null}

            {activeSection !== "account" &&
            activeSection !== "devices" &&
            activeSection !== "cart" &&
            activeSection !== "wallet" &&
            activeSection !== "history" &&
            activeSection !== "support" ? (
              <div className="mt-6 rounded-[24px] border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <p className="text-sm font-bold text-slate-900">
                  {navItems.find((item) => item.key === activeSection)?.title}
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  {navItems.find((item) => item.key === activeSection)?.subtitle}
                </p>
              </div>
            ) : null}
          </div>
        </section>

        <aside className="order-1 lg:order-2">
          <div className="sticky top-24 rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
            <div className="mb-3 flex items-center gap-3 rounded-3xl bg-slate-50 p-3">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-cyan-100 text-sm font-black text-cyan-700">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-slate-950">{user.name}</p>
                <p className="truncate text-xs text-slate-500">{user.phone ?? user.email}</p>
              </div>
            </div>

            <nav className="grid gap-2">
              {navItems.map((item) => (
                <button
                  className={`flex items-center gap-3 rounded-3xl px-3 py-3 text-start transition ${
                    activeSection === item.key
                      ? "bg-emerald-50 text-emerald-700 shadow-sm"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                  key={item.key}
                  onClick={() => setActiveSection(item.key)}
                  type="button"
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${
                      activeSection === item.key ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon name={item.key} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black">{item.title}</span>
                    <span className="block truncate text-xs opacity-70">{item.subtitle}</span>
                  </span>
                  <span className="text-lg text-slate-400">{rtl ? "‹" : "›"}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>
      </section>
    </main>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-2 break-all text-base font-black text-slate-950">{value}</p>
    </div>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-bold text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-black text-slate-950">{value}</p>
    </div>
  );
}
