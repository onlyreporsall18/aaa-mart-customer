import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginView } from "@/components/auth/LoginView";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to AAA Mart with Google or email to manage delivery addresses and track orders live.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-md px-4 py-12">
          <Skeleton className="h-96 w-full rounded-3xl bg-[#FFFFFF]" />
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
