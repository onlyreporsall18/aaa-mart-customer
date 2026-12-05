"use client";

import {
  Bike,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Package,
  Store,
} from "lucide-react";
import {
  getOrderStepIndex,
  normalizeOrderStatus,
  ORDER_TIMELINE_STEPS,
} from "@/lib/orders";
import { cn } from "@/lib/utils";
import { useLanguageStore } from "@/store/useLanguageStore";

const STEP_ICONS = {
  placed: ClipboardCheck,
  confirmed: Store,
  packing: Package,
  out_for_delivery: Bike,
  delivered: CheckCircle2,
} as const;

export function LiveStatusTimeline({
  status,
  orderStatus,
}: {
  status?: string | null;
  orderStatus?: string | null;
}) {
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const canonical = normalizeOrderStatus(status, orderStatus);
  const currentIndex = getOrderStepIndex(canonical);

  return (
    <section
      aria-label="Order progress timeline"
      className="flex flex-col gap-4 rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-extrabold text-[#0F172A]">
          {activeLang === "te" ? "ఆర్డర్ స్థితి" : "Live Order Status"}
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#065F46]">
          <span className="relative flex size-2">
            {canonical !== "delivered" && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
            )}
            <span className="relative inline-flex size-2 rounded-full bg-[#10B981]" />
          </span>
          <span>
            {canonical === "delivered"
              ? activeLang === "te"
                ? "పూర్తయింది"
                : "Completed"
              : activeLang === "te"
                ? "లైవ్ ట్రాకింగ్"
                : "Live Sync"}
          </span>
        </span>
      </div>

      {/* Responsive Timeline: Vertical with crisp steps */}
      <ol className="flex flex-col">
        {ORDER_TIMELINE_STEPS.map((step, index) => {
          const Icon = STEP_ICONS[step.key];
          const isCompleted = index < currentIndex || canonical === "delivered";
          const isCurrent = index === currentIndex && canonical !== "delivered";
          const isLast = index === ORDER_TIMELINE_STEPS.length - 1;

          return (
            <li key={step.key} className="relative flex gap-3.5 pb-5 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-9 bottom-0 left-[17px] w-0.5",
                    isCompleted ? "bg-[#10B981]" : "bg-[#E2E8F0]"
                  )}
                />
              )}

              <div
                className={cn(
                  "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors",
                  isCompleted
                    ? "border-[#10B981] bg-[#10B981] text-[#FFFFFF]"
                    : isCurrent
                      ? "border-[#10B981] bg-[#ECFDF5] text-[#10B981] ring-4 ring-[#ECFDF5]"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]"
                )}
              >
                {isCompleted ? (
                  <Check className="size-4" strokeWidth={2.5} />
                ) : (
                  <Icon className="size-4" strokeWidth={2} />
                )}
              </div>

              <div className="flex min-w-0 flex-col gap-0.5 pt-1">
                <span
                  className={cn(
                    "font-heading text-sm font-bold",
                    isCompleted || isCurrent
                      ? "text-[#0F172A]"
                      : "text-[#64748B]"
                  )}
                >
                  {activeLang === "te" ? step.labelTe : step.labelEn}
                </span>
                <span className="text-xs text-[#64748B]">
                  {activeLang === "te" ? step.descTe : step.descEn}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
