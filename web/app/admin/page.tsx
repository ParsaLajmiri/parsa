"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  applyDocumentLanguage,
  getStoredLanguage,
  languageStorageKey,
  languages,
  type Language,
  userStorageKey
} from "../i18n";
import { BrandLogo } from "../components/BrandLogo";

type UserProfile = {
  name: string;
  email: string;
  role?: "admin" | "user";
};

type AdminSection = {
  title: string;
  description: string;
  metric: string;
  status: string;
  tone: "cyan" | "lime" | "fuchsia" | "amber" | "rose";
};

type AdminCopy = {
  panel: string;
  subtitle: string;
  dashboard: string;
  signOut: string;
  loading: string;
  administrator: string;
  role: string;
  superAdmin: string;
  quickActions: string;
  addSource: string;
  runCheck: string;
  reviewFailed: string;
  controlCenter: string;
  overview: string;
  overviewBody: string;
  recentActivity: string;
  systemStatus: string;
  apiService: string;
  scraperQueue: string;
  alerts: string;
  online: string;
  normal: string;
  pendingAlerts: string;
  sections: AdminSection[];
  activity: string[];
};

const adminCopy: Record<Language, AdminCopy> = {
  en: {
    panel: "Admin Panel",
    subtitle: "Operations and system control",
    dashboard: "Dashboard",
    signOut: "Sign out",
    loading: "Loading admin panel...",
    administrator: "Administrator",
    role: "Role",
    superAdmin: "Super Admin",
    quickActions: "Quick actions",
    addSource: "Add search source",
    runCheck: "Run scraper check",
    reviewFailed: "Review failed jobs",
    controlCenter: "Control center",
    overview: "Admin overview",
    overviewBody: "Manage users, product sources, scraping jobs, system health, and platform settings from one operational panel.",
    recentActivity: "Recent activity",
    systemStatus: "System status",
    apiService: "API service",
    scraperQueue: "Scraper queue",
    alerts: "Alerts",
    online: "Online",
    normal: "Normal",
    pendingAlerts: "2 pending",
    sections: [
      { title: "Users", description: "Manage user accounts, roles, and access status.", metric: "128", status: "Active users", tone: "cyan" },
      { title: "Products", description: "Review indexed products and normalize product names.", metric: "2.4k", status: "Tracked items", tone: "lime" },
      { title: "Search Sources", description: "Configure stores, marketplaces, and source priorities.", metric: "12", status: "Enabled sources", tone: "fuchsia" },
      { title: "Scraping Jobs", description: "Monitor queue status, retries, and failed fetches.", metric: "36", status: "Jobs today", tone: "amber" },
      { title: "System Health", description: "Check API availability, scraper uptime, and response times.", metric: "99.9%", status: "Uptime", tone: "lime" },
      { title: "Settings", description: "Control currency, language defaults, limits, and alerts.", metric: "8", status: "Config groups", tone: "cyan" }
    ],
    activity: ["Scraper health check completed", "Sample price source updated", "New admin setting prepared", "Product normalization queue cleared"]
  },
  fa: {
    panel: "پنل ادمین",
    subtitle: "مدیریت عملیات و کنترل سیستم",
    dashboard: "داشبورد",
    signOut: "خروج",
    loading: "در حال بارگذاری پنل ادمین...",
    administrator: "مدیر سیستم",
    role: "نقش",
    superAdmin: "مدیر اصلی",
    quickActions: "دسترسی سریع",
    addSource: "افزودن منبع جستجو",
    runCheck: "بررسی scraper",
    reviewFailed: "بررسی jobهای ناموفق",
    controlCenter: "مرکز کنترل",
    overview: "نمای کلی ادمین",
    overviewBody: "مدیریت کاربران، منابع محصول، jobهای scraping، سلامت سیستم و تنظیمات پلتفرم از یک پنل عملیاتی.",
    recentActivity: "فعالیت‌های اخیر",
    systemStatus: "وضعیت سیستم",
    apiService: "سرویس API",
    scraperQueue: "صف scraper",
    alerts: "هشدارها",
    online: "آنلاین",
    normal: "عادی",
    pendingAlerts: "۲ مورد در انتظار",
    sections: [
      { title: "کاربران", description: "مدیریت حساب‌ها، نقش‌ها و وضعیت دسترسی کاربران.", metric: "128", status: "کاربر فعال", tone: "cyan" },
      { title: "محصولات", description: "بررسی محصولات ثبت‌شده و یکسان‌سازی نام محصول‌ها.", metric: "2.4k", status: "آیتم رصدشده", tone: "lime" },
      { title: "منابع جستجو", description: "تنظیم فروشگاه‌ها، مارکت‌پلیس‌ها و اولویت منابع.", metric: "12", status: "منبع فعال", tone: "fuchsia" },
      { title: "Jobهای Scraping", description: "مانیتور صف، تلاش مجدد و fetchهای ناموفق.", metric: "36", status: "job امروز", tone: "amber" },
      { title: "سلامت سیستم", description: "بررسی API، زمان کار scraper و سرعت پاسخ‌دهی.", metric: "99.9%", status: "آپ‌تایم", tone: "lime" },
      { title: "تنظیمات", description: "کنترل ارز، زبان پیش‌فرض، محدودیت‌ها و هشدارها.", metric: "8", status: "گروه تنظیمات", tone: "cyan" }
    ],
    activity: ["بررسی سلامت scraper انجام شد", "منبع قیمت نمونه به‌روزرسانی شد", "تنظیم جدید ادمین آماده شد", "صف یکسان‌سازی محصول پاک شد"]
  },
  ar: {
    panel: "لوحة الإدارة",
    subtitle: "إدارة العمليات والتحكم بالنظام",
    dashboard: "لوحة البحث",
    signOut: "تسجيل الخروج",
    loading: "جارٍ تحميل لوحة الإدارة...",
    administrator: "المسؤول",
    role: "الدور",
    superAdmin: "مسؤول رئيسي",
    quickActions: "إجراءات سريعة",
    addSource: "إضافة مصدر بحث",
    runCheck: "تشغيل فحص scraper",
    reviewFailed: "مراجعة المهام الفاشلة",
    controlCenter: "مركز التحكم",
    overview: "نظرة عامة للإدارة",
    overviewBody: "إدارة المستخدمين، مصادر المنتجات، مهام scraping، صحة النظام، وإعدادات المنصة من لوحة تشغيل واحدة.",
    recentActivity: "النشاط الأخير",
    systemStatus: "حالة النظام",
    apiService: "خدمة API",
    scraperQueue: "قائمة scraper",
    alerts: "التنبيهات",
    online: "متصل",
    normal: "طبيعي",
    pendingAlerts: "تنبيهان قيد الانتظار",
    sections: [
      { title: "المستخدمون", description: "إدارة حسابات المستخدمين والأدوار وحالة الوصول.", metric: "128", status: "مستخدم نشط", tone: "cyan" },
      { title: "المنتجات", description: "مراجعة المنتجات المفهرسة وتوحيد أسماء المنتجات.", metric: "2.4k", status: "عنصر متتبع", tone: "lime" },
      { title: "مصادر البحث", description: "إعداد المتاجر والأسواق وأولويات المصادر.", metric: "12", status: "مصدر مفعّل", tone: "fuchsia" },
      { title: "مهام Scraping", description: "مراقبة القائمة وإعادة المحاولة وعمليات الجلب الفاشلة.", metric: "36", status: "مهمة اليوم", tone: "amber" },
      { title: "صحة النظام", description: "فحص توفر API ووقت تشغيل scraper وسرعة الاستجابة.", metric: "99.9%", status: "وقت التشغيل", tone: "lime" },
      { title: "الإعدادات", description: "التحكم بالعملة واللغة الافتراضية والحدود والتنبيهات.", metric: "8", status: "مجموعات إعداد", tone: "cyan" }
    ],
    activity: ["اكتمل فحص صحة scraper", "تم تحديث مصدر سعر تجريبي", "تم تجهيز إعداد إداري جديد", "تم مسح قائمة توحيد المنتجات"]
  }
};

function toneClasses(tone: AdminSection["tone"]) {
  const classes = {
    cyan: "border-cyan-300/20 bg-cyan-300/10 text-cyan-200",
    lime: "border-lime-300/20 bg-lime-300/10 text-lime-200",
    fuchsia: "border-fuchsia-300/20 bg-fuchsia-300/10 text-fuchsia-200",
    amber: "border-amber-300/20 bg-amber-300/10 text-amber-200",
    rose: "border-rose-300/20 bg-rose-300/10 text-rose-200"
  };

  return classes[tone];
}

export default function AdminPage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>(getStoredLanguage);
  const [user, setUser] = useState<UserProfile | null>(null);
  const text = adminCopy[language];

  useEffect(() => {
    applyDocumentLanguage(language);
    const storedUser = window.localStorage.getItem(userStorageKey);

    if (!storedUser) {
      router.replace("/");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser) as UserProfile;

      if (parsedUser.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      setUser(parsedUser);
    } catch {
      window.localStorage.removeItem(userStorageKey);
      router.replace("/");
    }
  }, [language, router]);

  const initials = useMemo(() => {
    if (!user?.name) {
      return "A";
    }

    return user.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }, [user]);

  function handleLanguageChange(nextLanguage: Language) {
    setLanguage(nextLanguage);
    window.localStorage.setItem(languageStorageKey, nextLanguage);
    applyDocumentLanguage(nextLanguage);
  }

  function handleLogout() {
    window.localStorage.removeItem(userStorageKey);
    router.push("/");
  }

  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center px-6 text-cyan-50">
        <div className="neon-panel rounded-lg px-6 py-5 text-sm text-slate-300">Loading admin panel...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen text-cyan-50">
      <header className="border-b border-cyan-300/10 bg-slate-950/50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              className="grid h-12 w-12 place-items-center rounded-full border border-fuchsia-300/40 bg-fuchsia-300/10 text-base font-bold text-fuchsia-100 shadow-[0_0_28px_rgba(217,70,239,0.2)] transition hover:border-fuchsia-200 hover:bg-fuchsia-300/20"
              href="/profile"
              title="Profile"
            >
              {initials}
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-sm font-semibold text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/15"
              href="/dashboard"
            >
              {text.dashboard}
            </Link>
            {languages.map((item) => (
              <button
                className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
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
            <button
              className="rounded-lg border border-rose-300/20 bg-rose-300/10 px-3 py-2 text-sm font-semibold text-rose-100 transition hover:border-rose-300/40 hover:bg-rose-300/15"
              onClick={handleLogout}
              type="button"
            >
              {text.signOut}
            </button>
            <BrandLogo iconOnly subtitle={text.subtitle} />
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[0.78fr_1.22fr]">
        <aside className="flex flex-col gap-4">
          <div className="neon-panel rounded-lg p-6">
            <p className="text-sm font-semibold text-fuchsia-200">{text.administrator}</p>
            <h1 className="mt-3 text-3xl font-bold text-white">{user.name}</h1>
            <p className="mt-2 text-sm text-slate-400">{user.email}</p>
            <div className="mt-5 rounded-lg border border-fuchsia-300/20 bg-fuchsia-300/10 p-4">
              <p className="text-xs font-semibold text-fuchsia-200">{text.role}</p>
              <p className="mt-2 text-2xl font-bold text-white">{text.superAdmin}</p>
            </div>
          </div>

          <div className="neon-panel rounded-lg p-5">
            <p className="text-sm font-semibold text-slate-400">{text.quickActions}</p>
            <div className="mt-4 grid gap-3">
              <button className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-left text-sm font-semibold text-cyan-100 transition hover:border-cyan-300/40">
                {text.addSource}
              </button>
              <button className="rounded-lg border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-left text-sm font-semibold text-lime-100 transition hover:border-lime-300/40">
                {text.runCheck}
              </button>
              <button className="rounded-lg border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-left text-sm font-semibold text-amber-100 transition hover:border-amber-300/40">
                {text.reviewFailed}
              </button>
            </div>
          </div>
        </aside>

        <section className="flex flex-col gap-6">
          <div className="neon-panel rounded-lg p-6">
            <p className="text-sm font-semibold text-cyan-200">{text.controlCenter}</p>
            <h2 className="mt-3 text-4xl font-bold text-white">{text.overview}</h2>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
              {text.overviewBody}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {text.sections.map((section) => (
              <article className="neon-panel rounded-lg p-5" key={section.title}>
                <div className={`inline-flex rounded-lg border px-3 py-2 text-xs font-bold ${toneClasses(section.tone)}`}>
                  {section.status}
                </div>
                <p className="mt-5 text-3xl font-bold text-white">{section.metric}</p>
                <h3 className="mt-3 text-lg font-bold text-white">{section.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{section.description}</p>
              </article>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="neon-panel rounded-lg p-5">
              <p className="text-sm font-semibold text-slate-400">{text.recentActivity}</p>
              <div className="mt-4 grid gap-3">
                {text.activity.map((item) => (
                  <div className="rounded-lg border border-cyan-300/15 bg-cyan-300/5 px-4 py-3 text-sm text-slate-300" key={item}>
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="neon-panel rounded-lg p-5">
              <p className="text-sm font-semibold text-slate-400">{text.systemStatus}</p>
              <div className="mt-4 grid gap-3">
                <div className="flex items-center justify-between rounded-lg border border-lime-300/20 bg-lime-300/10 px-4 py-3">
                  <span className="text-sm text-slate-300">{text.apiService}</span>
                  <span className="text-sm font-bold text-lime-200">{text.online}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 py-3">
                  <span className="text-sm text-slate-300">{text.scraperQueue}</span>
                  <span className="text-sm font-bold text-cyan-200">{text.normal}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-amber-300/20 bg-amber-300/10 px-4 py-3">
                  <span className="text-sm text-slate-300">{text.alerts}</span>
                  <span className="text-sm font-bold text-amber-200">{text.pendingAlerts}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
