"use client";

import Link from "next/link";
import { ArrowRight, Percent, Sparkles, Truck } from "lucide-react";
import { useLanguageStore } from "@/store/useLanguageStore";
import { StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";

export function PromoCards() {
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const cards = [
    {
      id: "free-delivery",
      href: "/categories",
      bg: "bg-gradient-to-br from-[#0F766E] to-[#115E59]",
      text: "text-[#FFFFFF]",
      subtitleText: "text-teal-50/90",
      iconBg: "bg-white/15 text-[#FFFFFF] ring-1 ring-white/20",
      icon: Truck,
      tag: activeLang === "te" ? "ఉచిత డెలివరీ" : "ZERO DELIVERY FEE",
      title:
        activeLang === "te"
          ? "₹299 పైబడిన ఆర్డర్లపై ఉచిత డెలివరీ"
          : "Free Delivery on orders above ₹299",
      subtitle:
        activeLang === "te"
          ? "అమలాపురం అంతటా వేగవంతమైన డెలివరీ"
          : "Fast 15-minute doorstep delivery across Amalapuram",
    },
    {
      id: "fresh-deals",
      href: "/categories?sort=discount",
      bg: "bg-gradient-to-br from-[#DC2626] to-[#991B1B]",
      text: "text-[#FFFFFF]",
      subtitleText: "text-red-50/90",
      iconBg: "bg-white/15 text-[#FFFFFF] ring-1 ring-white/20",
      icon: Percent,
      tag: activeLang === "te" ? "నేటి ప్రత్యేక ఆఫర్లు" : "TODAY'S FRESH DEALS",
      title:
        activeLang === "te"
          ? "తాజా వస్తువులపై 20% వరకు తగ్గింపు"
          : "Today's Fresh Deals — Up to 20% Off",
      subtitle:
        activeLang === "te"
          ? "కూరగాయలు, పండ్లు & కిరాణా సామాగ్రి"
          : "Handpicked savings on fruits, veggies & staples",
    },
    {
      id: "aaa-genie",
      href: "/categories?category=genie",
      bg: "bg-gradient-to-br from-[#FDE047] to-[#FACC15]",
      text: "text-[#0F172A]",
      subtitleText: "text-[#0F172A]/80",
      iconBg: "bg-[#0F172A]/10 text-[#0F172A] ring-1 ring-[#0F172A]/10",
      icon: Sparkles,
      tag: activeLang === "te" ? "తక్షణ పికప్" : "RUNNER SERVICE",
      title:
        activeLang === "te"
          ? "AAA జీనీ — అమలాపురంలో పిక్ & డ్రాప్"
          : "AAA Genie — Instant Pick & Drop in Amalapuram",
      subtitle:
        activeLang === "te"
          ? "మందులు, పార్శిల్స్ & స్థానిక అవసరాలు"
          : "Send packages, medicines & local errands instantly",
    },
  ];

  return (
    <section aria-label="Store highlights">
      <StaggerGrid className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <StaggerItem
              key={card.id}
              className="min-w-[270px] snap-start md:min-w-0"
            >
              <Link
                href={card.href}
                className={`group flex h-full flex-col justify-between gap-4 overflow-hidden rounded-[24px] p-6 shadow-[0_6px_24px_rgba(15,23,42,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(15,23,42,0.14)] ${card.bg} ${card.text}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[11px] font-bold tracking-[0.08em] uppercase opacity-90">
                    {card.tag}
                  </span>
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105 ${card.iconBg}`}
                  >
                    <Icon
                      className="size-4"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3 className="font-heading text-base leading-snug font-bold tracking-[-0.025em]">
                    {card.title}
                  </h3>
                  <p className={`text-xs leading-relaxed ${card.subtitleText}`}>
                    {card.subtitle}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <span>
                    {activeLang === "te" ? "ఇప్పుడే చూడండి" : "Explore"}
                  </span>
                  <ArrowRight
                    className="size-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    strokeWidth={2.25}
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </StaggerItem>
          );
        })}
      </StaggerGrid>
    </section>
  );
}
