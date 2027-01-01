"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, ChevronLeft, MessageCircle, Sparkles } from "lucide-react";
import type { Character } from "@/lib/characters";

type Props = { character: Character; open: boolean; onClose: () => void };

export default function ProfileSheet({ character, open, onClose }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "tween", duration: 0.25 }}
          className="fixed inset-0 z-40 overflow-y-auto bg-black text-white"
        >
          <div className="mx-auto max-w-md pb-8">
            {/* Banner */}
            <div className="relative h-40">
              <img src={character.banner} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 to-transparent" />
              <button onClick={onClose} aria-label="Back to chat" className="absolute left-3 top-3 rounded-full bg-black/60 p-2">
                <ChevronLeft className="size-5" />
              </button>
            </div>

            <div className="px-4">
              {/* Profile photo, bottom left of the banner */}
              <div className="relative flex items-end justify-between">
                <img
                  src={character.src}
                  alt={character.name}
                  className="-mt-14 size-28 rounded-full object-cover "
                />
                <button
                  onClick={onClose}
                  className="mb-1 flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d10052] to-[#7a0030] px-5 py-2 text-sm font-bold shadow-[0_0_18px_rgba(255,0,98,0.55)]"
                >
                  <MessageCircle className="size-4" /> Message
                </button>
              </div>

              <h2 className="mt-3 text-2xl font-bold">
                {character.name}, {character.age}
              </h2>
              <p className="flex items-center gap-1 text-sm text-zinc-500">
                <span className="text-white">@{character.slug}</span>
              <BadgeCheck className="size-5 text-[#FF0062]" />
              AI companion
              </p>

              <p className="mt-4 text-sm leading-relaxed">{character.bio}</p>

              <ul className="mt-4 flex flex-wrap gap-2">
                {character.likes.map((like) => (
                  <li key={like} className="rounded-full bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300">
                    {like}
                  </li>
                ))}
              </ul>

              
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}