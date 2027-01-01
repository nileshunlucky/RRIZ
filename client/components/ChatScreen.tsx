"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, MotionConfig } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Character } from "@/lib/characters";
import ProfileSheet from "@/components/ProfileSheet";
import PricingModal from "@/components/PricingModal";
import { supabase } from "@/lib/supabaseClient"; // match your file path

type Message = { id: number; from: "me" | "her"; text: string; reaction?: string };

const GRADIENT = "bg-gradient-to-b from-[#d10052] to-[#7a0030] shadow-[0_0_14px_rgba(255,0,98,0.45)]";
const API_URL = "https://rriz.onrender.com";

// A private random key for this browser, so only it can load its chats
function getChatKey() {
  let key = localStorage.getItem("rriz_chat_key");
  if (!key) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem("rriz_chat_key", key);
  }
  return key;
}

export default function ChatScreen({ character }: { character: Character }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [showPricing, setShowPricing] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const syncedEmailRef = useRef("");
  const [loadingChat, setLoadingChat] = useState(true);

  // Load the saved chat
  useEffect(() => {
    async function loadHistory() {
      // Shown only when there are no saved messages
      const greeting: Message = { id: 0, from: "her", text: `Hey, I'm ${character.name}. How was your day?` };
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) return setMessages([greeting]); // guest
        const query = new URLSearchParams({
          email: data.session.user.email!,
          character: character.slug,
        });
        const res = await fetch(`${API_URL}/api/history?${query}`, {
          headers: { "x-chat-key": getChatKey() },
        });
        if (!res.ok) throw new Error();
        const saved: { role: string; content: string; reaction?: string }[] = (await res.json()).messages;
        setMessages(
          saved.length
            ? saved.map((m, id) => ({
                id,
                from: m.role === "user" ? "me" : "her",
                text: m.content,
                reaction: m.reaction ?? undefined,
              }))
            : [greeting]
        );
      } catch {
        setMessages([greeting]); // could not load
      } finally {
        setLoadingChat(false);
      }
    }
    loadHistory();
  }, [character.slug, character.name]);
  const [view, setView] = useState<{ height: number; top: number }>();

  // Follow the visible screen, so the input sits right above the mobile keyboard
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setView({ height: vv.height, top: vv.offsetTop });
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  // Keep the latest message visible when the keyboard opens
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [view?.height]);

  // Create the user in your database once
  async function addUser(email: string) {
    if (syncedEmailRef.current === email) return;
    try {
      const form = new FormData();
      form.append("email", email);
      const res = await fetch(`${API_URL}/add-user`, { method: "POST", body: form });
      if (res.ok) syncedEmailRef.current = email;
    } catch (err) {
      console.error("Failed to add user:", err);
    }
  }

  // Sync as soon as a logged-in user opens the chat
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const email = data.session?.user.email;
      if (email) addUser(email);
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || typing || loadingChat) return;

    const next: Message[] = [...messages, { id: messages.length, from: "me", text: value }];
    setMessages(next);
    setText("");
    setError("");
    setTyping(true);

    try {
      const { data: auth } = await supabase.auth.getSession();
      const email = auth.session?.user.email;
      if (!email) {
        // Remember this chat, then send the guest to signup
        document.cookie = `next=/${character.slug}; path=/; max-age=900; samesite=lax`;
        window.location.href = "/signup";
        return;
      }

      await addUser(email); // makes sure the user exists before charging

      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          chat_key: getChatKey(),
          character: character.slug,
          messages: next.slice(-20).map((m) => ({
            role: m.from === "me" ? "user" : "assistant",
            content: m.text,
          })),
        }),
      });
      if (res.status === 402) {
        // Out of credits: show only the popup, and keep the unsent text in the box
        setMessages(messages);
        setText(value);
        setShowPricing(true);
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(typeof body?.detail === "string" ? body.detail : "");
      }
      const data = await res.json();
      setMessages([
        ...messages,
        { ...next[next.length - 1], reaction: data.reaction ?? undefined },
        { id: next.length, from: "her", text: data.reply },
      ]);
    } catch (err) {
      setMessages(messages); // undo, so the user can send again
      setText(value);
      setError((err instanceof Error && err.message) || "Couldn't send. Try again.");
    } finally {
      setTyping(false);
    }
  }

  const avatar = (size: string) => (
    <Avatar className={size}>
      <AvatarImage src={character.src} alt={character.name} className="object-cover" />
      <AvatarFallback className="bg-zinc-800 text-white">{character.name[0]}</AvatarFallback>
    </Avatar>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{ height: view?.height ?? "100dvh", top: view?.top ?? 0 }}
        className="fixed inset-x-0 mx-auto flex max-w-md flex-col overflow-hidden bg-black text-white"
      >
        <header className="flex items-center gap-3 p-3">
          <Link href="/" aria-label="Back">
            <ChevronLeft />
          </Link>
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            aria-label={`View ${character.name}'s profile`}
            className="flex items-center gap-3 text-left"
          >
            {avatar("h-12 w-12 after:hidden")}
            <div>
              <h1 className="text-lg font-semibold leading-tight">{character.name}</h1>
              <p className="text-xs text-zinc-400">{typing ? "typing..." : "AI companion"}</p>
            </div>
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 pt-3">
          
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-end gap-2 ${msg.from === "me" ? "justify-end" : ""}`}
            >
              <div className={`relative max-w-[80%] ${msg.reaction ? "mb-4" : ""}`}>
                <p
                  className={`break-words rounded-3xl px-4 py-3 text-base leading-snug ${
                    msg.from === "me" ? GRADIENT : "bg-zinc-800"
                  }`}
                >
                  {msg.text}
                </p>
                {msg.reaction && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -bottom-3 right-3 rounded-full bg-zinc-700 px-2 py-0.5 text-base"
                  >
                    {msg.reaction}
                  </motion.span>
                )}
              </div>
            </motion.div>
          ))}
          {error && <p role="alert" className="text-center text-xs text-red-400">{error}</p>}
          <div ref={bottomRef} className="h-20" />
        </div>

        <form
          onSubmit={send}
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/90 to-transparent px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center gap-2 rounded-full bg-zinc-900 p-1.5 pl-3">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message..."
              aria-label="Message"
              maxLength={1000}
              enterKeyHint="send"
              className="h-11 text-base md:text-base rounded-full border-0 bg-transparent text-white shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send"
              onMouseDown={(e) => e.preventDefault()} // keeps the keyboard open
              className={`${GRADIENT} size-11 shrink-0 rounded-full text-white`}
            >
              <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className="size-8">
                <path fill="#FFFFFF" d="M27.8 30.6H69.2C73.4 30.6 76 35.1 73.8 38.7L51.3 74.1C49 77.7 43.5 77.1 42.1 73L38.3 56.8C37.8 54.6 38.8 52.3 40.7 51.2L57.7 41.3C58.8 40.7 59.1 39.2 58.4 38.2C57.7 37.2 56.3 36.9 55.2 37.5L37.8 47.6C35.8 48.7 33.3 48.3 31.8 46.5L23.9 37.2C21.2 34 23.5 30.6 27.8 30.6Z" />
              </svg>
            </Button>
          </div>
        </form>

        <ProfileSheet character={character} open={showProfile} onClose={() => setShowProfile(false)} />
        <PricingModal character={character} open={showPricing} onOpenChange={setShowPricing} />
      </div>
    </MotionConfig>
  );
}