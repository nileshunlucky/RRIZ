"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

const SECTIONS = [
  ["Acceptance of Terms",
    "By accessing or using RRIZ, you agree to these Terms & Conditions. If you do not agree, please stop using the app."],
  ["Age Requirement",
    "RRIZ is only for people aged 18 or older. We may close any account that we believe belongs to someone under 18."],
  ["What RRIZ Is",
    "RRIZ is an AI chat app that helps you practise conversation, flirting and dating skills (your rizz). Every character is a fictional AI, not a real person. Replies can be wrong or inappropriate, and practising here does not guarantee any result in real dating."],
  ["Not Professional Advice",
    "RRIZ is not therapy, counselling or medical advice. If you are in danger or thinking about harming yourself, contact local emergency services or someone you trust right away."],
  ["Acceptable Use",
    "Do not use RRIZ for illegal content, sexual content involving minors, harassment, threats, or impersonating real people. Do not share other people’s private information, attack or reverse engineer the service, or try to get free credits through fake accounts. Breaking these rules may end your account."],
  ["Your Chats and Data",
    "We store your email, credit balance and chat messages to run the app. Messages are sent to our AI provider (OpenAI) to create replies, and we use Supabase for login. We do not sell your data. Please do not share sensitive information such as passwords or bank details in chats. You can delete a chat from your Messages list."],
  ["Credits and Payments",
    "Each message uses credits. Paid plans, their price and what they include are shown before you buy. If a plan renews automatically, we will say so at checkout and you can cancel before the next renewal. Payments are non-refundable once credits are used, except where the law gives you a right to a refund."],
  ["Availability and Liability",
    "RRIZ is provided as is. It may be slow, unavailable or changed at any time. To the extent the law allows, we are not liable for decisions you make or losses you suffer because of AI replies or use of the app."],
  ["Changes to These Terms",
    "We may update these terms. The date above shows the latest version, and continuing to use RRIZ means you accept it."],
  ["Contact",
    "Questions about these terms or your data? Email support@your-domain.com."],
];

export default function TermsPage() {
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
          <h1 className="text-3xl font-bold">Terms & Conditions</h1>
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