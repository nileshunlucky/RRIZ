import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import Script from "next/script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RRIZ",
  description: "RRIZ is an AI dating assistant apps, helps user imrpove rizz skill",
  icons: {
    icon: "/icon.jpg",
  },
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {/* APP-OPEN FIX */}
        <Script
          id="open-in-chrome"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              const ua = navigator.userAgent || '';
              const isInApp = /Instagram|FBAN|FBAV|Messenger|Twitter|WhatsApp|Telegram/i.test(ua);
              if (isInApp) {
                const url = window.location.href.replace(/^https?:\\/\\//, '');
                window.location = 'intent://' + url + '#Intent;scheme=https;package=com.android.chrome;end';
              }
            `,
          }}
        />

        {/* Razorpay Checkout */}
        <Script
          id="razorpay-checkout"
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />

        {/* Lemon Squeezy Affiliate Tracking */}
        <Script id="lemon-squeezy-affiliate-config" strategy="afterInteractive">
          {`window.lemonSqueezyAffiliateConfig = { store: "richcale" };`}
        </Script>
        <Script
          src="https://lmsqueezy.com/affiliate.js"
          strategy="afterInteractive"
          defer
        />

        <Script id="register-sw" strategy="afterInteractive">
          {`
            if ('serviceWorker' in navigator) {
              navigator.serviceWorker.register('/sw.js').catch(() => {});
            }
          `}
        </Script>

        <Toaster position="bottom-left" richColors />
        {children}
      </body>
    </html>
  );
}