"use client";
import { useState } from "react";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";

const GRADIENT = "bg-gradient-to-b from-[#ff0066] to-[#b30042]";

const demos = [
  {
    id: "hot", label: "Hot 🔥",
    chat: [
      { me: false, text: "what do you think of this dress? 👗" },
      { me: true, text: "wait, send that again" },
      { me: false, text: "why? 😂" },
    ],
    rizz: "Because I forgot how to type the first time 🔥",
  },
  {
    id: "spicy", label: "Spicy 🌶️",
    chat: [
      { me: false, text: "you’re so annoying 🙄" },
      { me: true, text: "and yet you texted first" },
      { me: false, text: "don’t get used to it" },
    ],
    rizz: "Too late. I’ve already started expecting it 😏",
  },
  {
    id: "romantic", label: "Romantic 💗",
    chat: [
      { me: false, text: "had such a long day 😩" },
      { me: true, text: "aww, what happened?" },
      { me: false, text: "just work. wish you were here" },
    ],
    rizz: "Save me a spot. I’m bringing food and the longest hug 💗",
  },
];

export default function Lobby() {
  const [demo, setDemo] = useState(demos[2]);
  const rizzDelay = demo.chat.length * 0.6 + 0.4;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh w-full bg-black text-white antialiased">
        <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-5 py-8">
          <h1 className="flex justify-center">
            <img src="/logo.png" alt="RRIZ" width={2969} height={909} className="h-10 w-auto" />
          </h1>

          <div className="flex h-[26rem] flex-col rounded-[2rem] bg-white/5 p-4">
            <div className="flex items-center gap-3 pb-3">
            
              <span className={`shrink-0 rounded-full p-[2px] ${GRADIENT}`}>
  <img
    className="h-12 w-12 rounded-full border-2 border-black object-cover"
    src="https://i.pinimg.com/736x/44/9d/9e/449d9e378f86c65ee4ff6f3ba2283ed9.jpg"
    alt="babe"
  />
</span>
              <span className="font-semibold">Babe 💗</span>
            </div>

            {/* key restarts the animation when the style changes */}
            <div key={demo.id} className="flex flex-1 flex-col justify-end gap-2">
              {demo.chat.map((m, i) => (
                <motion.p key={i}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.6 }}
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    m.me ? "self-end rounded-br-sm bg-white/20" : "self-start rounded-bl-sm bg-white/10"
                  }`}>
                  {m.text}
                </motion.p>
              ))}
              <motion.p
                initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: rizzDelay, type: "spring", bounce: 0.5 }}
                className={`max-w-[85%] origin-bottom-right self-end rounded-2xl rounded-br-sm px-4 py-3 font-semibold ${GRADIENT}`}>
                {demo.rizz}
              </motion.p>
            </div>
          </div>

          <div className="grid grid-cols-3 rounded-full bg-white/5 p-1">
            {demos.map((d) => (
              <button key={d.id} onClick={() => setDemo(d)} aria-pressed={demo.id === d.id}
                className="relative cursor-pointer rounded-full py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#ff0066]">
                {demo.id === d.id && <motion.span layoutId="pill" className={`absolute inset-0 rounded-full ${GRADIENT}`} />}
                <span className="relative">{d.label}</span>
              </button>
            ))}
          </div>

          <Link href="/dashboard"
            className={`flex h-14 items-center justify-center rounded-full font-semibold transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white ${GRADIENT}`}>
            Sign up to rizz
          </Link>
        </main>
      </div>
    </MotionConfig>
  );
}