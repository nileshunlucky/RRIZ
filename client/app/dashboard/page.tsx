"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { characters } from "@/lib/characters";
import { supabase } from "@/lib/supabaseClient";
import RecentChats from "@/components/RecentChats";
const GRADIENT =
  "bg-gradient-to-b from-[#d10052] to-[#7a0030] shadow-[0_0_14px_rgba(255,0,98,0.45)]";

// Replace with your own files in /public
const banners = [
  { src: "/aanya-banner.jpg", title: "I'm here to make you smile", slug: "aanya" },
  { src: "/mia-banner.webp", title: "Meet your AI girlfriend", slug: "mia" },
  { src: "/zara-banner.jpg", title: "Chat any time, day or night", slug: "zara" },
  { src: "/elena-banner.jpg", title: "New characters every week", slug: "elena" },
];

function BannerSlider({ email }: { email: string | null }) {
  const [index, setIndex] = useState(0);
  const syncedEmailRef = useRef<string | null>(null);

  useEffect(() => {
    if (!email || syncedEmailRef.current === email) return;

    const addUserToBackend = async () => {
      try {
        const form = new FormData();
        form.append("email", email);
        const res = await fetch("https://rriz.onrender.com/add-user", {
          method: "POST",
          body: form,
        });
        if (res.ok) {
          syncedEmailRef.current = email;
        }
      } catch (err) {
        console.error("Failed to add user:", err);
      }
    };

    addUserToBackend();
  }, [email]);

  // Restarts after every change, so a tapped slide gets its full time
  useEffect(() => {
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % banners.length),
      4000
    );
    return () => clearTimeout(timer);
  }, [index]);

  const banner = banners[index];

  return (
    <section className="relative aspect-[16/9] overflow-hidden bg-zinc-900">
      <AnimatePresence initial={false}>
        <motion.div
          key={banner.src}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          <img
            src={banner.src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
          <div className="absolute inset-x-4 bottom-8 flex items-end justify-between gap-3">
            <h2 className="text-lg font-bold leading-tight">{banner.title}</h2>
            <Button
              asChild
              className={`${GRADIENT} shrink-0 rounded-full text-white hover:brightness-110`}
            >
              <Link href={`/${banner.slug}`}>Chat now</Link>
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
        {banners.map((b, i) => (
          <button
            key={b.src}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show banner ${i + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? `w-6 ${GRADIENT}` : "w-3 bg-white/40"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setEmail(data.user?.email ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setEmail(session?.user?.email ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-screen bg-black text-white">
        {/* Hot pink glow, top only */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#2a0010] via-[#6b0029] to-black" />
          <div className="absolute -right-24 top-20 size-64 rounded-full bg-[#ff0062]/40 blur-3xl" />
        </div>

        <header className="flex h-16 items-center justify-center">
          <img src="/logo.png" alt="RRIZ" className="h-8 w-auto" />
        </header>

        <main className="mx-auto max-w-md space-y-4">
          <BannerSlider email={email} />
          <RecentChats email={email} />

          <section className="grid grid-cols-2 gap-2 p-2">
            {characters.map((girl) => (
              <motion.div
                key={girl.name}
                whileTap={{ scale: 0.96 }}
                whileHover={{ y: -4 }}
              >
                <Card className="relative aspect-[3/4] overflow-hidden rounded-[1rem] border-0 bg-zinc-900 p-0 ring-0">
                  <Link
                    href={`/${girl.slug}`}
                    className="absolute inset-0"
                    aria-label={`Chat with ${girl.name}`}
                  >
                    <img
                      src={girl.src}
                      alt={girl.name}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-4 pt-10 text-base font-semibold text-white">
                      {girl.name}
                    </span>
                  </Link>
                </Card>
              </motion.div>
            ))}
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}