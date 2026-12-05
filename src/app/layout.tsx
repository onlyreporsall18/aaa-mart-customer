import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Anek_Telugu, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { MotionProvider } from "@/components/ui/MotionPrimitives";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const anekTelugu = Anek_Telugu({
  variable: "--font-anek-telugu",
  subsets: ["telugu", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AAA Mart — Fresh Groceries Delivered in Minutes | Amalapuram",
    template: "%s | AAA Mart",
  },
  description:
    "Shop 1,200+ fresh vegetables, fruits, dairy, rice, and daily essentials in Amalapuram with 15-minute doorstep delivery and Cash on Delivery.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${anekTelugu.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-[#F7F9F8] font-sans text-[#0F172A]">
        <MotionProvider>
          <Suspense fallback={<div className="h-14 border-b border-slate-100 bg-white" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-12">
            {children}
          </main>
          <Suspense fallback={null}>
            <MobileBottomNav />
          </Suspense>
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: "#FFFFFF",
                color: "#0F172A",
                border: "1px solid #E2E8F0",
              },
            }}
          />
        </MotionProvider>
      </body>
    </html>
  );
}
