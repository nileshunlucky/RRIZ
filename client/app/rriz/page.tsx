"use client";
import { useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { supabase } from "@/lib/supabaseClient";

const API_URL = "https://rriz.onrender.com/api/rizz";
const GRADIENT = "bg-gradient-to-b from-[#ff0066] to-[#b30042]";

const styles = [
  { id: "hot", label: "Hot 🔥" },
  { id: "spicy", label: "Spicy 🌶️" },
  { id: "romantic", label: "Romantic 💗" },
];

export default function Dashboard() {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [style, setStyle] = useState("romantic");
  const [line, setLine] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const [needUpgrade, setNeedUpgrade] = useState(false);

  function pick(next?: File) {
    if (!next || loading) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(next.type))
      return setError("Upload a PNG, JPG or WEBP image.");
    if (next.size > 5 * 1024 * 1024) return setError("Image must be under 5 MB.");
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(URL.createObjectURL(next));
    setLine("");
    setError("");
  }

  async function generate() {
    if (!file) return;
    setLoading(true);
    setError("");
    setNeedUpgrade(false);
    setCopied(false);
    try {
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) throw new Error("Please log in first.");

      const form = new FormData();
      form.append("image", file);
      form.append("category", style);
      form.append("previous", line);

      const res = await fetch(API_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${auth.session.access_token}` },
        body: form,
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.detail?.code === "NO_CREDITS") {
          setNeedUpgrade(true);
          setCredits(0);
        }
        const message = data.detail?.message ?? data.detail;
        throw new Error(typeof message === "string" ? message : "Upload failed. Try again.");
      }

      setLine(data.line);
      setCredits(data.credits);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(line);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Couldn’t copy. Select the text and copy it.");
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh w-full bg-black text-white antialiased">
        <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-5 py-8">
          <h1 className="flex justify-center">
            <img src="/logo.png" alt="RRIZ" width={2969} height={909} className="h-10 w-auto" />
          </h1>

          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />

          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
            disabled={loading}
            aria-label={preview ? "Change screenshot" : "Upload chat screenshot"}
            className="relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[2rem] bg-white/5 transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#ff0066]"
          >
            {preview ? (
              <img src={preview} alt="Your chat screenshot" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-2">
                <span className="text-4xl font-light text-[#ff0066]">+</span>
                <span className="font-medium">Upload chat screenshot</span>
                <span className="text-sm text-white/50">PNG, JPG or WEBP</span>
              </span>
            )}
            {loading && (
              <motion.span aria-hidden className="absolute inset-0 bg-[#ff0066]/30"
                animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1.4, repeat: Infinity }} />
            )}
          </motion.button>

          <div className="grid grid-cols-3 rounded-full bg-white/5 p-1">
            {styles.map((s) => (
              <button key={s.id} onClick={() => setStyle(s.id)} disabled={loading} aria-pressed={style === s.id}
                className="relative cursor-pointer rounded-full py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#ff0066]">
                {style === s.id && <motion.span layoutId="pill" className={`absolute inset-0 rounded-full ${GRADIENT}`} />}
                <span className="relative">{s.label}</span>
              </button>
            ))}
          </div>

          <button onClick={generate} disabled={!file || loading}
            className="h-14 cursor-pointer rounded-full bg-zinc-900 font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
            {loading ? "Reading the chat…" : line ? "Try another" : "Rizz it!"}
          </button>

          {credits !== null && <p className="text-center text-sm text-white/60">{credits} credits left</p>}

          <AnimatePresence mode="wait">
            {line && !loading && (
              <motion.button key={line} onClick={copy}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className={`cursor-pointer rounded-3xl p-5 text-left transition hover:brightness-110 ${GRADIENT}`}>
                <span className="block text-xl font-semibold leading-snug">{line}</span>
                <span aria-live="polite" className="mt-3 block text-sm text-white/80">
                  {copied ? "Copied ✓" : "Tap to copy"}
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          {error && <p role="alert" className="text-center text-sm text-[#ff6aa8]">{error}</p>}

          {needUpgrade && (
            <a href="/pricing" className={`flex h-12 items-center justify-center rounded-full font-semibold ${GRADIENT}`}>
              Upgrade your plan
            </a>
          )}
        </main>
      </div>
    </MotionConfig>
  );
}