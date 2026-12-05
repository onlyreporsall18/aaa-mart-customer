"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

type AuthMode = "signin" | "signup" | "forgot" | "update_password";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") ?? "/";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const authErrorParam = searchParams.get("error");

  const [mode, setMode] = React.useState<AuthMode>("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(
    authErrorParam === "auth_callback_failed"
      ? "Authentication link expired or invalid. Please sign in with Email & Password."
      : null
  );
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);
  const [needsConfirmationEmail, setNeedsConfirmationEmail] = React.useState<
    string | null
  >(null);

  // Support password recovery links returning to /login
  React.useEffect(() => {
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("update_password");
        setErrorMsg(null);
        setInfoMsg("Enter your new password below to finish resetting your account.");
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleResendConfirmation() {
    if (!needsConfirmationEmail) return;
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: needsConfirmationEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });
      if (error) {
        toast.error(error.message);
      } else {
        toast.success(`Confirmation email resent to ${needsConfirmationEmail}`);
      }
    } catch {
      toast.error("Could not resend confirmation email.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg("Enter your email address to receive a password reset link.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        {
          redirectTo: `${window.location.origin}/login`,
        }
      );

      if (error) {
        setErrorMsg(error.message);
      } else {
        const msg = `Password reset link sent to ${trimmedEmail}. Check your inbox.`;
        setInfoMsg(msg);
        toast.success("Password reset email sent!");
      }
    } catch {
      setErrorMsg("Could not send password reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      toast.success("Password updated! You are signed in.");
      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Could not update password.");
      setLoading(false);
    }
  }

  async function handleEmailAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setNeedsConfirmationEmail(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Please enter both your email address and password.");
      return;
    }

    if (mode === "signup" && fullName.trim().length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          if (error.message.toLowerCase().includes("email not confirmed")) {
            setNeedsConfirmationEmail(trimmedEmail);
            setErrorMsg(
              "Your email is not confirmed yet. Please verify the link in your inbox or resend it below."
            );
          } else {
            setErrorMsg(error.message);
          }
          setLoading(false);
          return;
        }

        if (data.user) {
          // Ensure a profile row exists without overwriting saved edits
          try {
            await supabase.from("profiles").upsert(
              {
                id: data.user.id,
                email: data.user.email ?? trimmedEmail,
                full_name:
                  (data.user.user_metadata?.full_name as string | undefined) ??
                  null,
              },
              { onConflict: "id", ignoreDuplicates: true }
            );
          } catch {
            // Non-fatal if profiles RLS defers creation until Profile edit
          }
        }

        toast.success("Signed in successfully!");
        router.push(safeNext);
        router.refresh();
        return;
      }

      // Sign Up flow
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data.user && data.session) {
        try {
          await supabase.from("profiles").upsert(
            {
              id: data.user.id,
              full_name: fullName.trim(),
              email: trimmedEmail,
            },
            { onConflict: "id" }
          );
        } catch {
          // Non-fatal
        }
        toast.success("Account created and signed in!");
        router.push(safeNext);
        router.refresh();
        return;
      }

      // Email confirmation required by Supabase Auth settings
      setNeedsConfirmationEmail(trimmedEmail);
      setInfoMsg(
        `Confirmation email sent to ${trimmedEmail}. Please click the verification link in your inbox before signing in.`
      );
      toast.success("Account created! Check your email to confirm.");
      setMode("signin");
      setLoading(false);
    } catch {
      setErrorMsg("Authentication failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-10 md:py-16">
      <div className="flex flex-col gap-6 rounded-[28px] border border-slate-100 bg-[#FFFFFF] p-6 shadow-[0_12px_40px_rgba(15,23,42,0.06)] sm:p-8">
        {/* Custom AAA Mart Brand Mark */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#059669] to-[#10B981] text-[#FFFFFF] shadow-sm">
            <svg
              viewBox="0 0 28 28"
              fill="none"
              className="size-6"
              aria-hidden="true"
            >
              <path
                d="M10.2 9.2C10.2 7.1 11.9 5.5 14 5.5C16.1 5.5 17.8 7.1 17.8 9.2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M7.2 10.2H20.8L22 21.3C22.1 22.3 21.3 23.2 20.3 23.2H7.7C6.7 23.2 5.9 22.3 6 21.3L7.2 10.2Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M11.1 19.6L14 12.9L16.9 19.6M12.1 17.6H15.9"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="font-heading text-2xl font-bold tracking-[-0.025em] text-[#0F172A]">
              {mode === "signup"
                ? "Create your account"
                : mode === "forgot"
                  ? "Reset your password"
                  : mode === "update_password"
                    ? "Set new password"
                    : "Sign in to AAA Mart"}
            </h1>
            <p className="text-xs text-[#64748B]">
              15-minute grocery delivery across Amalapuram · 533201
            </p>
          </div>
        </div>

        {/* Clean Sign In / Sign Up Tabs */}
        {(mode === "signin" || mode === "signup") && (
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 rounded-full border border-slate-200/80 bg-[#F7F9F8] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className={cn(
                "h-9 cursor-pointer rounded-full font-heading text-xs font-bold transition-all",
                mode === "signin"
                  ? "bg-[#0F172A] text-[#FFFFFF] shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
              }}
              className={cn(
                "h-9 cursor-pointer rounded-full font-heading text-xs font-bold transition-all",
                mode === "signup"
                  ? "bg-[#0F172A] text-[#FFFFFF] shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              Sign Up
            </button>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-2xl border border-[#EF4444]/25 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
          >
            <span>{errorMsg}</span>
            {needsConfirmationEmail && (
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={loading}
                className="w-fit cursor-pointer font-bold underline hover:opacity-80"
              >
                Resend confirmation email
              </button>
            )}
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-2xl border border-[#10B981]/30 bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-medium text-[#065F46]"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{infoMsg}</span>
          </div>
        )}

        {mode === "forgot" ? (
          <form onSubmit={handleForgotPassword} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reset-email"
                className="text-xs font-semibold text-[#0F172A]"
              >
                Account Email Address
              </label>
              <Input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="done"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 rounded-xl border-[#E2E8F0] bg-[#F7F9F8]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 font-heading text-sm font-bold text-[#FFFFFF] shadow-sm transition-colors hover:bg-[#1E293B] disabled:opacity-60"
            >
              <KeyRound className="size-4" aria-hidden="true" />
              <span>{loading ? "Sending..." : "Send Reset Link"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
              }}
              className="cursor-pointer text-center text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
            >
              Back to Sign In
            </button>
          </form>
        ) : mode === "update_password" ? (
          <form onSubmit={handleUpdatePassword} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="new-password"
                className="text-xs font-semibold text-[#0F172A]"
              >
                New Password
              </label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-11 rounded-xl border-[#E2E8F0] bg-[#F7F9F8] pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A]"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 font-heading text-sm font-bold text-[#FFFFFF] shadow-sm transition-colors hover:bg-[#1E293B] disabled:opacity-60"
            >
              <span>{loading ? "Updating..." : "Update Password"}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleEmailAuth} className="flex flex-col gap-3.5">
            {mode === "signup" && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-fullname"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Full Name
                </label>
                <Input
                  id="auth-fullname"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="h-11 rounded-xl border-[#E2E8F0] bg-[#F7F9F8]"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="auth-email"
                className="text-xs font-semibold text-[#0F172A]"
              >
                Email Address
              </label>
              <Input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 rounded-xl border-[#E2E8F0] bg-[#F7F9F8]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Password
                </label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="cursor-pointer text-xs font-semibold text-[#059669] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <div className="relative">
                <Input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "signin" ? "current-password" : "new-password"
                  }
                  enterKeyHint="done"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-11 rounded-xl border-[#E2E8F0] bg-[#F7F9F8] pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A]"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 font-heading text-sm font-bold text-[#FFFFFF] shadow-sm transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Mail className="size-4" aria-hidden="true" />
              <span>
                {loading
                  ? "Please wait..."
                  : mode === "signin"
                    ? "Sign In"
                    : "Create Account"}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
