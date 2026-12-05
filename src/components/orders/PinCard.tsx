"use client";

import { KeyRound } from "lucide-react";
import { useLanguageStore } from "@/store/useLanguageStore";

export function PinCard({ pin }: { pin: string }) {
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const digits = pin.trim().split("");

  return (
    <section
      aria-label="Delivery verification PIN"
      className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-[#10B981] bg-[#ECFDF5] p-5"
    >
      <div className="flex items-center gap-2 text-[#065F46]">
        <KeyRound className="size-4 shrink-0" strokeWidth={2} />
        <h2 className="font-heading text-xs font-extrabold tracking-wide uppercase">
          {activeLang === "te"
            ? "డెలివరీ ధృవీకరణ PIN"
            : "4-Digit Delivery Verification PIN"}
        </h2>
      </div>

      <p className="text-xs leading-relaxed text-[#065F46]">
        {activeLang === "te"
          ? "ఆర్డర్ డెలివరీ సమయంలో మీ AAA రైడర్‌కు ఈ PIN చెప్పండి:"
          : "Share this PIN with your AAA Rider upon delivery to verify handover:"}
      </p>

      <div className="flex items-center gap-2.5 pt-0.5">
        {digits.map((digit, idx) => (
          <span
            key={idx}
            className="flex size-12 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#FFFFFF] font-heading text-2xl font-extrabold text-[#0F172A]"
          >
            {digit}
          </span>
        ))}
      </div>
    </section>
  );
}
