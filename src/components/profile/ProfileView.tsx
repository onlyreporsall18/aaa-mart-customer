"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Globe,
  HelpCircle,
  LogIn,
  LogOut,
  MapPin,
  PackageCheck,
  Phone,
  Plus,
  Save,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  getRecentOrderIds,
  normalizeOrderStatus,
  ORDER_TIMELINE_STEPS,
} from "@/lib/orders";
import { cn, formatCurrency } from "@/lib/utils";
import { useLanguageStore } from "@/store/useLanguageStore";
import type {
  Address,
  Order,
  OrderItemSnapshot,
  Profile,
} from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export function ProfileView() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const activeLang = langHydrated ? language : "en";

  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [addresses, setAddresses] = React.useState<Address[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);

  // New Address Form
  const [showAddForm, setShowAddForm] = React.useState(false);
  const [label, setLabel] = React.useState("Home");
  const [area, setArea] = React.useState("");
  const [pincode, setPincode] = React.useState("533201");
  const [savingAddr, setSavingAddr] = React.useState(false);

  // Profile Name / Phone Form
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function loadProfileAndOrders() {
      try {
        const recentIds = getRecentOrderIds();
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!active) return;

        if (!authUser) {
          setUser(null);
          if (recentIds.length > 0) {
            const { data: guestOrders } = await supabase
              .from("orders")
              .select("*")
              .in("id", recentIds)
              .order("created_at", { ascending: false });
            if (active && guestOrders) {
              setOrders(guestOrders as Order[]);
            }
          }
          setLoading(false);
          return;
        }

        setUser(authUser);

        const [profileRes, addrRes, userOrdersRes, recentOrdersRes] =
          await Promise.all([
            supabase
              .from("profiles")
              .select("*")
              .eq("id", authUser.id)
              .maybeSingle(),
            supabase
              .from("addresses")
              .select("*")
              .eq("user_id", authUser.id)
              .order("created_at", { ascending: false }),
            supabase
              .from("orders")
              .select("*")
              .eq("user_id", authUser.id)
              .order("created_at", { ascending: false })
              .limit(15),
            recentIds.length > 0
              ? supabase
                  .from("orders")
                  .select("*")
                  .in("id", recentIds)
                  .order("created_at", { ascending: false })
              : Promise.resolve({ data: [] }),
          ]);

        if (!active) return;

        const p = profileRes.data as Profile | null;
        setProfile(p);
        setFullName(
          p?.full_name ||
            (authUser.user_metadata?.full_name as string | undefined) ||
            ""
        );
        setPhone(p?.phone || "");
        setAddresses((addrRes.data as Address[]) ?? []);

        const mergedOrders = new Map<string, Order>();
        for (const o of (userOrdersRes.data as Order[]) ?? []) {
          mergedOrders.set(o.id, o);
        }
        for (const o of (recentOrdersRes.data as Order[]) ?? []) {
          mergedOrders.set(o.id, o);
        }
        setOrders(
          Array.from(mergedOrders.values()).sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          )
        );
      } catch {
        // Non-fatal read error
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfileAndOrders();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;

    const cleanName = fullName.trim();
    const cleanPhone = phone.replace(/\D/g, "").slice(0, 10);

    if (cleanName.length < 2) {
      toast.error("Please enter your full name (at least 2 characters).");
      return;
    }

    if (cleanPhone.length > 0 && cleanPhone.length !== 10) {
      toast.error("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSavingProfile(true);
    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: cleanName,
            email: user.email ?? null,
            phone: cleanPhone || null,
          },
          { onConflict: "id" }
        )
        .select("*")
        .maybeSingle();

      if (error) {
        const { data: updatedData, error: updateError } = await supabase
          .from("profiles")
          .update({
            full_name: cleanName,
            phone: cleanPhone || null,
          })
          .eq("id", user.id)
          .select("*")
          .maybeSingle();

        if (updateError) {
          toast.error(updateError.message || "Could not save profile details.");
          setSavingProfile(false);
          return;
        }

        if (updatedData) {
          setProfile(updatedData as Profile);
        }
      } else if (data) {
        setProfile(data as Profile);
      }

      await supabase.auth.updateUser({
        data: { full_name: cleanName },
      });

      setFullName(cleanName);
      setPhone(cleanPhone);
      toast.success("Profile saved successfully!");
    } catch {
      toast.error("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddAddress(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !area.trim()) return;

    setSavingAddr(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("addresses")
        .insert({
          user_id: user.id,
          label: label.trim() || "Home",
          area: area.trim(),
          pincode: pincode.trim() || "533201",
          is_default: addresses.length === 0,
        })
        .select("*")
        .single();

      if (error) {
        toast.error(error.message || "Could not save address.");
      } else if (data) {
        setAddresses((prev) => [data as Address, ...prev]);
        setArea("");
        setShowAddForm(false);
        toast.success("Delivery address saved!");
      }
    } catch {
      toast.error("Network error saving address.");
    } finally {
      setSavingAddr(false);
    }
  }

  async function handleDeleteAddress(addressId: string) {
    if (!user) return;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("addresses")
        .delete()
        .eq("id", addressId)
        .eq("user_id", user.id);

      if (error) {
        toast.error(error.message || "Could not remove address.");
        return;
      }

      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
      toast.success("Address removed");
    } catch {
      toast.error("Could not remove address.");
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setAddresses([]);
    toast.success("Signed out");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8 md:px-6">
        <Skeleton className="h-32 w-full rounded-[24px] bg-[#FFFFFF]" />
        <Skeleton className="h-56 w-full rounded-[24px] bg-[#FFFFFF]" />
        <Skeleton className="h-44 w-full rounded-[24px] bg-[#FFFFFF]" />
      </div>
    );
  }

  const displayName =
    profile?.full_name ||
    fullName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "AAA Mart Customer";
  const initial = displayName[0]?.toUpperCase() ?? "U";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      {/* 1. Top Account Card (Always accessible; inline Sign In card for guests) */}
      {user ? (
        <>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-6">
            <div className="flex items-center gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#059669] to-[#10B981] font-heading text-xl font-bold text-[#FFFFFF]">
                {initial}
              </div>
              <div className="flex flex-col gap-0.5">
                <h1 className="font-heading text-xl font-bold tracking-[-0.025em] text-[#0F172A]">
                  {displayName}
                </h1>
                {user.email && (
                  <span className="text-xs text-[#64748B]">{user.email}</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-[#FFFFFF] px-4 font-heading text-xs font-bold text-[#EF4444] transition-colors hover:bg-[#FEF2F2]"
            >
              <LogOut className="size-4" />
              <span>Sign Out</span>
            </button>
          </section>

          {/* Editable Profile Details */}
          <section className="flex flex-col gap-4 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-6">
            <h2 className="font-heading text-base font-bold tracking-[-0.025em] text-[#0F172A]">
              {activeLang === "te" ? "ప్రొఫైల్ వివరాలు" : "Profile Details"}
            </h2>
            <form
              onSubmit={handleSaveProfile}
              className="grid gap-3.5 sm:grid-cols-2"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="profile-name"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Full Name
                </label>
                <Input
                  id="profile-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F7F9F8]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="profile-phone"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  10-Digit Mobile Number
                </label>
                <Input
                  id="profile-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="98480XXXXX"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F7F9F8]"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="profile-email"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Email Address
                </label>
                <Input
                  id="profile-email"
                  type="email"
                  value={user.email ?? ""}
                  disabled
                  className="h-10 rounded-xl border-[#E2E8F0] bg-slate-100 text-[#64748B]"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B] disabled:opacity-60"
                >
                  <Save className="size-3.5" aria-hidden="true" />
                  <span>{savingProfile ? "Saving..." : "Save Profile"}</span>
                </button>
              </div>
            </form>
          </section>
        </>
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-6">
          <div className="flex items-center gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669]">
              <UserIcon className="size-6" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col gap-0.5">
              <h1 className="font-heading text-lg font-bold tracking-[-0.025em] text-[#0F172A]">
                {activeLang === "te"
                  ? "సైన్ ఇన్ / ఖాతా సృష్టించండి"
                  : "Sign In / Create Account"}
              </h1>
              <p className="text-xs text-[#64748B]">
                Save Amalapuram delivery addresses and sync orders across
                devices.
              </p>
            </div>
          </div>

          <Link
            href="/login?next=/profile"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0F172A] px-5 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
          >
            <LogIn className="size-3.5" />
            <span>Sign In</span>
          </Link>
        </section>
      )}

      {/* 2. My Orders & Live Tracking (Always Visible for Both Signed-In & Guest Recent Orders) */}
      <section className="flex flex-col gap-4 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PackageCheck className="size-4 text-[#10B981]" />
            <h2 className="font-heading text-base font-bold tracking-[-0.025em] text-[#0F172A]">
              {activeLang === "te"
                ? "నా ఆర్డర్లు & లైవ్ ట్రాకింగ్"
                : "My Orders & Live Tracking"}
            </h2>
          </div>

          <Link
            href="/orders"
            className="text-xs font-semibold text-[#059669] hover:underline"
          >
            {activeLang === "te" ? "అన్నీ చూడండి" : "View All"}
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F7F9F8] p-4 text-xs text-[#64748B]">
            <span>No orders placed yet.</span>
            <Link
              href="/categories"
              className="font-heading font-bold text-[#059669] hover:underline"
            >
              Shop Groceries →
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => {
              const canonical = normalizeOrderStatus(
                order.status,
                order.order_status
              );
              const stepMeta =
                ORDER_TIMELINE_STEPS.find((s) => s.key === canonical) ??
                ORDER_TIMELINE_STEPS[0];
              const items = (order.items as OrderItemSnapshot[] | null) ?? [];
              const totalPay = order.to_pay ?? order.total_amount ?? 0;
              const isDelivered = canonical === "delivered";

              return (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-[#F7F9F8] p-3.5"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-xs font-bold text-[#0F172A]">
                        #{order.id}
                      </span>
                      <Badge
                        className={cn(
                          "px-2.5 py-0.5 text-[10px] font-bold",
                          isDelivered
                            ? "bg-slate-200/80 text-[#0F172A]"
                            : "bg-gradient-to-r from-[#059669] to-[#10B981] text-[#FFFFFF]"
                        )}
                      >
                        {activeLang === "te"
                          ? stepMeta.labelTe
                          : stepMeta.labelEn}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" aria-hidden="true" />
                        {new Date(order.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      <span>·</span>
                      <span>
                        {items.length} {items.length === 1 ? "item" : "items"}
                      </span>
                      <span>·</span>
                      <span className="font-heading font-bold text-[#0F172A]">
                        {formatCurrency(totalPay)}
                      </span>
                    </div>
                  </div>

                  <Link
                    href={`/orders/${encodeURIComponent(order.id)}`}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#0F172A] px-4 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
                  >
                    <span>
                      {activeLang === "te" ? "ట్రాక్ చేయండి" : "Track Order"}
                    </span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 3. App Settings: Language Switcher (EN | తెలుగు) */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-6">
        <div className="flex items-center gap-2.5">
          <Globe className="size-4 text-[#10B981]" />
          <div className="flex flex-col">
            <h2 className="font-heading text-sm font-bold text-[#0F172A]">
              {activeLang === "te"
                ? "యాప్ భాష / App Language"
                : "App Language / యాప్ భాష"}
            </h2>
            <span className="text-xs text-[#64748B]">
              Switch product &amp; store labels between English &amp; Telugu
            </span>
          </div>
        </div>

        <div className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F7F9F8] p-0.5">
          <button
            type="button"
            onClick={() => setLanguage("en")}
            className={cn(
              "cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
              activeLang === "en"
                ? "bg-[#0F172A] text-[#FFFFFF]"
                : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLanguage("te")}
            className={cn(
              "cursor-pointer rounded-full px-4 py-1.5 font-telugu text-xs font-bold transition-colors",
              activeLang === "te"
                ? "bg-[#0F172A] text-[#FFFFFF]"
                : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            తెలుగు
          </button>
        </div>
      </section>

      {/* 4. Saved Delivery Addresses */}
      <section className="flex flex-col gap-4 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 text-[#10B981]" />
            <h2 className="font-heading text-base font-bold tracking-[-0.025em] text-[#0F172A]">
              Saved Amalapuram Addresses
            </h2>
          </div>

          {user && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 font-heading text-xs font-bold text-[#FFFFFF]"
            >
              <Plus className="size-3.5" />
              <span>{showAddForm ? "Cancel" : "Add Address"}</span>
            </button>
          )}
        </div>

        {!user ? (
          <p className="text-xs text-[#64748B]">
            Sign in above to save and manage multiple Amalapuram delivery
            addresses.
          </p>
        ) : (
          <>
            {showAddForm && (
              <form
                onSubmit={handleAddAddress}
                className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] p-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="addr-label"
                      className="text-xs font-semibold text-[#0F172A]"
                    >
                      Label (Home / Work)
                    </label>
                    <Input
                      id="addr-label"
                      required
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Home"
                      className="h-10 rounded-xl border-[#E2E8F0] bg-[#FFFFFF]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="addr-pincode"
                      className="text-xs font-semibold text-[#0F172A]"
                    >
                      PIN Code
                    </label>
                    <Input
                      id="addr-pincode"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={pincode}
                      onChange={(e) =>
                        setPincode(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      placeholder="533201"
                      className="h-10 rounded-xl border-[#E2E8F0] bg-[#FFFFFF]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="addr-area"
                    className="text-xs font-semibold text-[#0F172A]"
                  >
                    Door No., Street &amp; Landmark
                  </label>
                  <Input
                    id="addr-area"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. 12-4-8, Clock Tower Road, Near Gandhi Statue"
                    className="h-10 rounded-xl border-[#E2E8F0] bg-[#FFFFFF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingAddr}
                  className="inline-flex h-10 w-fit cursor-pointer items-center justify-center rounded-full bg-[#10B981] px-5 font-heading text-xs font-bold text-[#FFFFFF] hover:bg-[#059669] disabled:opacity-60"
                >
                  {savingAddr ? "Saving..." : "Save Address"}
                </button>
              </form>
            )}

            {addresses.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No saved addresses yet. Add your Amalapuram address for 1-tap
                checkout.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {addresses.map((addr) => (
                  <li
                    key={addr.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-[#F7F9F8] p-3.5"
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-xs font-bold text-[#0F172A]">
                          {addr.label || "Address"}
                        </span>
                        {addr.is_default && (
                          <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#065F46]">
                            Default
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[#0F172A]">
                        {addr.area}
                      </span>
                      {addr.pincode && (
                        <span className="text-[11px] text-[#64748B]">
                          Amalapuram - {addr.pincode}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label="Delete address"
                      className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#EF4444]"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      {/* 5. Help & Support Card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)] sm:p-6">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="size-4 text-[#10B981]" />
          <div className="flex flex-col">
            <h2 className="font-heading text-sm font-bold text-[#0F172A]">
              Help &amp; Support · Amalapuram
            </h2>
            <span className="text-xs text-[#64748B]">
              Daily 6:00 AM – 10:30 PM · Delivery Pin 533201
            </span>
          </div>
        </div>

        <Link
          href="/orders"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-[#F7F9F8] px-4 font-heading text-xs font-bold text-[#0F172A] hover:bg-slate-100"
        >
          <Phone className="size-3.5 text-[#10B981]" />
          <span>Track Order Support</span>
        </Link>
      </section>
    </div>
  );
}
