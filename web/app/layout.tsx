import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Findora | دستیار هوشمند خرید",
  description: "جست‌وجو، بررسی و مقایسه هوشمند محصولات با Findora."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html dir="rtl" lang="fa">
      <body>{children}</body>
    </html>
  );
}
