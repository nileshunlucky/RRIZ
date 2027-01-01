"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, Check, X } from "lucide-react";
import type { Character } from "@/lib/characters";
import { supabase } from "@/lib/supabaseClient";

type RazorpayInstance = {
  open: () => void;
  on: (event: string, callback: () => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

// Keep these true to what the app does
const FEATURES = [
  "Keep your late night chats going",
  "Sweet, playful and a little flirty",
  "She matches your mood and language",
  "Cute reactions to your messages",
  "Find the girl who fits your vibe",
];

const PLANS = [
  { price: 299 as const, extra: "" },
  { price: 499 as const, extra: "Spend more time with her 💗" },
];

type Status = "idle" | "loading" | "success";

type AuthUser = {
  id?: string;
  email?: string;
  name?: string;
};

type Props = {
  character: Character;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: AuthUser;
  onSubscribed?: (plan: 299 | 499) => void;
};

function formatApiError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const record = data as { detail?: unknown; error?: unknown };

  if (Array.isArray(record.detail)) {
    const msgs = record.detail
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const entry = item as { loc?: unknown[]; msg?: string };
        const field = Array.isArray(entry.loc) ? entry.loc.at(-1) : null;
        return field ? `${String(field)}: ${entry.msg ?? "invalid"}` : entry.msg ?? null;
      })
      .filter((m): m is string => Boolean(m));
    if (msgs.length > 0) return msgs.join(", ");
  }

  if (typeof record.detail === "string") return record.detail;
  if (typeof record.error === "string") return record.error;
  return fallback;
}

export default function PricingModal({
  character,
  open,
  onOpenChange,
  user,
  onSubscribed,
}: Props) {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [activePlan, setActivePlan] = useState<299 | 499 | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  // Close with the Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  // Load current Supabase user and reset modal state when opened
  useEffect(() => {
    if (!open) return;

    setError(null);
    setStatus("idle");
    setActivePlan(null);

    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      setAuthUser({
        id: data.user.id,
        email: data.user.email ?? undefined,
        name:
          (data.user.user_metadata?.full_name as string | undefined) ??
          (data.user.user_metadata?.name as string | undefined),
      });
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const u = session?.user;
      setAuthUser(
        u
          ? {
              id: u.id,
              email: u.email ?? undefined,
              name:
                (u.user_metadata?.full_name as string | undefined) ??
                (u.user_metadata?.name as string | undefined),
            }
          : null
      );
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [open]);

  const handleSubscribe = async (plan: 299 | 499) => {
    const resolvedUser = authUser ?? user;
    const email = resolvedUser?.email?.trim();

    if (!email) {
      setError("Please sign in or add your email before subscribing.");
      return;
    }

    setError(null);
    setActivePlan(plan);
    setStatus("loading");

    try {
      const res = await fetch("https://rriz.onrender.com/api/subscription/create-razorpay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: resolvedUser?.name?.trim() || undefined,
          plan,
          characterId: character.id,
        }),
      });

      const raw = await res.text();
let data: unknown = null;
try {
  data = raw ? JSON.parse(raw) : null;
} catch {
  data = { error: raw || `HTTP ${res.status}` };
}

if (!res.ok) {
  console.error("create-razorpay failed:", res.status, data);
  throw new Error(formatApiError(data, `Request failed (${res.status})`));
}

     

      if (!window.Razorpay) {
        throw new Error("Razorpay checkout is not loaded yet.");
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "RRIZ",
        description: `${character.name} — ₹${plan}/month`,
        prefill: {
          name: data.userName ?? resolvedUser?.name ?? "",
          email: data.userEmail ?? email,
        },
        theme: { color: "#e60058" },
        handler: () => {
          setStatus("success");
          onSubscribed?.(plan);
          setTimeout(() => {
            onOpenChange(false);
          }, 1500);
        },
        modal: {
          ondismiss: () => {
            setStatus((s) => (s === "success" ? s : "idle"));
            setActivePlan(null);
          },
        },
      });

      rzp.on("payment.failed", () => {
        setError("Payment failed. Please try again.");
        setStatus("idle");
        setActivePlan(null);
      });

      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("idle");
      setActivePlan(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onOpenChange(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pricing-title"
            initial={{ scale: 0.9, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-[2rem] bg-[#100508] p-[clamp(1rem,2.4dvh,1.5rem)] text-white"
          >
            {/* Background: blurred photo, dark fade and pink glow */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <img
                src={character.src}
                alt=""
                className="h-3/5 w-full scale-125 object-cover opacity-50 blur-2xl"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#7a0030]/60 via-[#100508]/90 to-[#100508]" />
              <div className="absolute -right-20 top-10 size-56 rounded-full bg-[#ff0062]/35 blur-3xl" />
            </div>

            <div className="relative">
              <button
                type="button"
                autoFocus
                onClick={() => onOpenChange(false)}
                aria-label="Close"
                className="absolute right-0 top-0 z-10 outline-none focus-visible:opacity-60"
              >
                <X />
              </button>

              {/* Stacked photo cards */}
              <div className="relative mx-auto aspect-[11/16] h-[min(19rem,30dvh)]">
                <motion.div
                  initial={{ rotate: 0 }}
                  animate={{ rotate: -6 }}
                  className="absolute inset-0 rounded-3xl bg-pink-300"
                />
                <motion.div
                  initial={{ rotate: 0 }}
                  animate={{ rotate: 6 }}
                  className="absolute inset-0 rounded-3xl bg-[#a8003f]"
                />
                <img
                  src={character.src}
                  alt={character.name}
                  className="relative h-full w-full rounded-3xl object-cover"
                />
              </div>

              <span className="relative -mt-4 inline-flex items-center gap-2 rounded-full bg-[#1c0d11] px-3 py-1.5 text-xs font-bold">
                <BadgeCheck className="size-5 text-[#FF0062]" />
                AI Companion
              </span>

              <h2
                id="pricing-title"
                className="mt-[1.2dvh] text-[clamp(1.25rem,3.4dvh,1.875rem)] font-bold leading-tight text-[#fb7185]"
              >
                Stay a little longer with {character.name} 🫦
              </h2>
              <p className="mt-[1dvh] text-sm text-zinc-400">
                Don’t let the vibe end here.
              </p>

              <ul className="my-[1.4dvh] space-y-[0.7dvh]">
                {FEATURES.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-center gap-2.5 text-[clamp(0.75rem,1.7dvh,0.85rem)] font-medium"
                  >
                    <span className="grid size-4 shrink-0 place-items-center rounded-full bg-[#e2ff8a] text-black">
                      <Check className="size-2.5" strokeWidth={4} />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-[1.4dvh]">
                {PLANS.map(({ price, extra }) => {
                  const isThisLoading = status === "loading" && activePlan === price;
                  const isThisSuccess = status === "success" && activePlan === price;

                  return (
                    <motion.button
                      key={price}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      disabled={status !== "idle"}
                      onClick={() => handleSubscribe(price)}
                      className={`flex h-[clamp(3rem,7dvh,3.75rem)] w-full items-center justify-between gap-3 rounded-2xl px-5 text-left outline-none transition-opacity focus-visible:brightness-125 disabled:opacity-70 ${
                        extra
                          ? "bg-gradient-to-r from-[#d10052] to-[#7a0030] shadow-[0_0_24px_rgba(255,0,98,0.65)]"
                          : "bg-gradient-to-r from-black to-zinc-900"
                      }`}
                    >
                      <span className="text-2xl font-bold">
                        {isThisLoading ? (
                          "Processing..."
                        ) : isThisSuccess ? (
                          "Subscribed"
                        ) : (
                          <>
                            ₹{price}
                            <span className="text-sm font-medium">/m</span>
                          </>
                        )}
                      </span>
                      {extra && (
                        <span className="text-right text-xs font-semibold leading-tight">
                          {extra}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-3 text-center text-xs font-medium text-rose-300"
                >
                  {error}
                </p>
              )}
              {status === "success" && (
                <p
                  role="status"
                  className="mt-3 text-center text-xs font-medium text-emerald-300"
                >
                  Subscription active! Unlocking chats...
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}