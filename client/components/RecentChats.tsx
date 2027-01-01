"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Trash2 } from "lucide-react";
import { characters } from "@/lib/characters";

const API_URL = "https://rriz.onrender.com"; // use your Render URL when you deploy

type Chat = { character: string; role: string; content: string; time: string };

// "now", "5m", "3h", "2d" like Instagram
function ago(time: string) {
  const mins = Math.floor((Date.now() - new Date(time).getTime()) / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h`;
  return `${Math.floor(mins / 1440)}d`;
}

// Swipe left to show the delete button
function ChatRow({ chat, onDelete }: { chat: Chat; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const swiped = useRef(false);
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-40, 0], [1, 0]);
  const girl = characters.find((c) => c.slug === chat.character);
  if (!girl) return null;

  return (
    <motion.li layout exit={{ opacity: 0, x: -80 }} className="relative">
      <motion.button
        type="button"
        style={{ opacity }}
        onClick={onDelete}
        aria-label={`Delete chat with ${girl.name}`}
        className="absolute inset-y-0 right-0 flex w-20 flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#d10052] to-[#7a0030] text-xs font-semibold text-white"
      >
        <Trash2 className="size-5" />
      </motion.button>

      <motion.div
        drag="x"
        style={{ x }}
        dragConstraints={{ left: -88, right: 0 }}
        dragElastic={0.05}
        animate={{ x: open ? -88 : 0 }}
        onPointerDown={() => (swiped.current = false)}
        onDragStart={() => (swiped.current = true)}
        onDragEnd={(_, info) => {
          const show = open ? info.offset.x < 30 : info.offset.x < -40;
          setOpen(show);
          if (show === open) animate(x, show ? -88 : 0); // snap back
        }}
      >
        <Link
          href={`/${girl.slug}`}
          draggable={false}
          onClick={(e) => {
            // a swipe or an open row should not open the chat
            if (swiped.current || open) e.preventDefault();
            if (open && !swiped.current) setOpen(false);
          }}
          className="flex select-none items-center gap-3 rounded-2xl bg-gradient-to-r from-black to-zinc-900 p-3 text-white"
        >
          <img src={girl.src} alt="" draggable={false} className="size-14 shrink-0 rounded-full object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{girl.name}</p>
            <div className="flex gap-1 text-sm text-zinc-400">
              <p className="truncate">
                {chat.role === "user" && "You: "}
                {chat.content}
              </p>
              <span className="shrink-0">· {ago(chat.time)}</span>
            </div>
          </div>
        </Link>
      </motion.div>
    </motion.li>
  );
}

export default function RecentChats({ email }: { email: string | null }) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [target, setTarget] = useState<string | null>(null); // chat waiting for confirm
  const [error, setError] = useState("");

  useEffect(() => {
    setChats([]);
    const key = localStorage.getItem("rriz_chat_key"); // made by the chat screen
    if (!email || !key) return;

    let active = true;
    fetch(`${API_URL}/api/chats?${new URLSearchParams({ email })}`, {
      headers: { "x-chat-key": key },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => active && data && setChats(data.chats))
      .catch(() => {}); // no list if it fails

    return () => {
      active = false;
    };
  }, [email]);

  async function deleteChat() {
    if (!target || !email) return;
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/chats/${target}?${new URLSearchParams({ email })}`, {
        method: "DELETE",
        headers: { "x-chat-key": localStorage.getItem("rriz_chat_key") ?? "" },
      });
      if (!res.ok) throw new Error();
      setChats((list) => list.filter((c) => c.character !== target));
      setTarget(null);
    } catch {
      setError("Couldn't delete. Try again.");
    }
  }

  if (!chats.length) return null;

  return (
    <section className="px-2">
      <h2 className="mb-3 px-1 text-lg font-bold">Messages</h2>
      <ul className="flex flex-col gap-3">
        <AnimatePresence>
          {chats.map((chat) => (
            <ChatRow
              key={chat.character}
              chat={chat}
              onDelete={() => {
                setError("");
                setTarget(chat.character);
              }}
            />
          ))}
        </AnimatePresence>
      </ul>

      {/* Confirm sheet */}
      <AnimatePresence>
        {target && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTarget(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Delete chat"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-zinc-900 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-white"
            >
              <p className="text-lg font-bold">Delete chat?</p>
              <p className="mt-1 text-sm text-zinc-400">All messages will be removed for good.</p>
              {error && <p role="alert" className="mt-2 text-xs text-red-400">{error}</p>}
              <button
                type="button"
                onClick={deleteChat}
                className="mt-4 w-full rounded-full bg-gradient-to-r from-[#d10052] to-[#7a0030] py-3 font-bold"
              >
                Delete
              </button>
              <button type="button" onClick={() => setTarget(null)} className="mt-2 w-full py-3 font-semibold">
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}