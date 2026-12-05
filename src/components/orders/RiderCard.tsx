"use client";

import { Bike, MessageCircle, Phone } from "lucide-react";
import type { Profile } from "@/types/database";

export function RiderCard({
  runnerId,
  riderProfile,
}: {
  runnerId: string;
  riderProfile: Profile | null;
}) {
  const riderName = riderProfile?.full_name || "AAA Delivery Partner";
  const rawPhone = riderProfile?.phone?.replace(/\D/g, "") ?? "";
  const formattedWa =
    rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;

  return (
    <section
      aria-label="Assigned delivery rider"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5"
    >
      <div className="flex items-center gap-3.5">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#10B981]">
          <Bike className="size-6" strokeWidth={1.75} />
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-bold tracking-wide text-[#10B981] uppercase">
            Rider Assigned
          </span>
          <span className="font-heading text-sm font-extrabold text-[#0F172A]">
            {riderName}
          </span>
          <span className="text-xs text-[#64748B]">
            {rawPhone ? `+91 ${rawPhone.slice(-10)}` : `ID: ${runnerId.slice(0, 8)}`}
          </span>
        </div>
      </div>

      {rawPhone && (
        <div className="flex items-center gap-2">
          <a
            href={`tel:${rawPhone}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
          >
            <Phone className="size-3.5" />
            <span>Call Rider</span>
          </a>
          <a
            href={`https://wa.me/${formattedWa}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#ECFDF5] px-4 font-heading text-xs font-bold text-[#065F46] transition-colors hover:bg-[#D1FAE5]"
          >
            <MessageCircle className="size-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      )}
    </section>
  );
}
