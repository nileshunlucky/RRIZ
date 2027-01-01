"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

const SECTIONS = [
  ["What We Collect",
    "Your email and login details through Supabase, your credit balance, your chat messages and reactions, and basic technical logs. A random key and a short-lived cookie are stored in your browser so your chats load and you return to the right page after signing in."],
  ["How We Use It",
    "To log you in, show your chat history, create AI replies, manage credits and keep the app safe."],
  ["Who Processes It",
    "Your messages are sent to OpenAI to create replies. Supabase handles login, and our hosting and database providers store the data needed to run RRIZ. Payments are handled by a payment provider. We do not sell your data."],
  ["Your Choices",
    "You can delete a chat from your Messages list, which removes those messages from our database. To delete your account or ask for a copy of your data, email us."],
  ["Safety of Your Data",
    "We take reasonable steps to protect your data, but no online service is completely secure. Please do not share passwords, bank details or other sensitive information in chats."],
  ["Age",
    "RRIZ is only for people aged 18 or older. We delete accounts that we learn belong to someone under 18."],
  ["Refund Policy",
    "Payments are non-refundable once credits are used, except where the law gives you a right to a refund. If you were charged twice or paid and received no credits, email us and we will check it."],
  ["General Rules",
    "Accounts are personal and cannot be shared or transferred. RRIZ characters are AI, not real people, and using the app does not guarantee any dating result."],
  ["Changes and Contact",
    "We may update this policy, and the date above shows the latest version. Questions? Email support@your-domain.com."],
];

export default function PolicyPage() {
  const router = useRouter();

  return (
    <div className="relative isolate flex min-h-screen w-full justify-center bg-black px-5 py-10 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-gradient-to-b from-[#6b0029] to-black"
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl space-y-8"
      >
        <button onClick={() => router.back()} className="flex items-center text-white/70 hover:text-white">
          <ArrowLeft className="mr-2 size-5" />
          Back
        </button>

        <div>
          <h1 className="text-3xl font-bold">Privacy & Refund Policy</h1>
          <p className="mt-1 text-sm text-white/50">
            RRIZ · AI dating and rizz skills · Last updated 1 January 2027
          </p>
        </div>

        {SECTIONS.map(([title, text], i) => (
          <section key={title} className="space-y-2">
            <h2 className="text-lg font-semibold">
              {i + 1}. {title}
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">{text}</p>
          </section>
        ))}
      </motion.div>
    </div>
  );
}