"use client";

import { FormEvent, useState } from "react";
import { Mail } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import Link from "next/link";

const FIELD =
  "flex items-center gap-3 rounded-full bg-white/10 px-5 py-3.5 transition focus-within:bg-white/15 focus-within:shadow-[0_0_18px_rgba(255,0,98,0.45)]";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setMessage("");
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      setMessage("Check your email for the magic link 💌");
    } catch (err: any) {
      console.error("Signup error:", err);
      setMessage(err.message || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const signUpWithGoogle = async () => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      // Supabase will redirect to Google
    } catch (err: any) {
      console.error("Google signup error:", err);
      setMessage("Google sign up failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col overflow-hidden bg-black text-white">
      {/* Hot pink glow, top only */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem]">
        <div className="absolute inset-0 bg-gradient-to-b from-[#2a0010] via-[#6b0029] to-black" />
        <div className="absolute -right-24 top-20 size-64 rounded-full bg-[#ff0062]/40 blur-3xl" />
      </div>

      <header className="flex w-full items-center justify-center px-6 py-6">
        <Link href="/">
          <img className="h-7 md:h-9" src="/logo.png" alt="RRIZ" />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-16">
        <div className="w-full max-w-sm">
          <h1 className="text-center text-3xl font-bold">Create your account</h1>
          <p className="mb-8 mt-2 text-center text-sm text-white/60">Sign up to start chatting</p>

          <button
            type="button"
            onClick={signUpWithGoogle}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-full bg-white py-3.5 font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-50"
          >
            <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Sign up with Google
          </button>

          <p className="my-6 text-center text-sm text-white/40">or</p>

          <form onSubmit={handleSignup} className="space-y-3">
            <label className={FIELD}>
              <Mail size={18} className="text-white" />
              <input
                type="email"
                required
                aria-label="Email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-white outline-none placeholder:text-white/40"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-[#d10052] to-[#7a0030] py-3.5 font-bold shadow-[0_0_24px_rgba(255,0,98,0.65)] transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Please wait..." : "Get Registration Link"}
            </button>
          </form>

          {message && <p role="status" className="mt-4 text-center text-sm">{message}</p>}

          <p className="mt-5 text-center text-xs leading-relaxed text-white/50">
            By proceeding, you confirm you are 18 or older and agree to RRIZ{" "}
            <Link href="/terms" className="text-white underline">Terms of Service</Link> and{" "}
            <Link href="/policy" className="text-white underline">Privacy Policy</Link>.
          </p>

          <p className="mt-4 text-center text-sm text-white/60">
            Have an account?{" "}
            <Link href="/login" className="font-semibold text-white hover:underline">Log in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}