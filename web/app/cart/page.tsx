"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  applyDocumentLanguage,
  cartStorageKey,
  getStoredLanguage,
  type Language,
  userStorageKey
} from "../i18n";
import { BrandLogo } from "../components/BrandLogo";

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

type UserProfile = {
  name: string;
  email: string;
  phone?: string;
  role?: "admin" | "user";
  token?: string;
};

type CheckoutStep = 1 | 2 | 3;
type PaymentMethod = "gateway" | "wallet" | "cards";

const orderHistoryStorageKey = "findora-order-history";

const paymentMethods: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: "card" | "wallet";
}> = [
  {
    id: "gateway",
    title: "درگاه پرداخت",
    subtitle: "پرداخت آنلاین از طریق درگاه بانکی.",
    icon: "card"
  },
  {
    id: "wallet",
    title: "پرداخت با کیف پول",
    subtitle: "موجودی کیف پول: ۰ تومان",
    icon: "wallet"
  },
  {
    id: "cards",
    title: "کارت‌های ذخیره‌شده",
    subtitle: "۱ کارت آماده استفاده",
    icon: "card"
  }
];

function formatPrice(currency: string, price: number) {
  const label = currency === "USD" ? "تومان" : currency || "تومان";
  return `${Math.round(price).toLocaleString("fa-IR")} ${label}`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function Icon({ name }: { name: "trash" | "cart" | "card" | "wallet" | "check" | "download" | "search" | "moon" | "translate" }) {
  const paths = {
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M19 6l-1 14H6L5 6" />
        <path d="M10 11v5" />
        <path d="M14 11v5" />
      </>
    ),
    cart: (
      <>
        <path d="M6 6h15l-1.5 8.5H8L6 3H3" />
        <circle cx="9" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    card: (
      <>
        <rect height="14" rx="2" width="20" x="2" y="5" />
        <path d="M2 10h20" />
      </>
    ),
    wallet: (
      <>
        <path d="M19 7V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6" />
        <path d="M16 14h.01" />
      </>
    ),
    check: (
      <>
        <path d="M20 6 9 17l-5-5" />
      </>
    ),
    download: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="M7 10l5 5 5-5" />
        <path d="M12 15V3" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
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

export default function CartPage() {
  const router = useRouter();
  const [language] = useState<Language>(getStoredLanguage);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [step, setStep] = useState<CheckoutStep>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("gateway");
  const [orderNumber] = useState(() => `ORD-${Math.floor(1000000 + Math.random() * 9000000)}`);

  useEffect(() => {
    applyDocumentLanguage("fa");
    const storedUser = window.localStorage.getItem(userStorageKey);

    if (!storedUser) {
      router.replace("/");
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser) as UserProfile;
      setUser(parsedUser);
      if (parsedUser.phone) {
        fetch(`/api/backend/cart/${encodeURIComponent(parsedUser.phone)}`, {
          headers: parsedUser.token ? { Authorization: `Bearer ${parsedUser.token}` } : {}
        })
          .then((response) => (response.ok ? response.json() : null))
          .then((data: { items?: CartItem[] } | null) => {
            if (data?.items?.length) {
              setCartItems(data.items);
              window.localStorage.setItem(cartStorageKey, JSON.stringify(data.items));
            }
          })
          .catch(() => undefined);
      }
    } catch {
      window.localStorage.removeItem(userStorageKey);
      router.replace("/");
    }
  }, [language, router]);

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
  }, [cartItems, cartLoaded, user?.phone, user?.token]);

  const cartCount = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  }, [cartItems]);

  const cartTotal = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cartItems]);

  const orderDate = useMemo(() => {
    return new Intl.DateTimeFormat("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  }, []);

  function removeFromCart(productUrl: string) {
    setCartItems((currentItems) => currentItems.filter((item) => item.url !== productUrl));
  }

  function goToPayment() {
    if (cartItems.length > 0) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function finishPayment() {
    if (cartItems.length > 0) {
      const paymentTitle = paymentMethods.find((method) => method.id === paymentMethod)?.title ?? "درگاه پرداخت";
      let nextOrder: OrderHistoryItem = {
        id: orderNumber,
        createdAt: new Date().toISOString(),
        paymentMethod: paymentTitle,
        total: cartTotal,
        items: cartItems
      };

      if (user?.phone) {
        try {
          const response = await fetch("/api/backend/orders", {
            method: "POST",
            headers: {
              ...(user.token ? { Authorization: `Bearer ${user.token}` } : {}),
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ items: cartItems, paymentMethod: paymentTitle, phone: user.phone })
          });

          if (response.ok) {
            const data = (await response.json()) as { order?: OrderHistoryItem };
            if (data.order) {
              nextOrder = data.order;
            }
          }
        } catch {
          // Keep local fallback order.
        }
      }

      try {
        const storedOrders = window.localStorage.getItem(orderHistoryStorageKey);
        const previousOrders = storedOrders ? (JSON.parse(storedOrders) as OrderHistoryItem[]) : [];
        const withoutDuplicate = previousOrders.filter((order) => order.id !== orderNumber);
        window.localStorage.setItem(
          orderHistoryStorageKey,
          JSON.stringify([nextOrder, ...withoutDuplicate].slice(0, 20))
        );
      } catch {
        window.localStorage.setItem(orderHistoryStorageKey, JSON.stringify([nextOrder]));
      }
    }

    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startNewOrder() {
    setCartItems([]);
    router.push("/dashboard");
  }

  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-6 text-slate-900" dir="rtl">
        <div className="rounded-[28px] border border-slate-200 bg-white px-6 py-5 text-sm text-slate-500 shadow-sm">
          در حال بارگذاری سبد خرید...
        </div>
      </main>
    );
  }

  return (
    <main className="cart-neon min-h-screen text-cyan-50" dir="rtl">
      <header className="sticky top-0 z-40 border-b border-cyan-300/10 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3">
          <div className="flex items-center gap-3">
            <BrandLogo iconOnly />
            <div>
              <p className="text-sm font-black text-slate-950">Findora</p>
              <p className="text-[11px] font-bold text-slate-400">AI PRICE FINDER</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-bold text-slate-700 md:flex">
            <Link href="/dashboard">خدمات</Link>
            <span>پرداخت</span>
          </nav>

          <div className="relative mx-auto hidden w-full max-w-lg sm:block">
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
              <Icon name="search" />
            </span>
            <input
              className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pr-12 pl-4 text-sm outline-none transition focus:border-emerald-300 focus:bg-white focus:ring-4 focus:ring-emerald-100"
              placeholder="جستجوی محصولات، قیمت کارت‌ها، ارزها..."
              type="search"
            />
          </div>

          <div className="mr-auto flex items-center gap-2">
            <Link
              className="relative grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-emerald-200 hover:text-emerald-700"
              href="/cart"
              title="سبد خرید"
            >
              <Icon name="cart" />
              {cartCount > 0 ? (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-500 px-1 text-[11px] font-black text-white">
                  {cartCount.toLocaleString("fa-IR")}
                </span>
              ) : null}
            </Link>
            <Link
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-800 shadow-sm"
              href="/profile"
            >
              <span>{user.name}</span>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-100 text-xs text-emerald-700">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {step === 1 && cartItems.length > 0 ? (
        <div className="fixed left-1/2 top-24 z-50 -translate-x-1/2 rounded-[22px] bg-emerald-500 px-8 py-4 text-sm font-black text-white shadow-[0_22px_70px_rgba(16,185,129,0.35)]">
          خدمت به سبد خرید اضافه شد
        </div>
      ) : null}

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-10 text-right">
          <h1 className="text-3xl font-black text-slate-950">سبد خرید</h1>
          <p className="mt-2 text-sm text-slate-500">
            {cartCount.toLocaleString("fa-IR")} آیتم در سبد شما قرار دارد.
          </p>
        </div>

        <CheckoutStepper step={step} />

        <section className="mt-8 grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <OrderSummary
            cartCount={cartCount}
            cartTotal={cartTotal}
            onPay={goToPayment}
            showPayButton={step === 1}
          />

          {step === 1 ? (
            <CartItems
              cartItems={cartItems}
              onRemove={removeFromCart}
            />
          ) : null}

          {step === 2 ? (
            <PaymentPanel
              method={paymentMethod}
              onBack={() => setStep(1)}
              onChange={setPaymentMethod}
              onConfirm={finishPayment}
            />
          ) : null}

          {step === 3 ? (
            <InvoicePanel
              cartItems={cartItems}
              cartTotal={cartTotal}
              orderDate={orderDate}
              orderNumber={orderNumber}
              paymentMethod={paymentMethods.find((method) => method.id === paymentMethod)?.title ?? "درگاه پرداخت"}
              onNewOrder={startNewOrder}
            />
          ) : null}
        </section>
      </section>
    </main>
  );
}

function CheckoutStepper({ step }: { step: CheckoutStep }) {
  const steps = [
    { id: 1, label: "سبد خرید" },
    { id: 2, label: "پرداخت" },
    { id: 3, label: "فاکتور" }
  ] as const;

  return (
    <div className="rounded-[30px] border border-slate-200 bg-white px-8 py-8 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
      <div className="relative grid grid-cols-3">
        <div className="absolute left-7 right-7 top-5 h-1 rounded-full bg-slate-100" />
        <div
          className="absolute right-7 top-5 h-1 rounded-full bg-emerald-500 transition-all duration-300"
          style={{ width: step === 1 ? "0%" : step === 2 ? "50%" : "calc(100% - 56px)" }}
        />
        {steps.map((item) => {
          const isDone = item.id < step;
          const isActive = item.id === step;
          return (
            <div className="relative z-10 grid justify-items-center gap-4" key={item.id}>
              <div
                className={`grid h-11 w-11 place-items-center rounded-full text-sm font-black shadow-sm transition ${
                  isDone || isActive
                    ? "bg-emerald-600 text-white shadow-[0_12px_28px_rgba(5,150,105,0.24)]"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {isDone ? <Icon name="check" /> : item.id.toLocaleString("fa-IR")}
              </div>
              <p className={`text-sm font-black ${isActive ? "text-slate-950" : "text-slate-500"}`}>{item.label}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderSummary({
  cartCount,
  cartTotal,
  onPay,
  showPayButton
}: {
  cartCount: number;
  cartTotal: number;
  onPay: () => void;
  showPayButton: boolean;
}) {
  const rows = [
    { label: "تعداد محصولات", value: cartCount.toLocaleString("fa-IR") },
    { label: "جمع تعداد", value: cartCount.toLocaleString("fa-IR") },
    { label: "Subtotal", value: cartTotal.toLocaleString("fa-IR") },
    { label: "تخفیف", value: "۰" },
    { label: "مبلغ قابل پرداخت", value: cartTotal.toLocaleString("fa-IR") }
  ];

  return (
    <aside className="order-2 h-fit rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_22px_65px_rgba(20,184,166,0.16)] lg:order-1">
      <p className="text-sm font-bold text-slate-500">خلاصه سفارش</p>
      <div className="mt-2 flex items-end gap-2">
        <span className="text-3xl font-black text-slate-950">{cartTotal.toLocaleString("fa-IR")}</span>
        <span className="pb-1 text-sm font-bold text-slate-500">تومان</span>
      </div>

      <div className="mt-8 grid gap-4">
        {rows.map((row) => (
          <div className="flex items-center justify-between gap-4 text-sm" key={row.label}>
            <span className="font-bold text-slate-500">{row.label}</span>
            <span className="font-black text-slate-950">{row.value}</span>
          </div>
        ))}
      </div>

      {showPayButton ? (
        <>
          <label className="mt-8 flex min-h-16 items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-black text-slate-800">
            <span className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <Icon name="card" />
              </span>
              کد تخفیفی دارم
            </span>
            <input className="h-4 w-4 accent-emerald-600" type="checkbox" />
          </label>
          <button
            className="mt-5 min-h-14 w-full rounded-2xl bg-emerald-500 px-5 text-sm font-black text-white shadow-[0_18px_40px_rgba(16,185,129,0.24)] hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={cartCount === 0}
            onClick={onPay}
            type="button"
          >
            پرداخت
          </button>
        </>
      ) : null}
    </aside>
  );
}

function CartItems({ cartItems, onRemove }: { cartItems: CartItem[]; onRemove: (url: string) => void }) {
  if (cartItems.length === 0) {
    return (
      <section className="order-1 rounded-[28px] border border-dashed border-slate-200 bg-white p-10 text-center shadow-sm lg:order-2">
        <p className="text-lg font-black text-slate-950">سبد خرید خالی است</p>
        <p className="mt-2 text-sm text-slate-500">از صفحه جستجو یک محصول به سبد اضافه کن.</p>
        <Link
          className="mt-6 inline-flex rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-black text-white hover:bg-emerald-600"
          href="/dashboard"
        >
          برگشت به جستجو
        </Link>
      </section>
    );
  }

  return (
    <section className="order-1 grid gap-4 lg:order-2">
      {cartItems.map((item) => (
        <article
          className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-[0_18px_50px_rgba(15,23,42,0.06)]"
          key={item.url}
        >
          <div className="grid gap-4 sm:grid-cols-[64px_54px_minmax(0,1fr)_64px] sm:items-center">
            <button
              className="grid h-12 w-12 place-items-center rounded-full border border-rose-100 bg-white text-rose-500 hover:bg-rose-50"
              onClick={() => onRemove(item.url)}
              type="button"
            >
              <Icon name="trash" />
            </button>
            <div className="grid h-12 w-12 place-items-center rounded-full border border-slate-200 bg-white text-lg font-black text-slate-700">
              {item.quantity.toLocaleString("fa-IR")}
            </div>
            <div className="min-w-0 text-right">
              <h2 className="truncate text-base font-black text-slate-950">{item.title}</h2>
              <p className="mt-1 text-sm font-bold text-slate-500">
                مبلغ واحد: {formatPrice(item.currency, item.price)}
              </p>
            </div>
            <img
              alt={item.title}
              className="h-16 w-16 rounded-2xl border border-emerald-50 bg-emerald-50 object-cover"
              src={item.imageUrl}
            />
          </div>
        </article>
      ))}
    </section>
  );
}

function PaymentPanel({
  method,
  onBack,
  onChange,
  onConfirm
}: {
  method: PaymentMethod;
  onBack: () => void;
  onChange: (method: PaymentMethod) => void;
  onConfirm: () => void;
}) {
  const cartItems: CartItem[] = [];
  const cartTotal = 0;
  const orderDate = "";
  const orderNumber = "";
  const paymentMethod = "";

  function downloadInvoice() {
    const rows = cartItems
      .map(
        (item) => `
          <tr>
            <td>${escapeHtml(item.title)}</td>
            <td>${item.quantity.toLocaleString("fa-IR")}</td>
            <td>${formatPrice(item.currency, item.price * item.quantity)}</td>
          </tr>
        `
      )
      .join("");
    const invoiceHtml = `<!doctype html>
<html lang="fa" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>فاکتور ${escapeHtml(orderNumber)}</title>
    <style>
      body { margin: 0; background: #f8fafc; color: #0f172a; font-family: Tahoma, Arial, sans-serif; }
      .page { max-width: 860px; margin: 32px auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 24px; padding: 32px; }
      .header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
      h1 { margin: 0; font-size: 28px; }
      .brand { color: #0891b2; font-weight: 800; }
      .meta { display: grid; gap: 10px; margin: 24px 0; }
      .meta div { display: flex; justify-content: space-between; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 14px; }
      table { width: 100%; border-collapse: collapse; overflow: hidden; border-radius: 16px; }
      th, td { border-bottom: 1px solid #e2e8f0; padding: 14px; text-align: right; }
      th { background: #ecfeff; color: #0e7490; }
      .total { margin-top: 22px; display: flex; justify-content: space-between; border-radius: 18px; background: #ecfdf5; color: #047857; padding: 18px; font-size: 20px; font-weight: 800; }
      .print { margin-top: 24px; text-align: center; color: #64748b; font-size: 13px; }
      @media print { body { background: #fff; } .page { margin: 0; border: 0; } .print { display: none; } }
    </style>
  </head>
  <body>
    <main class="page">
      <section class="header">
        <div>
          <p class="brand">Findora</p>
          <h1>فاکتور خرید</h1>
        </div>
        <div>شماره فاکتور: <strong>${escapeHtml(orderNumber)}</strong></div>
      </section>
      <section class="meta">
        <div><span>تاریخ</span><strong>${escapeHtml(orderDate)}</strong></div>
        <div><span>روش پرداخت</span><strong>${escapeHtml(paymentMethod)}</strong></div>
      </section>
      <table>
        <thead>
          <tr><th>محصول</th><th>تعداد</th><th>مبلغ</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="total"><span>جمع کل</span><span>${formatPrice("تومان", cartTotal)}</span></div>
      <p class="print">برای ذخیره PDF، این فایل را باز کنید و از گزینه Print / Save as PDF استفاده کنید.</p>
    </main>
  </body>
</html>`;

    const blob = new Blob([invoiceHtml], { type: "text/html;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `findora-invoice-${orderNumber}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  return (
    <section className="order-1 rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_18px_50px_rgba(15,23,42,0.08)] lg:order-2">
      <h2 className="text-2xl font-black text-slate-950">انتخاب روش پرداخت</h2>
      <div className="mt-6 grid gap-4">
        {paymentMethods.map((item) => (
          <button
            className={`flex min-h-20 items-center gap-4 rounded-[24px] border px-5 py-4 text-right transition ${
              method === item.id
                ? "border-emerald-500 bg-emerald-50"
                : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/40"
            }`}
            key={item.id}
            onClick={() => onChange(item.id)}
            type="button"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <Icon name={item.icon} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-black text-slate-950">{item.title}</span>
              <span className="mt-1 block text-sm font-bold text-slate-500">{item.subtitle}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2">
        <button
          className="min-h-14 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-800 hover:bg-slate-50"
          onClick={onBack}
          type="button"
        >
          بازگشت
        </button>
        <button
          className="min-h-14 rounded-2xl bg-emerald-500 px-5 text-sm font-black text-white shadow-[0_18px_40px_rgba(16,185,129,0.24)] hover:bg-emerald-600"
          onClick={onConfirm}
          type="button"
        >
          تایید و پرداخت
        </button>
      </div>
    </section>
  );
}

function InvoicePanel({
  cartItems,
  cartTotal,
  orderDate,
  orderNumber,
  paymentMethod,
  onNewOrder
}: {
  cartItems: CartItem[];
  cartTotal: number;
  orderDate: string;
  orderNumber: string;
  paymentMethod: string;
  onNewOrder: () => void;
}) {
  function downloadInvoice() {
    const rows = cartItems
      .map(
        (item) => `
          <tr>
            <td>${escapeHtml(item.title)}</td>
            <td>${item.quantity.toLocaleString("fa-IR")}</td>
            <td>${formatPrice(item.currency, item.price * item.quantity)}</td>
          </tr>
        `
      )
      .join("");
    const invoiceHtml = `<!doctype html>
<html lang="fa" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>Findora Invoice ${escapeHtml(orderNumber)}</title>
    <style>
      body { margin: 0; background: #f8fafc; color: #0f172a; font-family: Tahoma, Arial, sans-serif; }
      .page { max-width: 860px; margin: 32px auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 24px; padding: 32px; }
      .header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
      h1 { margin: 0; font-size: 28px; }
      .brand { color: #0891b2; font-weight: 800; }
      .meta { display: grid; gap: 10px; margin: 24px 0; }
      .meta div { display: flex; justify-content: space-between; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px 14px; }
      table { width: 100%; border-collapse: collapse; overflow: hidden; border-radius: 16px; }
      th, td { border-bottom: 1px solid #e2e8f0; padding: 14px; text-align: right; }
      th { background: #ecfeff; color: #0e7490; }
      .total { margin-top: 22px; display: flex; justify-content: space-between; border-radius: 18px; background: #ecfdf5; color: #047857; padding: 18px; font-size: 20px; font-weight: 800; }
      .print { margin-top: 24px; text-align: center; color: #64748b; font-size: 13px; }
      @media print { body { background: #fff; } .page { margin: 0; border: 0; } .print { display: none; } }
    </style>
  </head>
  <body>
    <main class="page">
      <section class="header">
        <div>
          <p class="brand">Findora</p>
          <h1>فاکتور خرید</h1>
        </div>
        <div>شماره فاکتور: <strong>${escapeHtml(orderNumber)}</strong></div>
      </section>
      <section class="meta">
        <div><span>تاریخ</span><strong>${escapeHtml(orderDate)}</strong></div>
        <div><span>روش پرداخت</span><strong>${escapeHtml(paymentMethod)}</strong></div>
      </section>
      <table>
        <thead>
          <tr><th>محصول</th><th>تعداد</th><th>مبلغ</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="total"><span>جمع کل</span><span>${formatPrice("تومان", cartTotal)}</span></div>
      <p class="print">برای ذخیره PDF، این فایل را باز کنید و از گزینه Print / Save as PDF استفاده کنید.</p>
    </main>
  </body>
</html>`;

    const blob = new Blob([invoiceHtml], { type: "text/html;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `findora-invoice-${orderNumber}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  return (
    <section className="order-1 rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_18px_50px_rgba(15,23,42,0.08)] lg:order-2">
      <div className="flex justify-end">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-600">
          <Icon name="check" />
          پرداخت با موفقیت انجام شد
        </span>
      </div>
      <p className="mt-6 text-center text-sm font-bold text-slate-500">
        سفارش شما ثبت شد و می‌توانید فاکتور را دریافت کنید.
      </p>

      <div className="mt-7 grid gap-4 md:grid-cols-3">
        <InfoBox label="شماره فاکتور" value={orderNumber} />
        <InfoBox label="روش پرداخت" value={paymentMethod} />
        <InfoBox label="تاریخ" value={orderDate} />
      </div>

      <div className="mt-7 overflow-hidden rounded-[24px] border border-slate-200">
        <div className="grid grid-cols-[1fr_80px_120px] bg-slate-50 px-4 py-3 text-sm font-black text-slate-800">
          <span>محصول</span>
          <span>تعداد</span>
          <span>مبلغ</span>
        </div>
        {cartItems.map((item) => (
          <div className="grid grid-cols-[1fr_80px_120px] border-t border-slate-100 px-4 py-4 text-sm text-slate-700" key={item.url}>
            <span className="truncate font-bold">{item.title}</span>
            <span className="font-black">{item.quantity.toLocaleString("fa-IR")}</span>
            <span className="font-black">{formatPrice(item.currency, item.price * item.quantity)}</span>
          </div>
        ))}
        <div className="grid grid-cols-[1fr_120px] border-t border-slate-200 bg-slate-50 px-4 py-4 text-sm">
          <span className="font-black text-slate-950">جمع کل</span>
          <span className="font-black text-emerald-700">{formatPrice("تومان", cartTotal)}</span>
        </div>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2">
        <button
          className="min-h-14 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-800 hover:bg-slate-50"
          onClick={onNewOrder}
          type="button"
        >
          سفارش جدید
        </button>
        <button
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-black text-white shadow-[0_18px_40px_rgba(16,185,129,0.24)] hover:bg-emerald-600"
          onClick={downloadInvoice}
          type="button"
        >
          <Icon name="download" />
          دریافت فاکتور
        </button>
      </div>
    </section>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] bg-slate-50 px-5 py-4 text-center">
      <p className="text-xs font-bold text-slate-400">{label}</p>
      <p className="mt-2 text-sm font-black text-slate-950">{value}</p>
    </div>
  );
}
