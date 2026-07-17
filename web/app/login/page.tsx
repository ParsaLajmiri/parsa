"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  applyDocumentLanguage,
  getStoredLanguage,
  isRtl,
  languageStorageKey,
  type Language,
  userStorageKey
} from "../i18n";
import { BrandLogo } from "../components/BrandLogo";

type LoginUser = {
  name: string;
  phone: string;
  role: "admin" | "user";
};

const adminPhone = "09911014514";

export default function LoginPage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("fa");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedLanguage = getStoredLanguage();
    setLanguage(storedLanguage);
    applyDocumentLanguage(storedLanguage);

    if (window.localStorage.getItem(userStorageKey)) {
      router.replace("/profile");
    }
  }, [router]);

  const text = {
    en: {
      back: "Back to Findora",
      changePhone: "Change phone number",
      code: "Verification code",
      codeHint: "Enter the 6-digit code sent to your mobile.",
      codePlaceholder: "6-digit code",
      demoCode: "Demo OTP",
      invalidCode: "The verification code is incorrect.",
      invalidPhone: "Enter a valid Iranian mobile number.",
      phone: "Mobile number",
      phoneHint: "Enter your mobile number.",
      phonePlaceholder: "09xxxxxxxxx",
      send: "Get verification code",
      sending: "Please wait...",
      title: "Sign in",
      verify: "Verify and continue"
    },
    fa: {
      back: "بازگشت به فایندورا",
      changePhone: "تغییر شماره موبایل",
      code: "کد تأیید",
      codeHint: "کد ۶ رقمی ارسال‌شده به موبایل را وارد کن.",
      codePlaceholder: "کد ۶ رقمی",
      demoCode: "کد تست",
      invalidCode: "کد تأیید اشتباه است.",
      invalidPhone: "یک شماره موبایل معتبر ایرانی وارد کن.",
      phone: "شماره موبایل",
      phoneHint: "شماره موبایل خود را وارد کنید.",
      phonePlaceholder: "۰۹xxxxxxxxx",
      send: "دریافت کد تأیید",
      sending: "لطفاً صبر کن...",
      title: "ورود به حساب",
      verify: "تأیید و ادامه"
    },
    ar: {
      back: "العودة إلى Findora",
      changePhone: "تغيير رقم الهاتف",
      code: "رمز التحقق",
      codeHint: "أدخل الرمز المكون من 6 أرقام المرسل إلى هاتفك.",
      codePlaceholder: "رمز من 6 أرقام",
      demoCode: "رمز تجريبي",
      invalidCode: "رمز التحقق غير صحيح.",
      invalidPhone: "أدخل رقم هاتف إيراني صحيحاً.",
      phone: "رقم الهاتف",
      phoneHint: "أدخل رقم هاتفك.",
      phonePlaceholder: "09xxxxxxxxx",
      send: "الحصول على رمز التحقق",
      sending: "يرجى الانتظار...",
      title: "تسجيل الدخول",
      verify: "تحقق وتابع"
    }
  }[language];

  function changeLanguage(nextLanguage: Language) {
    setLanguage(nextLanguage);
    window.localStorage.setItem(languageStorageKey, nextLanguage);
    applyDocumentLanguage(nextLanguage);
    setLanguageOpen(false);
    setError("");
  }

  function saveSession(user: LoginUser, token?: string) {
    window.localStorage.setItem(
      userStorageKey,
      JSON.stringify({
        email: user.phone,
        name: user.name,
        phone: user.phone,
        role: user.role,
        token
      })
    );
    router.replace(user.role === "admin" || phone === adminPhone ? "/admin" : "/profile");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!otpSent) {
      if (!/^09\d{9}$/.test(phone)) {
        setError(text.invalidPhone);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch("/api/backend/auth/request-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: phone === adminPhone ? "مدیر سایت" : `کاربر ${phone.slice(-4)}`,
            phone
          })
        });

        if (!response.ok) {
          throw new Error("OTP request failed");
        }

        const data = (await response.json()) as { code?: string };
        setGeneratedOtp(data.code ?? "");
      } catch {
        setGeneratedOtp(Math.floor(100000 + Math.random() * 900000).toString());
      } finally {
        setOtpSent(true);
        setLoading(false);
      }
      return;
    }

    if (!/^\d{6}$/.test(otpCode)) {
      setError(text.invalidCode);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/backend/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode, phone })
      });

      if (response.ok) {
        const data = (await response.json()) as { token?: string; user: LoginUser };
        saveSession(data.user, data.token);
        return;
      }
    } catch {
      // The local demo fallback below keeps development usable offline.
    } finally {
      setLoading(false);
    }

    if (otpCode !== generatedOtp) {
      setError(text.invalidCode);
      return;
    }

    saveSession({
      name: phone === adminPhone ? "مدیر سایت" : `کاربر ${phone.slice(-4)}`,
      phone,
      role: phone === adminPhone ? "admin" : "user"
    });
  }

  return (
    <main
      className="findora-home-bg grid min-h-screen place-items-center px-5 py-10 text-cyan-50"
      dir={isRtl(language) ? "rtl" : "ltr"}
    >
      <section className="neon-panel w-full max-w-md rounded-[30px] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <BrandLogo subtitle={language === "fa" ? "حساب کاربری" : language === "ar" ? "حساب المستخدم" : "Account"} />
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                aria-expanded={languageOpen}
                aria-label="Translate"
                className="grid h-11 w-11 place-items-center rounded-2xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100 shadow-[0_0_22px_rgba(34,211,238,0.1)] hover:border-cyan-200/60 hover:bg-cyan-300/20"
                onClick={() => setLanguageOpen((current) => !current)}
                type="button"
              >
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
                  <path d="m5 8 6 6" />
                  <path d="m4 14 6-6 2-3" />
                  <path d="M2 5h12" />
                  <path d="M7 2h1" />
                  <path d="m22 22-5-10-5 10" />
                  <path d="M14 18h6" />
                </svg>
              </button>

              {languageOpen ? (
                <div className="absolute end-0 top-14 z-50 grid w-40 gap-2 rounded-2xl border border-cyan-300/25 bg-slate-950/95 p-2 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-xl">
                  {[
                    { code: "fa" as Language, label: "فارسی" },
                    { code: "en" as Language, label: "English" },
                    { code: "ar" as Language, label: "العربية" }
                  ].map((item) => (
                    <button
                      className={`rounded-xl border px-3 py-2 text-start text-xs font-black transition ${
                        language === item.code
                          ? "border-cyan-300/50 bg-gradient-to-r from-cyan-300/20 to-fuchsia-400/15 text-cyan-100"
                          : "border-transparent text-slate-300 hover:border-cyan-300/20 hover:bg-cyan-300/10 hover:text-white"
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

            <Link
              className="grid h-11 w-11 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-xl text-cyan-100 hover:border-cyan-200/60 hover:bg-cyan-300/20"
              href="/dashboard"
              title={text.back}
            >
              ×
            </Link>
          </div>
        </div>

        <div className="mt-8">
          <p className="text-sm font-bold text-cyan-200">
            {language === "fa" ? "ورود امن" : language === "ar" ? "دخول آمن" : "Secure access"}
          </p>
          <h1 className="mt-2 text-3xl font-black text-white">{text.title}</h1>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            {otpSent ? text.codeHint : text.phoneHint}
          </p>
        </div>

        <form className="mt-7 grid gap-5" onSubmit={handleSubmit}>
          {!otpSent ? (
            <label className="grid gap-2 text-sm font-bold text-slate-200">
              {text.phone}
              <input
                autoComplete="tel"
                autoFocus
                className="neon-input min-h-14 w-full rounded-2xl px-4 text-lg tracking-wider outline-none"
                dir="ltr"
                inputMode="numeric"
                maxLength={11}
                onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 11))}
                pattern="[0-9]*"
                placeholder={text.phonePlaceholder}
                type="tel"
                value={phone}
              />
            </label>
          ) : (
            <>
              <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/5 px-4 py-3">
                <p className="text-xs text-slate-400">{text.phone}</p>
                <p className="mt-1 font-black text-cyan-100" dir="ltr">{phone}</p>
              </div>
              <label className="grid gap-2 text-sm font-bold text-slate-200">
                {text.code}
                <input
                  autoComplete="one-time-code"
                  autoFocus
                  className="neon-input min-h-14 w-full rounded-2xl px-4 text-center text-2xl tracking-[0.45em] outline-none"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  pattern="[0-9]*"
                  placeholder={text.codePlaceholder}
                  type="text"
                  value={otpCode}
                />
              </label>
              {generatedOtp ? (
                <div className="rounded-2xl border border-lime-300/20 bg-lime-300/10 px-4 py-3 text-sm font-bold text-lime-100">
                  {text.demoCode}: <span dir="ltr">{generatedOtp}</span>
                </div>
              ) : null}
            </>
          )}

          {error ? <p className="text-sm font-bold text-rose-300">{error}</p> : null}

          <button
            className="neon-button min-h-14 rounded-2xl px-5 font-black text-white disabled:cursor-not-allowed disabled:opacity-60"
            disabled={loading}
            type="submit"
          >
            {loading ? text.sending : otpSent ? text.verify : text.send}
          </button>

          {otpSent ? (
            <button
              className="text-sm font-bold text-cyan-200"
              onClick={() => {
                setOtpSent(false);
                setOtpCode("");
                setGeneratedOtp("");
                setError("");
              }}
              type="button"
            >
              {text.changePhone}
            </button>
          ) : null}
        </form>
      </section>
    </main>
  );
}
