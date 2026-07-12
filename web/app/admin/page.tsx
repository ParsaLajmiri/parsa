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
  email?: string;
  phone?: string;
  role?: "admin" | "user";
  token?: string;
};

type AdminSummary = {
  carts: number;
  orders: number;
  tickets: number;
  users: number;
  walletTotal: number;
};

type AdminUser = {
  id: string;
  name: string;
  phone: string;
  role: "admin" | "user";
  createdAt: string;
};

type SourceRecord = {
  key: string;
  name: string;
  enabled: boolean;
  status: "connected" | "fallback";
};

type ThemeMode = "dark" | "light";

const themeStorageKey = "findora-theme";

function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.localStorage.getItem(themeStorageKey) === "light" ? "light" : "dark";
}

function AdminHeaderIcon({ name }: { name: "moon" | "translate" }) {
  const paths = {
    moon: (
      <>
        <path d="M12 3a6.8 6.8 0 0 0 8.8 8.8 8 8 0 1 1-8.8-8.8Z" />
      </>
    ),
    translate: (
      <>
        <path d="M5 8h8" />
        <path d="M9 4v4" />
        <path d="M7 8c.7 2 2.1 3.7 4 5" />
        <path d="M12 8c-.7 2-2.1 3.7-4 5" />
        <path d="M14 20l4-9 4 9" />
        <path d="M15.5 17h5" />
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

const text = {
  en: {
    back: "Dashboard",
    signOut: "Sign out",
    loading: "Loading admin panel...",
    restricted: "Admin access is required.",
    title: "Admin Panel",
    subtitle: "Live control center for Findora",
    intro: "Manage users, orders, support tickets, carts, wallets, and system health from one secure panel.",
    admin: "Administrator",
    role: "Role",
    users: "Users",
    orders: "Orders",
    tickets: "Tickets",
    carts: "Saved carts",
    wallet: "Wallet balance",
    sourceStatus: "Store connections",
    sourcesBody: "Turn each store source on or off. Technolife uses a best-effort page reader and falls back to a search link when no stable data is available.",
    enabled: "Enabled",
    disabled: "Disabled",
    connected: "Connected",
    fallback: "Fallback",
    security: "API security",
    securityBody: "Admin APIs require a protected session token. User data is separated by phone number and role.",
    recentUsers: "Recent users",
    noUsers: "No users yet",
    refresh: "Refresh data"
  },
  fa: {
    back: "داشبورد",
    signOut: "خروج",
    loading: "در حال بارگذاری پنل ادمین...",
    restricted: "برای ورود به این بخش باید ادمین باشید.",
    title: "پنل ادمین",
    subtitle: "مرکز کنترل زنده Findora",
    intro: "کاربران، سفارش‌ها، تیکت‌های پشتیبانی، سبدها، کیف پول و وضعیت سیستم را از یک پنل امن مدیریت کن.",
    admin: "مدیر سیستم",
    role: "نقش",
    users: "کاربران",
    orders: "سفارش‌ها",
    tickets: "تیکت‌ها",
    carts: "سبدهای ذخیره‌شده",
    wallet: "موجودی کیف پول‌ها",
    sourceStatus: "اتصال فروشگاه‌ها",
    sourcesBody: "هر فروشگاه را روشن یا خاموش کن. تکنولایف با خواندن امن صفحه تلاش می‌کند محصول بگیرد و اگر داده پایدار نبود لینک جستجو نشان می‌دهد.",
    enabled: "فعال",
    disabled: "غیرفعال",
    connected: "وصل",
    fallback: "پشتیبان",
    security: "امنیت API",
    securityBody: "APIهای ادمین فقط با توکن نشست امن کار می‌کنند. اطلاعات کاربران هم بر اساس شماره موبایل و نقش جدا شده است.",
    recentUsers: "کاربران اخیر",
    noUsers: "هنوز کاربری ثبت نشده",
    refresh: "به‌روزرسانی داده‌ها"
  },
  ar: {
    back: "لوحة البحث",
    signOut: "تسجيل الخروج",
    loading: "جار تحميل لوحة الإدارة...",
    restricted: "تحتاج إلى صلاحية المدير للدخول.",
    title: "لوحة الإدارة",
    subtitle: "مركز تحكم مباشر لـ Findora",
    intro: "إدارة المستخدمين والطلبات وتذاكر الدعم والسلال والمحافظ وحالة النظام من لوحة آمنة واحدة.",
    admin: "مدير النظام",
    role: "الدور",
    users: "المستخدمون",
    orders: "الطلبات",
    tickets: "التذاكر",
    carts: "السلال المحفوظة",
    wallet: "رصيد المحافظ",
    sourceStatus: "اتصال المتاجر",
    sourcesBody: "يمكنك تفعيل أو تعطيل كل متجر. Technolife يستخدم قارئ صفحة آمن ويعود إلى رابط البحث إذا لم تتوفر بيانات ثابتة.",
    enabled: "مفعل",
    disabled: "معطل",
    connected: "متصل",
    fallback: "احتياطي",
    security: "أمان API",
    securityBody: "واجهات المدير تعمل فقط بتوكن جلسة آمن. بيانات المستخدمين مفصولة حسب رقم الهاتف والدور.",
    recentUsers: "أحدث المستخدمين",
    noUsers: "لا يوجد مستخدمون بعد",
    refresh: "تحديث البيانات"
  }
} satisfies Record<Language, Record<string, string>>;

function formatMoney(value: number) {
  return new Intl.NumberFormat("fa-IR").format(value);
}

export default function AdminPage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>(getStoredLanguage);
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [error, setError] = useState("");
  const copy = text[language];
  const isRtl = language !== "en";

  const initials = useMemo(() => {
    return user?.name?.slice(0, 1).toUpperCase() || "A";
  }, [user?.name]);

  async function loadAdminData(token?: string) {
    if (!token) {
      setError(copy.restricted);
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [summaryResponse, usersResponse, sourcesResponse] = await Promise.all([
        fetch("/api/backend/admin/summary", { headers }),
        fetch("/api/backend/admin/users", { headers }),
        fetch("/api/backend/admin/sources", { headers })
      ]);

      if (!summaryResponse.ok || !usersResponse.ok || !sourcesResponse.ok) {
        setError(copy.restricted);
        return;
      }

      const summaryData = (await summaryResponse.json()) as AdminSummary;
      const usersData = (await usersResponse.json()) as { users?: AdminUser[] };
      const sourcesData = (await sourcesResponse.json()) as { sources?: SourceRecord[] };
      setSummary(summaryData);
      setUsers(usersData.users ?? []);
      setSources(sourcesData.sources ?? []);
      setError("");
    } catch {
      setError("Backend service is unavailable.");
    }
  }

  useEffect(() => {
    applyDocumentLanguage(language);
    const storedUser = window.localStorage.getItem(userStorageKey);

    if (!storedUser) {
      router.replace("/dashboard");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser) as UserProfile;

      if (parsedUser.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      setUser(parsedUser);
      void loadAdminData(parsedUser.token);
    } catch {
      window.localStorage.removeItem(userStorageKey);
      router.replace("/dashboard");
    }
  }, [language, router]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme]);

  function changeLanguage(nextLanguage: Language) {
    setLanguage(nextLanguage);
    window.localStorage.setItem(languageStorageKey, nextLanguage);
    applyDocumentLanguage(nextLanguage);
    setLanguageOpen(false);
  }

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  }

  function signOut() {
    window.localStorage.removeItem(userStorageKey);
    router.push("/dashboard");
  }

  async function toggleSource(source: SourceRecord) {
    const token = user?.token;

    if (!token) {
      return;
    }

    const nextEnabled = !source.enabled;
    setSources((currentSources) =>
      currentSources.map((item) => (item.key === source.key ? { ...item, enabled: nextEnabled } : item))
    );

    try {
      const response = await fetch(`/api/backend/admin/sources/${source.key}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ enabled: nextEnabled })
      });

      if (!response.ok) {
        throw new Error("Source update failed");
      }

      const data = (await response.json()) as { source?: SourceRecord };
      if (data.source) {
        setSources((currentSources) => currentSources.map((item) => (item.key === source.key ? data.source! : item)));
      }
    } catch {
      setSources((currentSources) =>
        currentSources.map((item) => (item.key === source.key ? { ...item, enabled: source.enabled } : item))
      );
    }
  }

  const cards = [
    { label: copy.users, value: summary?.users ?? 0, tone: "from-cyan-400/20 to-cyan-400/5" },
    { label: copy.orders, value: summary?.orders ?? 0, tone: "from-lime-400/20 to-lime-400/5" },
    { label: copy.tickets, value: summary?.tickets ?? 0, tone: "from-fuchsia-400/20 to-fuchsia-400/5" },
    { label: copy.carts, value: summary?.carts ?? 0, tone: "from-sky-400/20 to-sky-400/5" },
    { label: copy.wallet, value: `${formatMoney(summary?.walletTotal ?? 0)} تومان`, tone: "from-emerald-400/20 to-emerald-400/5" }
  ];

  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 px-6 text-cyan-50" dir={isRtl ? "rtl" : "ltr"}>
        <div className="neon-panel rounded-lg px-6 py-5 text-sm text-slate-300">{copy.loading}</div>
      </main>
    );
  }

  return (
    <main
      className={`min-h-screen ${
        theme === "light" ? "bg-slate-50 text-slate-950" : "bg-slate-950 text-cyan-50"
      }`}
      dir={isRtl ? "rtl" : "ltr"}
    >
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl ${
          theme === "light" ? "border-cyan-200/70 bg-white/80" : "border-cyan-300/10 bg-slate-950/75"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
          <div className="flex items-center gap-3">
            <BrandLogo iconOnly />
            <div className="grid h-11 w-11 place-items-center rounded-full border border-cyan-300/30 bg-cyan-300/10 text-sm font-black text-cyan-100">
              {initials}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-sm font-bold text-cyan-100" href="/dashboard">
              {copy.back}
            </Link>
            <div className="relative">
              <button
                aria-expanded={languageOpen}
                aria-label="Translate"
                className="grid h-12 w-12 place-items-center rounded-full border border-cyan-300/30 bg-cyan-300/10 text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.12)] transition hover:-translate-y-0.5 hover:border-cyan-200/60 hover:bg-cyan-300/15"
                onClick={() => setLanguageOpen((isOpen) => !isOpen)}
                title="Translate"
                type="button"
              >
                <AdminHeaderIcon name="translate" />
              </button>
              {languageOpen ? (
                <div
                  className={`absolute top-14 z-[9999] grid min-w-28 gap-2 rounded-2xl border border-cyan-300/20 bg-slate-950/95 p-2 shadow-[0_18px_50px_rgba(8,47,73,0.35)] backdrop-blur-xl ${
                    isRtl ? "left-0" : "right-0"
                  }`}
                >
                  {languages.map((item) => (
                    <button
                      className={`rounded-xl px-3 py-2 text-xs font-black transition hover:-translate-y-0.5 ${
                        language === item.code
                          ? "bg-cyan-300/20 text-cyan-100"
                          : "text-slate-300 hover:bg-cyan-300/10 hover:text-cyan-100"
                      }`}
                      key={item.code}
                      onClick={() => changeLanguage(item.code)}
                      type="button"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <button
              aria-label="Toggle theme"
              className="grid h-12 w-12 place-items-center rounded-full border border-cyan-300/30 bg-cyan-300/10 text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.12)] transition hover:-translate-y-0.5 hover:border-cyan-200/60 hover:bg-cyan-300/15"
              onClick={toggleTheme}
              title="Toggle theme"
              type="button"
            >
              <AdminHeaderIcon name="moon" />
            </button>
            <button className="rounded-lg border border-rose-300/20 bg-rose-300/10 px-3 py-2 text-sm font-bold text-rose-100" onClick={signOut} type="button">
              {copy.signOut}
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-5 px-5 py-6 lg:grid-cols-[0.9fr_1.4fr]">
        <aside className="space-y-5">
          <div className="neon-panel rounded-lg p-5">
            <p className="text-sm font-bold text-cyan-200">{copy.admin}</p>
            <h1 className="mt-3 text-3xl font-black text-white">{user.name}</h1>
            <p className="mt-2 text-sm text-slate-400">{user.phone ?? user.email}</p>
            <div className="mt-5 rounded-lg border border-fuchsia-300/20 bg-fuchsia-300/10 p-4">
              <p className="text-xs font-bold text-fuchsia-200">{copy.role}</p>
              <p className="mt-2 text-xl font-black text-white">Admin</p>
            </div>
          </div>

          <div className="neon-panel rounded-lg p-5">
            <h2 className="text-lg font-black text-white">{copy.security}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{copy.securityBody}</p>
          </div>

          <div className="neon-panel rounded-lg p-5">
            <h2 className="text-lg font-black text-white">{copy.sourceStatus}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{copy.sourcesBody}</p>
            <div className="mt-4 grid gap-3">
              {sources.map((source) => (
                <button
                  className="flex items-center justify-between rounded-lg border border-cyan-300/15 bg-cyan-300/5 px-4 py-3 text-start transition hover:-translate-y-0.5 hover:border-cyan-200/40"
                  key={source.key}
                  onClick={() => toggleSource(source)}
                  type="button"
                >
                  <span>
                    <span className="block text-sm font-black text-white">{source.name}</span>
                    <span className="mt-1 block text-xs text-slate-400">
                      {source.status === "connected" ? copy.connected : copy.fallback}
                    </span>
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-black ${
                      source.enabled
                        ? "border-lime-300/30 bg-lime-300/15 text-lime-100"
                        : "border-rose-300/30 bg-rose-300/15 text-rose-100"
                    }`}
                  >
                    {source.enabled ? copy.enabled : copy.disabled}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="space-y-5">
          <div className="neon-panel rounded-lg p-6">
            <p className="text-sm font-bold text-cyan-200">{copy.subtitle}</p>
            <h2 className="mt-3 text-4xl font-black text-white">{copy.title}</h2>
            <p className="mt-4 max-w-3xl text-base leading-8 text-slate-300">{copy.intro}</p>
            <button
              className="mt-5 rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm font-bold text-cyan-100 transition hover:-translate-y-0.5 hover:border-cyan-200/50"
              onClick={() => loadAdminData(user.token)}
              type="button"
            >
              {copy.refresh}
            </button>
            {error ? <p className="mt-4 rounded-lg border border-rose-300/25 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{error}</p> : null}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <article className={`rounded-lg border border-cyan-300/15 bg-gradient-to-br ${card.tone} p-5 shadow-[0_0_28px_rgba(34,211,238,0.08)]`} key={card.label}>
                <p className="text-sm font-bold text-slate-300">{card.label}</p>
                <p className="mt-4 text-3xl font-black text-white">{card.value}</p>
              </article>
            ))}
          </div>

          <div className="neon-panel rounded-lg p-5">
            <h2 className="text-lg font-black text-white">{copy.recentUsers}</h2>
            <div className="mt-4 grid gap-3">
              {users.length ? (
                users.slice(0, 8).map((item) => (
                  <div className="flex items-center justify-between rounded-lg border border-cyan-300/15 bg-cyan-300/5 px-4 py-3" key={item.id}>
                    <div>
                      <p className="font-bold text-white">{item.name}</p>
                      <p className="mt-1 text-xs text-slate-400">{item.phone}</p>
                    </div>
                    <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-black text-cyan-100">
                      {item.role}
                    </span>
                  </div>
                ))
              ) : (
                <div className="rounded-lg border border-cyan-300/15 bg-cyan-300/5 px-4 py-4 text-sm text-slate-300">
                  {copy.noUsers}
                </div>
              )}
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
