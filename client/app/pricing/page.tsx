"use client";

import React, { useState } from "react";
import Script from "next/script";
import { motion, useReducedMotion } from "framer-motion";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

type RazorpayInstance = {
  open: () => void;
  on: (event: string, callback: () => void) => void;
};

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

// Update with your RRIZ backend endpoint
const API_URL = "http://127.0.0.1:8000/api/subscription/create-razorpay";

const features = [
  "Upload your chat screenshots image",
  "Instant rizz words & replies (real vibe)",
  "Multiple tones (flirty, hot, spicy, romantic)",
  "Opening lines for dating profiles",
  "Priority access to upcomming new feautres",
  "Exclusive support",
];

// Hot pink gradient inspired by the RRIZ logo
const pinkHeaderGradient = [
  "radial-gradient(85% 70% at 50% 0%, #ff3385 0%, rgba(255,51,133,0) 75%)",
  "radial-gradient(60% 50% at 100% 0%, #ff0062 0%, rgba(255,0,98,0) 70%)",
  "linear-gradient(180deg, #ff0062 0%, #d40050 55%, #a3003c 100%)",
].join(", ");

type Status = "idle" | "loading" | "success";

const Page = () => {
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const handleSubscribe = async () => {
    // Read email (and optional name) from the URL: ?email=nilesh@gmail.com
    const params = new URLSearchParams(window.location.search);
    const email = params.get("email")?.trim();
    const name = params.get("name")?.trim() || undefined;

    if (!email) {
      setError("Email missing in the URL. Use ?email=you@example.com");
      return;
    }

    setError(null);
    setStatus("loading");

    try {
      // 1. Create the subscription on the backend
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ?? "Could not start checkout.");

      // 2. Open Razorpay Checkout with the subscription
      const rzp = new window.Razorpay({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "RRIZ",
        description: "Starter Plan",
        prefill: { name: data.userName ?? "", email: data.userEmail },
        theme: { color: "#e60058" },
        handler: () => {
          setStatus("success");
          setTimeout(() => {
            // Update with your RRIZ dashboard URL
            window.location.href = "https://richacle.com/dashboard";
          }, 3000);
        },
        modal: {
          ondismiss: () => setStatus((s) => (s === "success" ? s : "idle")),
        },
      });

      rzp.on("payment.failed", () => {
        setError("Payment failed. Please try again.");
        setStatus("idle");
      });

      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("idle");
    }
  };

  const buttonLabel =
    status === "loading"
      ? "Processing..."
      : status === "success"
        ? "Payment successful"
        : "Subscribe Now";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,#4a0422_0%,#0f0208_55%,#000000_100%)] p-4 font-sans antialiased sm:p-6">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
      />

      <motion.section
        initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        aria-labelledby="plan-starter"
        className="w-full max-w-[330px] rounded-[28px] border border-pink-200/80 bg-gradient-to-b from-pink-100 via-white to-pink-50 p-1.5 shadow-[0_30px_90px_-15px_rgba(255,0,98,0.35),0_0_40px_-10px_rgba(255,0,98,0.2)] sm:max-w-[480px] sm:rounded-[40px] sm:p-2.5"
      >
        {/* Hot pink gradient header */}
        <div
          className="rounded-[22px] px-5 pb-5 pt-5 shadow-inner sm:rounded-[32px] sm:px-9 sm:pb-9 sm:pt-8"
          style={{ background: pinkHeaderGradient }}
        >
          {/* Top row: Plan Name */}
          <div className="flex items-center justify-between gap-2">
            <h2
              id="plan-starter"
              className="text-base font-semibold tracking-tight text-white sm:text-[26px]"
            >
              Starter
            </h2>
          </div>

          {/* Pricing Display: ₹99.99/weekly */}
          <div className="mt-5 sm:mt-8">
            <div className="mt-1 flex items-end gap-1 sm:gap-1.5">
              <span className="text-[44px] font-extrabold leading-none tracking-tight text-white sm:text-[80px]">
                ₹99
              </span>
              <span className="mb-1 text-xs font-semibold text-pink-100 sm:mb-2 sm:text-lg">
                .99/weekly
              </span>
            </div>
          </div>

          <p className="mt-3 max-w-[18em] text-[13px] leading-snug text-pink-100 sm:mt-4 sm:text-[20px]">
            Upload any image and get the best rizz words instantly.
          </p>

          <motion.div
            className="mt-5 sm:mt-8"
            whileHover={reduce ? undefined : { scale: 1.015 }}
            whileTap={reduce ? undefined : { scale: 0.98 }}
          >
            <Button
              size="lg"
              onClick={handleSubscribe}
              disabled={status !== "idle"}
              className="h-11 w-full rounded-full bg-white text-sm font-semibold text-[#c8004a] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.35)] transition-colors hover:bg-pink-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#c8004a] disabled:opacity-70 sm:h-16 sm:text-lg"
            >
              {buttonLabel}
            </Button>
          </motion.div>

          {error && (
            <p
              role="alert"
              className="mt-3 text-center text-xs font-medium text-white sm:text-sm"
            >
              {error}
            </p>
          )}
          {status === "success" && (
            <p
              role="status"
              className="mt-3 text-center text-xs font-medium text-pink-100 sm:text-sm"
            >
              Redirecting to your dashboard...
            </p>
          )}
        </div>

        {/* Features */}
        <ul className="space-y-3.5 px-4 pb-5 pt-5 sm:space-y-5 sm:px-9 sm:pb-9 sm:pt-8">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-3 sm:gap-4">
              <CircleCheck
                className="size-[18px] shrink-0 text-[#e60058] sm:size-6"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="text-[13px] font-medium leading-tight text-zinc-700 sm:text-lg">
                {feature}
              </span>
            </li>
          ))}
        </ul>
      </motion.section>
    </main>
  );
};

export default Page;