"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { allProvinces, citiesOfProvince } from "iran-city";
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
  token?: string;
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

type SavedProduct = Omit<CartItem, "quantity">;

type OrderHistoryItem = {
  id: string;
  createdAt: string;
  paymentMethod: string;
  total: number;
  items: CartItem[];
};

type ProfileSection =
  | "account"
  | "address"
  | "devices"
  | "wallet"
  | "cards"
  | "cart"
  | "history"
  | "support"
  | "about";
type ThemeMode = "dark" | "light";

const themeStorageKey = "findora-theme";
const walletStorageKey = "findora-wallet-balance";
const supportTicketsStorageKey = "findora-support-tickets";
const orderHistoryStorageKey = "findora-order-history";
const addressStorageKeyPrefix = "findora-address";
const iranProvinces = allProvinces().sort((first, second) => first.name.localeCompare(second.name, "fa"));

type SupportTicket = {
  answer?: string;
  id: string;
  message: string;
  status: "open" | "answered";
  subject: string;
};

type DeviceItem = {
  id: string;
  name: string;
  ip: string;
  current: boolean;
  createdAt: string;
  lastActivity: string;
};

type BankCardItem = {
  id: string;
  brand: string;
  holder: string;
  last4: string;
  lastUsedAt: string;
  useCount: number;
};

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.localStorage.getItem(themeStorageKey) === "light" ? "light" : "dark";
}

const profileText = {
  en: {
    about: "About us",
    aboutHint: "Findora mission, product vision, and contact details",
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
    about: "About us",
    aboutHint: "Findora mission, product vision, and contact details",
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
  ar: {
    about: "About us",
    aboutHint: "Findora mission, product vision, and contact details",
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
    address: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    about: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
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

const fixedProfileText: typeof profileText = {
  en: profileText.en,
  fa: {
    about: "درباره ما",
    aboutHint: "معرفی Findora، هدف سایت و راه‌های ارتباطی",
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
    viewCartPage: "باز کردن سبد خرید",
    wallet: "کیف پول",
    walletBalance: "۰",
    welcome: "خوش آمدی"
  },
  ar: {
    about: "من نحن",
    aboutHint: "رسالة Findora ورؤية المنتج وطرق التواصل",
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
    viewCartPage: "فتح سلة التسوق",
    wallet: "المحفظة",
    walletBalance: "٠",
    welcome: "مرحباً بعودتك"
  }
};

const profileCopy = {
  en: {
    aboutBodyA:
      "Findora is an intelligent shopping assistant that helps users understand products, compare prices, and make cleaner buying decisions.",
    aboutBodyB:
      "Users can describe what they need like a conversation with a shopping advisor, then Findora shows relevant options and practical buying notes.",
    aboutCards: [
      ["Fast comparison", "Prices and options are shown in one organized workspace."],
      ["AI shopping assistant", "Users can ask questions and get product guidance."],
      ["Shopping profile", "Cart, wallet, tickets, and order history stay inside the user panel."]
    ],
    amountPlaceholder: "Amount in toman",
    charge: "Charge",
    chargeWallet: "Charge wallet",
    contact: "Contact",
    createTicket: "Create support ticket",
    describeIssue: "Describe your issue...",
    goToCart: "Go to cart",
    noCards: "No saved cards yet",
    noCardsHint: "After your first gateway payment, a sample card appears here.",
    noTickets: "No tickets yet.",
    open: "Open",
    phone: "Phone number",
    recentTickets: "Recent tickets",
    removeCard: "Remove card",
    sendTicket: "Send ticket",
    subject: "Issue subject",
    support: "Support",
    supportAction: "Create support ticket",
    ticketAnswered: "Answered",
    uses: "Uses",
    walletBalance: "Wallet balance",
    walletHint: "Charge your wallet and use the balance during checkout."
  },
  fa: {
    aboutBodyA:
      "Findora یک دستیار هوشمند خرید و مقایسه قیمت است که کمک می‌کند قبل از خرید، محصول را بهتر بشناسی، قیمت‌ها را راحت‌تر مقایسه کنی و با دید بازتری تصمیم بگیری.",
    aboutBodyB:
      "در Findora می‌توانی مثل صحبت با یک مشاور خرید، نیازت را توضیح بدهی؛ مثلا بگویی دنبال گوشی مناسب عکاسی، لپ‌تاپ دانشجویی یا هدفون اقتصادی هستی.",
    aboutCards: [
      ["مقایسه سریع", "قیمت‌ها و گزینه‌های مختلف در یک محیط منظم کنار هم نمایش داده می‌شوند."],
      ["دستیار هوشمند", "کاربر فقط نام محصول را نمی‌نویسد؛ می‌تواند سؤال بپرسد و راهنمایی بگیرد."],
      ["پروفایل خرید", "سبد خرید، کیف پول، تیکت‌ها و تاریخچه خرید در پنل کاربری نگهداری می‌شوند."]
    ],
    amountPlaceholder: "مبلغ به تومان",
    charge: "شارژ",
    chargeWallet: "شارژ کیف پول",
    contact: "راه‌های ارتباطی",
    createTicket: "ثبت تیکت پشتیبانی",
    describeIssue: "مشکل خودت را کامل توضیح بده...",
    goToCart: "رفتن به سبد خرید",
    noCards: "هنوز کارتی ذخیره نشده است",
    noCardsHint: "بعد از اولین پرداخت در درگاه، کارت نمونه اینجا نمایش داده می‌شود.",
    noTickets: "هنوز تیکتی ثبت نشده است.",
    open: "باز",
    phone: "شماره تماس",
    recentTickets: "تیکت‌های اخیر",
    removeCard: "حذف کارت",
    sendTicket: "ارسال تیکت",
    subject: "موضوع مشکل",
    support: "پشتیبانی",
    supportAction: "ثبت تیکت پشتیبانی",
    ticketAnswered: "پاسخ داده شد",
    uses: "دفعات استفاده",
    walletBalance: "موجودی کیف پول",
    walletHint: "کیف پول خودت را شارژ کن و در مرحله پرداخت از موجودی استفاده کن."
  },
  ar: {
    aboutBodyA:
      "Findora مساعد ذكي للتسوق ومقارنة الأسعار يساعد المستخدم على فهم المنتج ومقارنة الخيارات قبل الشراء.",
    aboutBodyB:
      "يمكنك وصف احتياجك مثل محادثة مع مستشار شراء، ثم يعرض Findora خيارات مرتبطة ونصائح مفيدة.",
    aboutCards: [
      ["مقارنة سريعة", "تظهر الأسعار والخيارات في مساحة منظمة واحدة."],
      ["مساعد ذكي", "يمكن للمستخدم طرح الأسئلة والحصول على إرشاد للشراء."],
      ["ملف الشراء", "السلة والمحفظة والتذاكر وسجل الطلبات داخل لوحة المستخدم."]
    ],
    amountPlaceholder: "المبلغ بالتومان",
    charge: "شحن",
    chargeWallet: "شحن المحفظة",
    contact: "طرق التواصل",
    createTicket: "إنشاء تذكرة دعم",
    describeIssue: "اشرح مشكلتك بالتفصيل...",
    goToCart: "الذهاب إلى السلة",
    noCards: "لا توجد بطاقات محفوظة بعد",
    noCardsHint: "بعد أول عملية دفع ستظهر بطاقة نموذجية هنا.",
    noTickets: "لا توجد تذاكر بعد.",
    open: "مفتوح",
    phone: "رقم الهاتف",
    recentTickets: "التذاكر الأخيرة",
    removeCard: "حذف البطاقة",
    sendTicket: "إرسال التذكرة",
    subject: "موضوع المشكلة",
    support: "الدعم",
    supportAction: "إنشاء تذكرة دعم",
    ticketAnswered: "تم الرد",
    uses: "مرات الاستخدام",
    walletBalance: "رصيد المحفظة",
    walletHint: "اشحن محفظتك واستخدم الرصيد أثناء الدفع."
  }
};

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

type AddressSelectOption = {
  label: string;
  value: string;
};

function AddressSelect({
  disabled = false,
  emptyText,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  value
}: {
  disabled?: boolean;
  emptyText: string;
  onChange: (value: string) => void;
  options: AddressSelectOption[];
  placeholder: string;
  searchPlaceholder: string;
  value: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedOption = options.find((option) => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fa");
    return normalizedSearch
      ? options.filter((option) => option.label.toLocaleLowerCase("fa").includes(normalizedSearch))
      : options;
  }, [options, search]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className="relative min-w-0" ref={containerRef}>
      <button
        aria-expanded={open}
        className={`neon-input flex min-h-12 w-full min-w-0 items-center justify-between gap-3 rounded-2xl px-4 text-start outline-none transition ${
          open ? "border-cyan-300 shadow-[0_0_0_4px_rgba(34,211,238,0.12)]" : ""
        } disabled:cursor-not-allowed disabled:opacity-50`}
        disabled={disabled}
        onClick={() => {
          setOpen((current) => !current);
          setSearch("");
        }}
        type="button"
      >
        <span className={`truncate text-sm font-bold ${selectedOption ? "text-slate-100" : "text-slate-500"}`}>
          {selectedOption?.label ?? placeholder}
        </span>
        <svg
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-cyan-200 transition ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-[calc(100%+8px)] z-[120] overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-950/95 p-2 shadow-[0_24px_70px_rgba(0,0,0,0.55),0_0_35px_rgba(34,211,238,0.12)] backdrop-blur-xl">
          <div className="relative">
            <svg
              aria-hidden="true"
              className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              autoFocus
              className="neon-input h-11 w-full rounded-xl pe-3 ps-10 text-sm outline-none"
              onChange={(event) => setSearch(event.target.value)}
              onClick={(event) => event.stopPropagation()}
              placeholder={searchPlaceholder}
              value={search}
            />
          </div>

          <div className="mt-2 grid max-h-64 gap-1 overflow-y-auto pe-1 [scrollbar-color:rgba(34,211,238,0.45)_rgba(15,23,42,0.4)] [scrollbar-width:thin]">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <button
                  className={`flex min-h-10 w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm font-bold transition ${
                    option.value === value
                      ? "bg-gradient-to-r from-cyan-400/25 to-fuchsia-500/20 text-cyan-100"
                      : "text-slate-300 hover:bg-cyan-300/10 hover:text-white"
                  }`}
                  key={option.value}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setSearch("");
                  }}
                  type="button"
                >
                  <span className="truncate">{option.label}</span>
                  {option.value === value ? (
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-cyan-300 text-xs font-black text-slate-950">
                      ✓
                    </span>
                  ) : null}
                </button>
              ))
            ) : (
              <p className="px-3 py-6 text-center text-sm font-bold text-slate-500">{emptyText}</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DirectionArrow({ direction, rtl }: { direction: "back" | "forward"; rtl: boolean }) {
  const shouldRotate = direction === "back" ? !rtl : rtl;

  return (
    <svg
      aria-hidden="true"
      className={`h-4 w-4 transition-transform duration-200 ${shouldRotate ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
      viewBox="0 0 24 24"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("fa");
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [savedItems, setSavedItems] = useState<SavedProduct[]>([]);
  const [bankCards, setBankCards] = useState<BankCardItem[]>([]);
  const [activeSection, setActiveSection] = useState<ProfileSection>("devices");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [walletAmount, setWalletAmount] = useState("");
  const [walletBalance, setWalletBalance] = useState(0);
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketSubject, setTicketSubject] = useState("");
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryItem[]>([]);
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [addressName, setAddressName] = useState("");
  const [addressProvinceId, setAddressProvinceId] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressDetails, setAddressDetails] = useState("");
  const [addressSaved, setAddressSaved] = useState(false);
  const text = copy[language];
  const pText = fixedProfileText[language];
  const profileDetails = profileCopy[language];
  const rtl = isRtl(language);
  const addressText = {
    en: {
      city: "City",
      cityPlaceholder: "Select a city",
      details: "Full address",
      detailsPlaceholder: "Street, alley, building number, unit and delivery notes",
      hint: "Save your delivery address for a faster checkout.",
      noResults: "No matching option found.",
      name: "Recipient name",
      namePlaceholder: "Full name",
      province: "Province",
      provincePlaceholder: "Select a province",
      save: "Save address",
      saved: "Your address was saved.",
      searchCity: "Search cities...",
      searchProvince: "Search provinces...",
      subtitle: "Province, city and precise delivery address",
      title: "My address"
    },
    fa: {
      city: "شهر",
      cityPlaceholder: "شهر را انتخاب کنید",
      details: "آدرس دقیق",
      detailsPlaceholder: "خیابان، کوچه، پلاک، واحد و توضیحات لازم برای تحویل",
      hint: "آدرس تحویل را ثبت کن تا ادامه فرایند خرید سریع‌تر انجام شود.",
      noResults: "موردی با این نام پیدا نشد.",
      name: "نام و نام خانوادگی گیرنده",
      namePlaceholder: "نام کامل گیرنده",
      province: "استان",
      provincePlaceholder: "استان را انتخاب کنید",
      save: "ثبت آدرس",
      saved: "آدرس با موفقیت ذخیره شد.",
      searchCity: "جست‌وجوی شهر...",
      searchProvince: "جست‌وجوی استان...",
      subtitle: "استان، شهر و نشانی دقیق محل تحویل",
      title: "آدرس من"
    },
    ar: {
      city: "المدينة",
      cityPlaceholder: "اختر المدينة",
      details: "العنوان الكامل",
      detailsPlaceholder: "الشارع والزقاق ورقم المبنى والوحدة وملاحظات التسليم",
      hint: "احفظ عنوان التسليم لتسريع إتمام عملية الشراء.",
      noResults: "لم يتم العثور على نتيجة مطابقة.",
      name: "اسم المستلم",
      namePlaceholder: "الاسم الكامل",
      province: "المحافظة",
      provincePlaceholder: "اختر المحافظة",
      save: "حفظ العنوان",
      saved: "تم حفظ العنوان بنجاح.",
      searchCity: "ابحث عن المدينة...",
      searchProvince: "ابحث عن المحافظة...",
      subtitle: "المحافظة والمدينة وعنوان التسليم الدقيق",
      title: "عنواني"
    }
  }[language];
  const addressCities = useMemo(
    () =>
      addressProvinceId
        ? citiesOfProvince(Number(addressProvinceId)).sort((first, second) => first.name.localeCompare(second.name, "fa"))
        : [],
    [addressProvinceId]
  );
  const historyText = {
    en: {
      empty: "No purchases have been recorded yet.",
      itemCount: "items",
      order: "Order",
      paidWith: "Payment method",
      recent: "Recent purchases",
      total: "Order total"
    },
    fa: {
      empty: "هنوز خریدی ثبت نشده است.",
      itemCount: "کالا",
      order: "سفارش",
      paidWith: "روش پرداخت",
      recent: "خریدهای اخیر",
      total: "مبلغ کل سفارش"
    },
    ar: {
      empty: "لم يتم تسجيل أي عملية شراء بعد.",
      itemCount: "منتج",
      order: "الطلب",
      paidWith: "طريقة الدفع",
      recent: "المشتريات الأخيرة",
      total: "إجمالي الطلب"
    }
  }[language];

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
      ["account", "address", "devices", "wallet", "cards", "cart", "history", "support", "about"].includes(
        requestedSection
      )
    ) {
      setActiveSection(requestedSection);
    }

    let parsedUser: UserProfile;

    try {
      parsedUser = JSON.parse(storedUser) as UserProfile;
      setUser(parsedUser);
    } catch {
      window.localStorage.removeItem(userStorageKey);
      router.replace("/");
      return;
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

    if (parsedUser.phone) {
      const authHeaders: HeadersInit = parsedUser.token ? { Authorization: `Bearer ${parsedUser.token}` } : {};
      void fetch(`/api/backend/cart/${encodeURIComponent(parsedUser.phone)}`, { headers: authHeaders })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { items?: CartItem[] } | null) => {
          if (data?.items) {
            setCartItems(data.items);
            window.localStorage.setItem(cartStorageKey, JSON.stringify(data.items));
          }
        })
        .catch(() => undefined);

      void fetch(`/api/backend/cards/${encodeURIComponent(parsedUser.phone)}`, { headers: authHeaders })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { cards?: BankCardItem[] } | null) => {
          if (data?.cards) {
            setBankCards(data.cards);
          }
        })
        .catch(() => undefined);

      void fetch(`/api/backend/wallet/${encodeURIComponent(parsedUser.phone)}`, { headers: authHeaders })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { balance?: number } | null) => {
          if (typeof data?.balance === "number") {
            setWalletBalance(data.balance);
            window.localStorage.setItem(walletStorageKey, String(data.balance));
          }
        })
        .catch(() => undefined);

      void fetch(`/api/backend/tickets?phone=${encodeURIComponent(parsedUser.phone)}`, { headers: authHeaders })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { tickets?: SupportTicket[] } | null) => {
          if (data?.tickets) {
            setSupportTickets(data.tickets);
            window.localStorage.setItem(supportTicketsStorageKey, JSON.stringify(data.tickets));
          }
        })
        .catch(() => undefined);

      void fetch(`/api/backend/orders?phone=${encodeURIComponent(parsedUser.phone)}`, { headers: authHeaders })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { orders?: OrderHistoryItem[] } | null) => {
          if (data?.orders) {
            setOrderHistory(data.orders);
            window.localStorage.setItem(orderHistoryStorageKey, JSON.stringify(data.orders));
          }
        })
        .catch(() => undefined);

      void fetch(`/api/backend/devices/${encodeURIComponent(parsedUser.phone)}`, { headers: authHeaders })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { devices?: DeviceItem[] } | null) => {
          if (data?.devices) {
            setDevices(data.devices);
          }
        })
        .catch(() => undefined);
    }
  }, [router]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

  useEffect(() => {
    if (!user?.phone) {
      return;
    }

    const storedAddress = window.localStorage.getItem(`${addressStorageKeyPrefix}-${user.phone}`);
    if (!storedAddress) {
      return;
    }

    try {
      const parsedAddress = JSON.parse(storedAddress) as {
        city?: string;
        details?: string;
        name?: string;
        provinceId?: string;
      };
      setAddressName(parsedAddress.name ?? "");
      setAddressProvinceId(parsedAddress.provinceId ?? "");
      setAddressCity(parsedAddress.city ?? "");
      setAddressDetails(parsedAddress.details ?? "");
    } catch {
      window.localStorage.removeItem(`${addressStorageKeyPrefix}-${user.phone}`);
    }
  }, [user?.phone]);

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

  const navItems: Array<{ key: ProfileSection; title: string; subtitle: string; count?: string | number }> = [
    { key: "account", title: pText.account, subtitle: pText.accountHint },
    { key: "address", title: addressText.title, subtitle: addressText.subtitle },
    { key: "devices", title: pText.activeDevices, subtitle: `${devices.length} ${pText.devices}`, count: devices.length },
    { key: "wallet", title: pText.wallet, subtitle: formatToman(walletBalance) },
    { key: "cards", title: pText.bankCards, subtitle: bankCards.length.toLocaleString("fa-IR") },
    { key: "cart", title: pText.cart, subtitle: `${cartCount}` },
    { key: "history", title: pText.orderHistory, subtitle: orderHistory.length.toLocaleString("fa-IR") },
    { key: "support", title: pText.supportTickets, subtitle: supportTickets.length.toLocaleString("fa-IR") },
    { key: "about", title: pText.about, subtitle: pText.aboutHint }
  ];

  const adminPanelLabel = language === "fa" ? "پنل ادمین" : language === "ar" ? "لوحة الإدارة" : "Admin panel";
  const adminPanelHint =
    language === "fa"
      ? "فروشگاه‌ها، کاربران، تیکت‌ها و داده‌های سیستم"
      : language === "ar"
        ? "المتاجر والمستخدمون والتذاكر وبيانات النظام"
        : "Store sources, users, tickets, and system data";

  function saveAddress() {
    if (!user?.phone || !addressName.trim() || !addressProvinceId || !addressCity || !addressDetails.trim()) {
      return;
    }

    window.localStorage.setItem(
      `${addressStorageKeyPrefix}-${user.phone}`,
      JSON.stringify({
        city: addressCity,
        details: addressDetails.trim(),
        name: addressName.trim(),
        provinceId: addressProvinceId
      })
    );
    setAddressSaved(true);
    window.setTimeout(() => setAddressSaved(false), 2500);
  }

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

  async function refreshDevices(currentUser = user) {
    if (!currentUser?.phone || !currentUser.token) {
      return;
    }

    const response = await fetch(`/api/backend/devices/${encodeURIComponent(currentUser.phone)}`, {
      headers: { Authorization: `Bearer ${currentUser.token}` }
    });

    if (response.ok) {
      const data = (await response.json()) as { devices?: DeviceItem[] };
      setDevices(data.devices ?? []);
    }
  }

  async function deleteDevice(deviceId: string) {
    if (!user?.phone || !user.token) {
      return;
    }

    const response = await fetch(`/api/backend/devices/${encodeURIComponent(user.phone)}/${encodeURIComponent(deviceId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${user.token}` }
    });

    if (response.ok) {
      const data = (await response.json()) as { devices?: DeviceItem[] };
      setDevices(data.devices ?? []);
    }
  }

  async function deleteOtherDevices() {
    if (!user?.phone || !user.token) {
      return;
    }

    const response = await fetch(`/api/backend/devices/${encodeURIComponent(user.phone)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${user.token}` }
    });

    if (response.ok) {
      const data = (await response.json()) as { devices?: DeviceItem[] };
      setDevices(data.devices ?? []);
    }
  }

  async function saveWishlist(nextItems: SavedProduct[]) {
    setSavedItems(nextItems);

    if (!user?.phone) {
      return;
    }

    await fetch(`/api/backend/wishlist/${encodeURIComponent(user.phone)}`, {
      method: "PUT",
      headers: {
        ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ items: nextItems })
    }).catch(() => undefined);
  }

  function removeSavedProduct(productUrl: string) {
    void saveWishlist(savedItems.filter((item) => item.url !== productUrl));
  }

  function addSavedProductToCart(product: SavedProduct) {
    setCartItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.url === product.url);
      const nextItems = existingItem
        ? currentItems.map((item) => (item.url === product.url ? { ...item, quantity: item.quantity + 1 } : item))
        : [...currentItems, { ...product, quantity: 1 }];

      window.localStorage.setItem(cartStorageKey, JSON.stringify(nextItems));

      if (user?.phone) {
        fetch(`/api/backend/cart/${encodeURIComponent(user.phone)}`, {
          method: "PUT",
          headers: {
            ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ items: nextItems })
        }).catch(() => undefined);
      }

      return nextItems;
    });
  }

  async function deleteBankCard(cardId: string) {
    if (!user?.phone || !user.token) {
      return;
    }

    const response = await fetch(`/api/backend/cards/${encodeURIComponent(user.phone)}/${encodeURIComponent(cardId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${user.token}` }
    });

    if (response.ok) {
      const data = (await response.json()) as { cards?: BankCardItem[] };
      setBankCards(data.cards ?? []);
    }
  }

  async function chargeWallet() {
    const amount = Number(walletAmount.replace(/[^\d]/g, ""));

    if (!amount || amount < 1000) {
      return;
    }

    let nextBalance = walletBalance + amount;

    if (user?.phone) {
      try {
        const response = await fetch(`/api/backend/wallet/${encodeURIComponent(user.phone)}/charge`, {
          method: "POST",
          headers: {
            ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ amount })
        });

        if (response.ok) {
          const data = (await response.json()) as { balance?: number };
          nextBalance = typeof data.balance === "number" ? data.balance : nextBalance;
        }
      } catch {
        // Keep local fallback.
      }
    }

    setWalletBalance(nextBalance);
    setWalletAmount("");
    window.localStorage.setItem(walletStorageKey, String(nextBalance));
  }

  async function submitTicket() {
    if (!ticketSubject.trim() || !ticketMessage.trim()) {
      return;
    }

    if (user?.phone) {
      try {
        const response = await fetch("/api/backend/tickets", {
          method: "POST",
          headers: {
            ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: ticketMessage.trim(),
            phone: user.phone,
            subject: ticketSubject.trim()
          })
        });

        if (response.ok) {
          const data = (await response.json()) as { ticket?: SupportTicket };

          if (data.ticket) {
            const nextTickets = [data.ticket, ...supportTickets];
            setSupportTickets(nextTickets);
            setTicketMessage("");
            setTicketSubject("");
            window.localStorage.setItem(supportTicketsStorageKey, JSON.stringify(nextTickets));
            return;
          }
        }
      } catch {
        // Keep local fallback.
      }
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
      <main
        className="grid min-h-screen place-items-center bg-slate-50 px-6 text-slate-900"
        dir={rtl ? "rtl" : "ltr"}
      >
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
            className="group grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-cyan-300/15 to-fuchsia-400/10 text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.1)] hover:border-cyan-200/60 hover:bg-cyan-300/20 hover:shadow-[0_0_30px_rgba(34,211,238,0.18)]"
            href="/dashboard"
            title={text.backToSearch}
          >
            <span className="transition-transform duration-200 group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5">
              <DirectionArrow direction="back" rtl={rtl} />
            </span>
          </Link>

          <div className="relative mx-auto hidden w-full max-w-xl sm:block">
            <span className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${rtl ? "right-4" : "left-4"}`}>
              <Icon name="search" />
            </span>
            <input
              className={`h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 text-sm outline-none transition focus:border-cyan-300 focus:bg-white focus:ring-4 focus:ring-cyan-100 ${rtl ? "pr-11 pl-4" : "pl-11 pr-4"}`}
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
            <div className={`hidden sm:block ${rtl ? "text-start" : "text-end"}`}>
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
                  onClick={deleteOtherDevices}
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

            {activeSection === "address" ? (
              <div className="mt-6 grid gap-5">
                <div className="rounded-[24px] border border-cyan-300/15 bg-cyan-300/5 p-4">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-cyan-300/10 text-cyan-200">
                      <Icon name="address" />
                    </div>
                    <p className="text-sm leading-7 text-slate-300">{addressText.hint}</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm font-bold text-slate-300 sm:col-span-2">
                    {addressText.name}
                    <input
                      autoComplete="name"
                      className="neon-input min-h-12 rounded-2xl px-4 outline-none"
                      onChange={(event) => {
                        setAddressName(event.target.value);
                        setAddressSaved(false);
                      }}
                      placeholder={addressText.namePlaceholder}
                      value={addressName}
                    />
                  </label>

                  <label className="grid gap-2 text-sm font-bold text-slate-300">
                    {addressText.province}
                    <AddressSelect
                      emptyText={addressText.noResults}
                      onChange={(nextProvinceId) => {
                        setAddressProvinceId(nextProvinceId);
                        setAddressCity("");
                        setAddressSaved(false);
                      }}
                      options={iranProvinces.map((province) => ({
                        label: province.name,
                        value: String(province.id)
                      }))}
                      placeholder={addressText.provincePlaceholder}
                      searchPlaceholder={addressText.searchProvince}
                      value={addressProvinceId}
                    />
                  </label>

                  <label className="grid gap-2 text-sm font-bold text-slate-300">
                    {addressText.city}
                    <AddressSelect
                      disabled={!addressProvinceId}
                      emptyText={addressText.noResults}
                      onChange={(nextCity) => {
                        setAddressCity(nextCity);
                        setAddressSaved(false);
                      }}
                      options={addressCities.map((city) => ({
                        label: city.name,
                        value: city.name
                      }))}
                      placeholder={addressText.cityPlaceholder}
                      searchPlaceholder={addressText.searchCity}
                      value={addressCity}
                    />
                  </label>

                  <label className="grid gap-2 text-sm font-bold text-slate-300 sm:col-span-2">
                    {addressText.details}
                    <textarea
                      autoComplete="street-address"
                      className="neon-input min-h-32 resize-none rounded-2xl px-4 py-3 leading-7 outline-none"
                      onChange={(event) => {
                        setAddressDetails(event.target.value);
                        setAddressSaved(false);
                      }}
                      placeholder={addressText.detailsPlaceholder}
                      value={addressDetails}
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <button
                    className="neon-button min-h-12 rounded-2xl px-7 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!addressName.trim() || !addressProvinceId || !addressCity || !addressDetails.trim()}
                    onClick={saveAddress}
                    type="button"
                  >
                    {addressText.save}
                  </button>
                  {addressSaved ? (
                    <p className="rounded-2xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-sm font-bold text-lime-200">
                      {addressText.saved}
                    </p>
                  ) : null}
                </div>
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
                            {device.current ? pText.currentDevice : pText.safe}
                          </span>
                        </div>
                      </div>

                      <div className="grid flex-1 gap-3 md:grid-cols-3 lg:max-w-2xl">
                        <InfoPill label={pText.ipAddress} value={device.ip} />
                        <InfoPill label={pText.firstLogin} value={formatOrderDate(device.createdAt)} />
                        <InfoPill label={pText.lastActivity} value={formatOrderDate(device.lastActivity)} />
                      </div>

                      <button
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-100"
                        disabled={device.current}
                        onClick={() => deleteDevice(device.id)}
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

            {activeSection === "cards" ? (
              <div className="mt-6 grid gap-4">
                {bankCards.length > 0 ? (
                  bankCards.map((card) => (
                    <article
                      className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm transition hover:border-fuchsia-200 hover:shadow-md"
                      key={card.id}
                    >
                      <div className="grid gap-4 sm:grid-cols-[64px_1fr_auto] sm:items-center">
                        <div className="grid h-16 w-16 place-items-center rounded-2xl border border-fuchsia-200 bg-fuchsia-50 text-fuchsia-600">
                          <Icon name="cards" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-black text-slate-950">{card.brand}</h3>
                          <p className="mt-1 text-sm font-bold text-slate-500">{card.holder}</p>
                          <div className="mt-3 grid gap-2 text-xs font-bold text-slate-500 sm:grid-cols-3">
                            <span>**** {card.last4}</span>
                            <span>
                              {profileDetails.uses}:{" "}
                              {card.useCount.toLocaleString("fa-IR")}
                            </span>
                            <span>{formatOrderDate(card.lastUsedAt)}</span>
                          </div>
                        </div>
                        <button
                          className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-2 text-xs font-black text-rose-500 hover:bg-rose-100"
                          onClick={() => deleteBankCard(card.id)}
                          type="button"
                        >
                          {profileDetails.removeCard}
                        </button>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                    <p className="text-sm font-black text-slate-900">
                      {profileDetails.noCards}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">
                      {profileDetails.noCardsHint}
                    </p>
                    <Link
                      className="mt-5 inline-flex rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white hover:bg-cyan-700"
                      href="/cart"
                    >
                      {profileDetails.goToCart}
                    </Link>
                  </div>
                )}
              </div>
            ) : null}

            {activeSection === "wallet" ? (
              <div className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
                <div className="rounded-[28px] border border-cyan-300/20 bg-cyan-300/10 p-5">
                  <p className="text-sm font-bold text-cyan-200">
                    {profileDetails.walletBalance}
                  </p>
                  <p className="mt-4 text-4xl font-black text-white">{formatToman(walletBalance)}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    {profileDetails.walletHint}
                  </p>
                </div>

                <div className="rounded-[28px] border border-slate-200 bg-white p-5">
                  <p className="text-sm font-black text-slate-950">
                    {profileDetails.chargeWallet}
                  </p>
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
                      placeholder={profileDetails.amountPlaceholder}
                      value={walletAmount}
                    />
                    <button
                      className="min-h-12 rounded-2xl bg-cyan-500 px-6 text-sm font-black text-white hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={!Number(walletAmount.replace(/[^d]/g, ""))}
                      onClick={chargeWallet}
                      type="button"
                    >
                      {profileDetails.charge}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {activeSection === "history" ? (
              <div className="mt-6 grid gap-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-sm font-black text-cyan-200">{historyText.recent}</p>
                    <p className="mt-1 text-sm text-slate-400">
                      {orderHistory.length.toLocaleString(language === "fa" ? "fa-IR" : language)} {historyText.order}
                    </p>
                  </div>
                </div>

                {orderHistory.length > 0 ? (
                  orderHistory.map((order) => {
                    const itemCount = order.items.reduce((total, item) => total + item.quantity, 0);

                    return (
                      <article
                        className="overflow-hidden rounded-[28px] border border-cyan-300/20 bg-slate-950/35 shadow-[0_18px_55px_rgba(8,47,73,0.14)]"
                        key={order.id}
                      >
                        <div className="flex flex-col gap-4 border-b border-cyan-300/15 bg-cyan-300/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-cyan-300/10 px-3 py-1 text-xs font-black text-cyan-100">
                                {historyText.order} {order.id}
                              </span>
                              <span className="text-xs font-bold text-slate-400">{formatOrderDate(order.createdAt)}</span>
                            </div>
                            <p className="mt-2 text-xs font-bold text-slate-400">
                              {historyText.paidWith}: <span className="text-slate-200">{order.paymentMethod}</span>
                            </p>
                          </div>
                          <div className={rtl ? "text-right" : "text-left"}>
                            <p className="text-xs font-bold text-slate-400">{historyText.total}</p>
                            <p className="mt-1 text-xl font-black text-lime-200">{formatToman(order.total)}</p>
                          </div>
                        </div>

                        <div className="grid gap-3 p-4 sm:p-5">
                          {order.items.map((item) => (
                            <div
                              className="grid min-w-0 gap-4 rounded-[22px] border border-cyan-300/10 bg-slate-950/30 p-3 sm:grid-cols-[76px_minmax(0,1fr)_auto] sm:items-center"
                              key={`${order.id}-${item.url}`}
                            >
                              <div className="h-20 w-20 overflow-hidden rounded-2xl border border-cyan-300/15 bg-slate-900">
                                {item.imageUrl ? (
                                  <img
                                    alt={item.title}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                    src={item.imageUrl}
                                  />
                                ) : (
                                  <div className="grid h-full w-full place-items-center text-cyan-200">
                                    <Icon name="cart" />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0">
                                <a
                                  className="line-clamp-2 text-sm font-black leading-6 text-white hover:text-cyan-200"
                                  href={item.url}
                                  rel="noreferrer"
                                  target="_blank"
                                >
                                  {item.title}
                                </a>
                                <p className="mt-1 text-xs font-bold text-slate-400">{item.source}</p>
                                <p className="mt-2 text-sm font-black text-cyan-200">
                                  {formatCartPrice(item.currency, item.price)}
                                </p>
                              </div>

                              <div className="flex items-center justify-between gap-4 rounded-2xl bg-cyan-300/5 px-4 py-3 sm:block sm:text-center">
                                <p className="text-xs font-bold text-slate-400">
                                  {item.quantity.toLocaleString(language === "fa" ? "fa-IR" : language)} {historyText.itemCount}
                                </p>
                                <p className="mt-1 text-sm font-black text-white">
                                  {formatCartPrice(item.currency, item.price * item.quantity)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-cyan-300/10 px-5 py-3 text-xs font-bold text-slate-400">
                          {itemCount.toLocaleString(language === "fa" ? "fa-IR" : language)} {historyText.itemCount}
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <div className="rounded-[28px] border border-dashed border-cyan-300/20 bg-cyan-300/5 p-10 text-center">
                    <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cyan-300/10 text-cyan-200">
                      <Icon name="history" />
                    </div>
                    <p className="mt-4 text-sm font-bold text-slate-300">{historyText.empty}</p>
                  </div>
                )}
              </div>
            ) : null}

            {activeSection === "support" ? (
              <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_0.9fr]">
                <div className="rounded-[28px] border border-slate-200 bg-white p-5">
                  <p className="text-sm font-black text-slate-950">
                    {profileDetails.createTicket}
                  </p>
                  <div className="mt-4 grid gap-3">
                    <input
                      className="min-h-12 rounded-2xl border border-cyan-300/20 bg-slate-950/40 px-4 text-sm outline-none focus:border-cyan-300"
                      onChange={(event) => setTicketSubject(event.target.value)}
                      placeholder={profileDetails.subject}
                      value={ticketSubject}
                    />
                    <textarea
                      className="min-h-32 resize-none rounded-2xl border border-cyan-300/20 bg-slate-950/40 px-4 py-3 text-sm outline-none focus:border-cyan-300"
                      onChange={(event) => setTicketMessage(event.target.value)}
                      placeholder={profileDetails.describeIssue}
                      value={ticketMessage}
                    />
                    <button
                      className="min-h-12 rounded-2xl bg-fuchsia-500 px-6 text-sm font-black text-white hover:bg-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={!ticketSubject.trim() || !ticketMessage.trim()}
                      onClick={submitTicket}
                      type="button"
                    >
                      {profileDetails.sendTicket}
                    </button>
                  </div>
                </div>

                <div className="rounded-[28px] border border-slate-200 bg-white p-5">
                  <p className="text-sm font-black text-slate-950">
                    {profileDetails.recentTickets}
                  </p>
                  <div className="mt-4 grid gap-3">
                    {supportTickets.length > 0 ? (
                      supportTickets.map((ticket) => (
                        <article className="rounded-2xl border border-cyan-300/15 bg-cyan-300/5 p-4" key={ticket.id}>
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-black text-slate-950">{ticket.subject}</p>
                            <span className="rounded-full bg-lime-300/10 px-3 py-1 text-xs font-black text-lime-200">
                              {ticket.status === "answered"
                                ? profileDetails.ticketAnswered
                                : profileDetails.open}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm text-slate-400">{ticket.message}</p>
                          {ticket.answer ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{ticket.answer}</p> : null}
                          <p className="mt-3 text-xs font-bold text-cyan-200">{ticket.id}</p>
                        </article>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-cyan-300/20 bg-cyan-300/5 p-6 text-center">
                        <p className="text-sm font-bold text-slate-400">
                          {profileDetails.noTickets}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            {activeSection === "about" ? (
              <div className="mt-6 grid gap-5">
                <section className="profile-about-card rounded-[28px] border border-cyan-300/20 p-6 shadow-[0_18px_50px_rgba(8,47,73,0.18)]">
                  <p className="profile-about-kicker text-sm font-black">Findora</p>
                  <h3 className="profile-about-title mt-3 text-3xl font-black">{pText.about}</h3>
                  <p className="profile-about-body mt-4 text-sm leading-8">{profileDetails.aboutBodyA}</p>
                  <p className="profile-about-body mt-3 text-sm leading-8">{profileDetails.aboutBodyB}</p>
                </section>

                <div className="grid gap-4 md:grid-cols-3">
                  {profileDetails.aboutCards.map(([title, body]) => (
                    <article className="profile-about-mini rounded-[24px] border border-cyan-300/15 p-5" key={title}>
                      <h4 className="profile-about-title text-base font-black">{title}</h4>
                      <p className="profile-about-body mt-3 text-sm leading-7">{body}</p>
                    </article>
                  ))}
                </div>

                <section className="profile-about-mini rounded-[28px] border border-emerald-300/20 p-6">
                  <h4 className="profile-about-title text-lg font-black">{profileDetails.contact}</h4>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="profile-contact-card rounded-2xl border border-cyan-300/15 p-4">
                      <p className="profile-about-body text-xs font-bold">{profileDetails.phone}</p>
                      <a className="profile-about-title mt-2 block text-xl font-black" href="tel:+982100000000">
                        021-00000000
                      </a>
                    </div>
                    <div className="profile-contact-card rounded-2xl border border-cyan-300/15 p-4">
                      <p className="profile-about-body text-xs font-bold">{profileDetails.support}</p>
                      <button
                        className="profile-about-title mt-2 text-start text-xl font-black"
                        onClick={() => setActiveSection("support")}
                        type="button"
                      >
                        {profileDetails.supportAction}
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            ) : null}

            {activeSection !== "account" &&
            activeSection !== "address" &&
            activeSection !== "devices" &&
            activeSection !== "cards" &&
            activeSection !== "cart" &&
            activeSection !== "wallet" &&
            activeSection !== "history" &&
            activeSection !== "about" &&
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

        <aside className="min-w-0 order-1 lg:order-2">
          <div className="sticky top-24 min-w-0 overflow-hidden rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_20px_60px_rgba(15,23,42,0.07)]">
            <div className={`mb-3 flex items-center gap-3 rounded-3xl bg-slate-50 p-3 ${rtl ? "flex-row" : "flex-row"}`}>
              <div className="grid h-12 w-12 place-items-center rounded-full bg-cyan-100 text-sm font-black text-cyan-700">
                {initials}
              </div>
              <div className={`min-w-0 ${rtl ? "text-right" : "text-left"}`}>
                <p className="truncate text-sm font-black text-slate-950">{user.name}</p>
                <p className="truncate text-xs text-slate-500">{user.phone ?? user.email}</p>
              </div>
            </div>

            <nav className="grid min-w-0 gap-2">
              {navItems.map((item) => (
                <button
                  className={`profile-nav-item group flex min-w-0 w-full max-w-full items-center gap-3 overflow-hidden rounded-3xl px-3 py-3 transition ${
                    rtl ? "text-right" : "text-left"
                  } ${
                    activeSection === item.key
                      ? "profile-nav-item-active bg-emerald-50 text-emerald-700 shadow-sm"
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
                  <span className={`min-w-0 flex-1 ${rtl ? "text-right" : "text-left"}`}>
                    <span className="block truncate text-sm font-black">{item.title}</span>
                    <span className="block truncate text-xs opacity-70">{item.subtitle}</span>
                  </span>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-cyan-300/10 bg-cyan-300/5 text-cyan-200/70 transition group-hover:border-cyan-300/25 group-hover:bg-cyan-300/10 group-hover:text-cyan-100">
                    <DirectionArrow direction="forward" rtl={rtl} />
                  </span>
                </button>
              ))}
              {user.role === "admin" ? (
                <Link
                  className={`profile-nav-item group flex min-w-0 w-full max-w-full items-center gap-3 overflow-hidden rounded-3xl border border-fuchsia-300/25 bg-fuchsia-300/10 px-3 py-3 text-fuchsia-950 transition hover:-translate-y-0.5 hover:border-fuchsia-300/50 hover:bg-fuchsia-300/15 ${
                    rtl ? "text-right" : "text-left"
                  }`}
                  href="/admin"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-fuchsia-500 text-white">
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
                      <path d="M12 3l8 4v5c0 5-3.4 8.6-8 9-4.6-.4-8-4-8-9V7l8-4Z" />
                      <path d="M9 12l2 2 4-4" />
                    </svg>
                  </span>
                  <span className={`min-w-0 flex-1 ${rtl ? "text-right" : "text-left"}`}>
                    <span className="block truncate text-sm font-black">{adminPanelLabel}</span>
                    <span className="block truncate text-xs opacity-70">{adminPanelHint}</span>
                  </span>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-fuchsia-300/15 bg-fuchsia-300/5 text-fuchsia-200/70 transition group-hover:border-fuchsia-300/30 group-hover:bg-fuchsia-300/10 group-hover:text-fuchsia-100">
                    <DirectionArrow direction="forward" rtl={rtl} />
                  </span>
                </Link>
              ) : null}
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
