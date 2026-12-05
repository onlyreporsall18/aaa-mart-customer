"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Eye,
  EyeOff,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  checkoutSchema,
  type CheckoutFormValues,
  generateDeliveryPin,
  generateOrderId,
  saveRecentOrderId,
} from "@/lib/orders";
import { cn, formatCurrency } from "@/lib/utils";
import {
  computeCartTotals,
  FREE_DELIVERY_THRESHOLD,
  useCartStore,
} from "@/store/useCartStore";
import { getLocalizedText, useLanguageStore } from "@/store/useLanguageStore";
import type {
  Address,
  Coupon,
  OrderItemSnapshot,
  Profile,
} from "@/types/database";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ProductImage } from "@/components/product/ProductImage";

function computeCouponDiscount(coupon: Coupon, itemTotal: number): number {
  if (coupon.min_order_value && itemTotal < coupon.min_order_value) {
    return 0;
  }
  let rawDiscount = 0;
  if (coupon.discount_type.toLowerCase() === "percent") {
    rawDiscount = Math.round((itemTotal * Number(coupon.discount_value)) / 100);
  } else {
    rawDiscount = Number(coupon.discount_value) || 0;
  }

  if (coupon.max_discount && coupon.max_discount > 0) {
    rawDiscount = Math.min(rawDiscount, Number(coupon.max_discount));
  }

  return Math.max(0, Math.min(rawDiscount, itemTotal));
}

export function CartCheckoutView() {
  const router = useRouter();

  const items = useCartStore((state) => state.items);
  const cartHydrated = useCartStore((state) => state._hasHydrated);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  const language = useLanguageStore((state) => state.language);
  const langHydrated = useLanguageStore((state) => state._hasHydrated);
  const activeLang = langHydrated ? language : "en";

  const [authUser, setAuthUser] = React.useState<User | null>(null);
  const [savedAddresses, setSavedAddresses] = React.useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = React.useState<
    string | null
  >(null);

  // Coupon state
  const [couponInput, setCouponInput] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<Coupon | null>(null);
  const [couponLoading, setCouponLoading] = React.useState(false);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [availableCoupons, setAvailableCoupons] = React.useState<Coupon[]>([]);

  // Form state
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [deliveryAddress, setDeliveryAddress] = React.useState("");
  const [landmark, setLandmark] = React.useState("");
  const [paymentMode, setPaymentMode] = React.useState<
    "Cash on Delivery" | "UPI on Delivery"
  >("Cash on Delivery");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [isPlacingOrder, setIsPlacingOrder] = React.useState(false);

  // Checkout Auth Modal state (shown when unauthenticated user clicks Place Order)
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [authModalMode, setAuthModalMode] = React.useState<"signin" | "signup">(
    "signin"
  );
  const [authModalName, setAuthModalName] = React.useState("");
  const [authModalEmail, setAuthModalEmail] = React.useState("");
  const [authModalPassword, setAuthModalPassword] = React.useState("");
  const [showAuthPassword, setShowAuthPassword] = React.useState(false);
  const [authModalLoading, setAuthModalLoading] = React.useState(false);
  const [authModalError, setAuthModalError] = React.useState<string | null>(
    null
  );
  const [authModalInfo, setAuthModalInfo] = React.useState<string | null>(null);
  const [pendingOrderData, setPendingOrderData] =
    React.useState<CheckoutFormValues | null>(null);

  // Hydrate user profile, saved addresses, and active coupons
  React.useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function loadCheckoutContext() {
      try {
        const [{ data: couponRows }, { data: authData }] = await Promise.all([
          supabase.from("coupons").select("*").eq("is_active", true).limit(3),
          supabase.auth.getUser(),
        ]);

        if (!active) return;

        if (couponRows) {
          setAvailableCoupons(couponRows as Coupon[]);
        }

        const user = authData.user;
        if (!user) return;
        setAuthUser(user);

        const [profileRes, addressesRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("addresses")
            .select("*")
            .eq("user_id", user.id)
            .order("is_default", { ascending: false }),
        ]);

        if (!active) return;

        const profile = profileRes.data as Profile | null;
        const metaName =
          profile?.full_name ||
          (user.user_metadata?.full_name as string | undefined) ||
          "";
        if (metaName) {
          setCustomerName((prev) => prev || metaName);
        }
        if (profile?.phone) {
          setCustomerPhone((prev) => prev || profile.phone || "");
        }

        const addrList = (addressesRes.data as Address[]) ?? [];
        setSavedAddresses(addrList);
        const defaultAddr = addrList.find((a) => a.is_default) ?? addrList[0];
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
          const formatted = [
            defaultAddr.area,
            defaultAddr.pincode ? `Amalapuram - ${defaultAddr.pincode}` : null,
          ]
            .filter(Boolean)
            .join(", ");
          if (formatted) {
            setDeliveryAddress((prev) => prev || formatted);
          }
        }
      } catch {
        // Non-fatal: guest checkout still works smoothly
      }
    }

    loadCheckoutContext();
    return () => {
      active = false;
    };
  }, []);

  const activeItems = React.useMemo(
    () => (cartHydrated ? items : []),
    [cartHydrated, items]
  );

  const totals = React.useMemo(
    () => computeCartTotals(activeItems),
    [activeItems]
  );

  const discountAmount = React.useMemo(() => {
    if (!appliedCoupon) return 0;
    return computeCouponDiscount(appliedCoupon, totals.itemTotal);
  }, [appliedCoupon, totals.itemTotal]);

  const finalToPay = Math.max(0, totals.toPay - discountAmount);
  const progressPercent = Math.min(
    100,
    Math.round((totals.itemTotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  async function applyCouponCode(rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setCouponError("Enter a promo code first.");
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .ilike("code", code)
        .maybeSingle();

      if (error || !data) {
        setCouponError("Invalid or expired coupon code.");
        return;
      }

      const coupon = data as Coupon;
      if (coupon.is_active === false) {
        setCouponError("This coupon is currently inactive.");
        return;
      }

      if (coupon.expiry_date && new Date(coupon.expiry_date) < new Date()) {
        setCouponError("This coupon has expired.");
        return;
      }

      if (
        coupon.usage_limit !== null &&
        coupon.usage_count !== null &&
        coupon.usage_count >= coupon.usage_limit
      ) {
        setCouponError("This coupon has reached its usage limit.");
        return;
      }

      if (
        coupon.min_order_value !== null &&
        totals.itemTotal < coupon.min_order_value
      ) {
        setCouponError(
          `Add ${formatCurrency(coupon.min_order_value - totals.itemTotal)} more to unlock ${coupon.code}.`
        );
        return;
      }

      setAppliedCoupon(coupon);
      setCouponInput(coupon.code);
      toast.success(`${coupon.code} applied!`);
    } catch {
      setCouponError("Could not validate coupon. Please try again.");
    } finally {
      setCouponLoading(false);
    }
  }

  function handleSelectSavedAddress(addr: Address) {
    setSelectedAddressId(addr.id);
    const formatted = [
      addr.area,
      addr.pincode ? `Amalapuram - ${addr.pincode}` : null,
    ]
      .filter(Boolean)
      .join(", ");
    setDeliveryAddress(formatted);
    setFieldErrors((prev) => ({ ...prev, delivery_address: "" }));
  }

  async function submitValidatedOrder(
    validated: CheckoutFormValues,
    signedInUser: User
  ) {
    setIsPlacingOrder(true);

    try {
      const supabase = createClient();
      const orderId = generateOrderId();
      const deliveryPin = generateDeliveryPin();

      const validCouponCode =
        appliedCoupon && discountAmount > 0 ? appliedCoupon.code : null;

      const itemsSnapshot: OrderItemSnapshot[] = activeItems.map((item) => ({
        product_id: item.productId,
        product_name: item.name,
        pack_label: item.packLabel,
        unit_price: item.price,
        quantity: item.quantity,
        line_total: item.price * item.quantity,
      }));

      const { error: orderError } = await supabase.from("orders").insert({
        id: orderId,
        user_id: signedInUser.id,
        address_id: selectedAddressId ?? null,
        customer_name: validated.customer_name,
        customer_phone: validated.customer_phone,
        delivery_address: validated.delivery_address,
        landmark: validated.landmark ?? "",
        delivery_pin: deliveryPin,
        items: itemsSnapshot,
        item_total: totals.itemTotal,
        delivery_fee: totals.deliveryFee,
        handling_fee: totals.handlingFee,
        discount: discountAmount,
        coupon_code: validCouponCode,
        to_pay: finalToPay,
        subtotal: totals.itemTotal,
        total_amount: finalToPay,
        payment_mode: validated.payment_mode,
        payment_method: validated.payment_mode,
        payment_status: "pending",
        status: "Placed",
        order_status: "placed",
      });

      if (orderError) {
        toast.error(orderError.message || "Failed to place order.");
        setIsPlacingOrder(false);
        return;
      }

      try {
        await supabase.from("order_items").insert(
          activeItems.map((item) => ({
            order_id: orderId,
            product_id: item.productId,
            variant_id: item.variantId,
            product_name: item.name,
            unit_label: item.packLabel,
            quantity: item.quantity,
            unit_price: item.price,
            total_price: item.price * item.quantity,
          }))
        );
      } catch {
        // Ignore if order_items has stricter RLS; JSONB `orders.items` holds the snapshot
      }

      saveRecentOrderId(orderId);
      clearCart();
      toast.success(`Order ${orderId} placed!`);
      router.push(`/orders/${encodeURIComponent(orderId)}`);
    } catch {
      toast.error("Network error while placing your order. Please retry.");
      setIsPlacingOrder(false);
    }
  }

  async function handlePlaceOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (activeItems.length === 0 || isPlacingOrder) return;

    const parsed = checkoutSchema.safeParse({
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_address: deliveryAddress,
      landmark,
      payment_mode: paymentMode,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      toast.error("Please check the highlighted delivery fields.");
      return;
    }

    setFieldErrors({});

    if (!authUser) {
      setPendingOrderData(parsed.data);
      setAuthModalError(null);
      setAuthModalInfo(null);
      setAuthModalOpen(true);
      return;
    }

    await submitValidatedOrder(parsed.data, authUser);
  }

  async function handleCheckoutModalAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAuthModalError(null);
    setAuthModalInfo(null);

    const trimmedEmail = authModalEmail.trim();
    if (!trimmedEmail || !authModalPassword) {
      setAuthModalError("Please enter your email and password.");
      return;
    }

    if (authModalMode === "signup" && authModalName.trim().length < 2) {
      setAuthModalError("Please enter your full name.");
      return;
    }

    setAuthModalLoading(true);
    try {
      const supabase = createClient();

      if (authModalMode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: authModalPassword,
        });
        if (error || !data.user) {
          setAuthModalError(error?.message || "Invalid email or password.");
          setAuthModalLoading(false);
          return;
        }

        setAuthUser(data.user);
        setAuthModalOpen(false);
        setAuthModalLoading(false);
        toast.success("Signed in!");

        if (pendingOrderData) {
          await submitValidatedOrder(pendingOrderData, data.user);
        }
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: authModalPassword,
        options: {
          data: { full_name: authModalName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/cart`,
        },
      });

      if (error) {
        setAuthModalError(error.message);
        setAuthModalLoading(false);
        return;
      }

      if (data.user && data.session) {
        try {
          await supabase.from("profiles").upsert(
            {
              id: data.user.id,
              full_name: authModalName.trim(),
              email: trimmedEmail,
            },
            { onConflict: "id" }
          );
        } catch {
          // Non-fatal
        }
        setAuthUser(data.user);
        setAuthModalOpen(false);
        setAuthModalLoading(false);
        toast.success("Account created!");

        if (pendingOrderData) {
          await submitValidatedOrder(pendingOrderData, data.user);
        }
        return;
      }

      setAuthModalInfo(
        `Confirmation link sent to ${trimmedEmail}. Please verify your email and sign in to place your order.`
      );
      setAuthModalMode("signin");
      setAuthModalLoading(false);
    } catch {
      setAuthModalError("Authentication failed. Please try again.");
      setAuthModalLoading(false);
    }
  }

  if (!cartHydrated) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
        <div className="h-64 animate-pulse rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (activeItems.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <div className="flex size-20 items-center justify-center rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] text-[#10B981]">
          <ShoppingBag className="size-9" strokeWidth={1.75} />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
            {activeLang === "te"
              ? "మీ కార్ట్ ఖాళీగా ఉంది"
              : "Your cart is empty"}
          </h1>
          <p className="text-sm text-[#64748B]">
            {activeLang === "te"
              ? "తాజా కూరగాయలు, పాలు & నిత్యావసరాలను జోడించి 15 నిమిషాల్లో డెలివరీ పొందండి."
              : "Add fresh vegetables, dairy, and daily groceries for 15-minute delivery in Amalapuram."}
          </p>
        </div>
        <Link
          href="/categories"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0F172A] px-7 font-heading text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
        >
          <span>
            {activeLang === "te" ? "సరుకులు చూడండి" : "Browse Groceries"}
          </span>
          <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-5 md:px-6 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
            {activeLang === "te" ? "కార్ట్ & చెకౌట్" : "Cart & Checkout"}
          </h1>
          <p className="text-xs text-[#64748B]">
            {totals.itemCount}{" "}
            {totals.itemCount === 1 ? "item" : "items"} · Delivery to Amalapuram
          </p>
        </div>
        <Link
          href="/categories"
          className="text-xs font-bold text-[#10B981] hover:underline"
        >
          + {activeLang === "te" ? "మరిన్ని జోడించండి" : "Add more items"}
        </Link>
      </div>

      {/* Free Delivery Progress Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2 text-[#0F172A]">
            <Truck
              className="size-4 text-[#10B981]"
              strokeWidth={2}
              aria-hidden="true"
            />
            {totals.amountToFreeDelivery > 0 ? (
              <span>
                {activeLang === "te" ? (
                  <>
                    ఉచిత డెలివరీ కోసం మరో{" "}
                    <strong className="font-heading text-[#10B981]">
                      {formatCurrency(totals.amountToFreeDelivery)}
                    </strong>{" "}
                    జోడించండి
                  </>
                ) : (
                  <>
                    Add{" "}
                    <strong className="font-heading text-[#10B981]">
                      {formatCurrency(totals.amountToFreeDelivery)}
                    </strong>{" "}
                    more for <strong>FREE Delivery</strong>
                  </>
                )}
              </span>
            ) : (
              <span className="text-[#065F46]">
                {activeLang === "te" ? (
                  <>
                    మీరు <strong>ఉచిత డెలివరీ</strong> పొందారు!
                  </>
                ) : (
                  <>
                    You unlocked <strong>FREE Delivery</strong> on this order!
                  </>
                )}
              </span>
            )}
          </div>
          <span className="font-heading text-[#64748B]">
            {progressPercent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-full bg-[#ECFDF5]"
        >
          <div
            className="h-full rounded-full bg-[#10B981] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Two-Column Checkout Grid */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Cart Items + Coupon */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          <section
            aria-label="Cart items"
            className="divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF]"
          >
            {activeItems.map((item) => {
              const title = getLocalizedText(
                item.name,
                item.name_te,
                activeLang
              );
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3.5 sm:p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Link
                      href={`/product/${item.productId}`}
                      className="shrink-0"
                    >
                      <ProductImage
                        src={item.image_url}
                        alt={title}
                        className="aspect-square size-16 rounded-xl"
                        iconSizeClass="size-6"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-col gap-0.5">
                      <Link
                        href={`/product/${item.productId}`}
                        className="line-clamp-2 text-sm font-semibold text-[#0F172A] hover:text-[#10B981]"
                      >
                        {title}
                      </Link>
                      <span className="text-xs text-[#64748B]">
                        {item.packLabel} · {formatCurrency(item.price)} each
                      </span>
                      <div className="flex items-baseline gap-2 pt-0.5">
                        <span className="font-heading text-sm font-extrabold text-[#0F172A]">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                        {item.mrp > item.price && (
                          <span className="text-xs text-[#64748B] line-through">
                            {formatCurrency(item.mrp * item.quantity)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="inline-flex h-9 items-center gap-0.5 rounded-full bg-[#0F172A] px-1 text-[#FFFFFF]">
                      <button
                        type="button"
                        onClick={() => decrementItem(item.id)}
                        aria-label={`Decrease ${title} quantity`}
                        className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-[#FFFFFF]/15"
                      >
                        <Minus className="size-3.5" strokeWidth={2.25} />
                      </button>
                      <span className="min-w-[20px] text-center font-heading text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => incrementItem(item.id)}
                        aria-label={`Increase ${title} quantity`}
                        className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-[#FFFFFF]/15"
                      >
                        <Plus className="size-3.5" strokeWidth={2.25} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${title}`}
                      className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#EF4444]"
                    >
                      <Trash2 className="size-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Coupon Card */}
          <section
            aria-label="Promo coupon"
            className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4"
          >
            <div className="flex items-center gap-2">
              <Tag
                className="size-4 text-[#10B981]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                {activeLang === "te" ? "కూపన్ కోడ్" : "Apply Promo Coupon"}
              </h2>
            </div>

            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#10B981] bg-[#ECFDF5] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#065F46]">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <div>
                    <span className="font-heading font-extrabold">
                      {appliedCoupon.code}
                    </span>
                    {discountAmount > 0 ? (
                      <span className="ml-1.5">
                        applied — saving {formatCurrency(discountAmount)}
                      </span>
                    ) : (
                      <span className="ml-1.5 text-[#92400E]">
                        requires min order{" "}
                        {formatCurrency(appliedCoupon.min_order_value)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                    setCouponError(null);
                  }}
                  aria-label="Remove coupon"
                  className="flex size-6 cursor-pointer items-center justify-center rounded-full text-[#065F46] hover:bg-[#10B981]/20"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <label htmlFor="coupon-code-input" className="sr-only">
                  Coupon code
                </label>
                <Input
                  id="coupon-code-input"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError(null);
                  }}
                  placeholder="Enter code (e.g. SAVE30)"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F8FAFC] uppercase"
                />
                <button
                  type="button"
                  disabled={couponLoading}
                  onClick={() => applyCouponCode(couponInput)}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#0F172A] px-5 font-heading text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B] disabled:opacity-50"
                >
                  {couponLoading ? "Checking..." : "Apply"}
                </button>
              </div>
            )}

            {couponError && (
              <p className="text-xs font-medium text-[#EF4444]">{couponError}</p>
            )}

            {!appliedCoupon && availableCoupons.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {availableCoupons.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => applyCouponCode(c.code)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-[#10B981] bg-[#ECFDF5]/60 px-3 py-1 text-[11px] font-semibold text-[#065F46] transition-colors hover:bg-[#ECFDF5]"
                  >
                    <span>Use {c.code}</span>
                    {c.description && (
                      <span className="text-[#065F46]/80">
                        · {c.description}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Delivery Form + Bill Summary */}
        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="flex flex-col gap-4 lg:col-span-5"
        >
          {/* Optional Sign In Nudge for Guests */}
          {!authUser && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 text-xs">
              <span className="text-[#64748B]">
                Sign in to auto-fill saved addresses &amp; sync orders.
              </span>
              <button
                type="button"
                onClick={() => {
                  setAuthModalError(null);
                  setAuthModalInfo(null);
                  setAuthModalOpen(true);
                }}
                className="shrink-0 cursor-pointer rounded-full bg-[#F8FAFC] px-3 py-1.5 font-heading font-bold text-[#0F172A] ring-1 ring-[#E2E8F0] hover:bg-[#F1F5F9]"
              >
                Sign In
              </button>
            </div>
          )}

          {/* Delivery Details */}
          <section className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <MapPin
                className="size-4 text-[#10B981]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <h2 className="font-heading text-base font-extrabold text-[#0F172A]">
                {activeLang === "te"
                  ? "డెలివరీ వివరాలు"
                  : "Delivery Details"}
              </h2>
            </div>

            {savedAddresses.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#64748B]">
                  Saved Addresses
                </span>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => {
                    const isSelected = addr.id === selectedAddressId;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={cn(
                          "cursor-pointer rounded-xl border px-3 py-1.5 text-left text-xs transition-colors",
                          isSelected
                            ? "border-[#10B981] bg-[#ECFDF5] font-semibold text-[#065F46]"
                            : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
                        )}
                      >
                        <span className="font-bold">
                          {addr.label || "Saved"}
                        </span>
                        {addr.area && (
                          <span className="ml-1.5 opacity-80">
                            · {addr.area}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="checkout-name"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Full Name *
                </label>
                <Input
                  id="checkout-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, customer_name: "" }));
                  }}
                  aria-invalid={Boolean(fieldErrors.customer_name)}
                  placeholder="Enter your name"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F8FAFC]"
                />
                {fieldErrors.customer_name && (
                  <p className="text-xs text-[#EF4444]">
                    {fieldErrors.customer_name}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="checkout-phone"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  10-Digit Mobile Number *
                </label>
                <Input
                  id="checkout-phone"
                  name="tel"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  enterKeyHint="next"
                  maxLength={10}
                  required
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                    setFieldErrors((prev) => ({ ...prev, customer_phone: "" }));
                  }}
                  aria-invalid={Boolean(fieldErrors.customer_phone)}
                  placeholder="98480XXXXX"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F8FAFC]"
                />
                {fieldErrors.customer_phone && (
                  <p className="text-xs text-[#EF4444]">
                    {fieldErrors.customer_phone}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="checkout-address"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Amalapuram Delivery Address (Door No & Street) *
                </label>
                <Input
                  id="checkout-address"
                  name="street-address"
                  type="text"
                  autoComplete="street-address"
                  enterKeyHint="next"
                  required
                  value={deliveryAddress}
                  onChange={(e) => {
                    setDeliveryAddress(e.target.value);
                    setSelectedAddressId(null);
                    setFieldErrors((prev) => ({
                      ...prev,
                      delivery_address: "",
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.delivery_address)}
                  placeholder="e.g. 12-3-45, Clock Tower Road, Amalapuram - 533201"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F8FAFC]"
                />
                {fieldErrors.delivery_address && (
                  <p className="text-xs text-[#EF4444]">
                    {fieldErrors.delivery_address}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="checkout-landmark"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Landmark (Optional)
                </label>
                <Input
                  id="checkout-landmark"
                  name="landmark"
                  type="text"
                  enterKeyHint="done"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Temple / School / Main Road"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F8FAFC]"
                />
              </div>
            </div>

            {/* Payment Mode Selection */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-xs font-semibold text-[#0F172A]">
                Payment Mode
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      value: "Cash on Delivery",
                      icon: Banknote,
                      label: "Cash on Delivery",
                    },
                    {
                      value: "UPI on Delivery",
                      icon: Smartphone,
                      label: "UPI on Delivery",
                    },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = paymentMode === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() => setPaymentMode(mode.value)}
                      aria-pressed={active}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors",
                        active
                          ? "border-[#10B981] bg-[#ECFDF5] text-[#065F46]"
                          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
                      )}
                    >
                      <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Bill Summary & Place Order CTA */}
          <section className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5">
            <h2 className="font-heading text-base font-extrabold text-[#0F172A]">
              {activeLang === "te" ? "బిల్ వివరాలు" : "Bill Summary"}
            </h2>

            <div className="flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between text-[#64748B]">
                <span>{activeLang === "te" ? "వస్తువుల మొత్తం" : "Item Total"}</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatCurrency(totals.itemTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[#64748B]">
                <span>{activeLang === "te" ? "డెలివరీ ఛార్జీ" : "Delivery Fee"}</span>
                {totals.deliveryFee === 0 ? (
                  <span className="font-bold text-[#10B981]">
                    {activeLang === "te" ? "ఉచితం" : "FREE"}
                  </span>
                ) : (
                  <span className="font-semibold text-[#0F172A]">
                    {formatCurrency(totals.deliveryFee)}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between text-[#64748B]">
                <span>{activeLang === "te" ? "హ్యాండ్లింగ్ ఫీజు" : "Handling Fee"}</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatCurrency(totals.handlingFee)}
                </span>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-[#10B981]">
                  <span>
                    {activeLang === "te" ? "కూపన్ తగ్గింపు" : "Coupon Discount"} (
                    {appliedCoupon?.code})
                  </span>
                  <span className="font-bold">
                    -{formatCurrency(discountAmount)}
                  </span>
                </div>
              )}

              <Separator className="my-1" />

              <div className="flex items-center justify-between text-base font-extrabold text-[#0F172A]">
                <span className="font-heading">
                  {activeLang === "te" ? "చెల్లించాల్సిన మొత్తం" : "To Pay"}
                </span>
                <span className="font-heading">
                  {formatCurrency(finalToPay)}
                </span>
              </div>
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              disabled={isPlacingOrder}
              className="mt-1 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0F172A] px-6 font-heading text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {isPlacingOrder
                  ? activeLang === "te"
                    ? "ఆర్డర్ నమోదవుతోంది..."
                    : "Placing Order..."
                  : `${activeLang === "te" ? "ఆర్డర్ చేయండి" : "Place Order"} · ${formatCurrency(finalToPay)}`}
              </span>
              {!isPlacingOrder && <ArrowRight className="size-4" />}
            </motion.button>
          </section>
        </form>
      </div>

      {/* Checkout Sign In / Sign Up Modal (Preserves Cart & Form State) */}
      <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
        <DialogContent className="rounded-[24px] border border-slate-100 bg-[#FFFFFF] p-6 sm:max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle className="font-heading text-xl font-bold tracking-[-0.025em] text-[#0F172A]">
              {authModalMode === "signin"
                ? "Sign in to place your order"
                : "Create account & place order"}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              Your cart and delivery address are saved. Sign in to confirm your
              order and track it live.
            </DialogDescription>
          </DialogHeader>

          <div
            role="tablist"
            aria-label="Checkout authentication mode"
            className="grid grid-cols-2 rounded-full border border-slate-200/80 bg-[#F7F9F8] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authModalMode === "signin"}
              onClick={() => {
                setAuthModalMode("signin");
                setAuthModalError(null);
              }}
              className={cn(
                "h-8 cursor-pointer rounded-full font-heading text-xs font-bold transition-all",
                authModalMode === "signin"
                  ? "bg-[#0F172A] text-[#FFFFFF] shadow-xs"
                  : "text-[#64748B]"
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authModalMode === "signup"}
              onClick={() => {
                setAuthModalMode("signup");
                setAuthModalError(null);
              }}
              className={cn(
                "h-8 cursor-pointer rounded-full font-heading text-xs font-bold transition-all",
                authModalMode === "signup"
                  ? "bg-[#0F172A] text-[#FFFFFF] shadow-xs"
                  : "text-[#64748B]"
              )}
            >
              Sign Up
            </button>
          </div>

          {authModalError && (
            <div
              role="alert"
              className="rounded-xl border border-[#EF4444]/25 bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
            >
              {authModalError}
            </div>
          )}

          {authModalInfo && (
            <div
              role="status"
              className="rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#065F46]"
            >
              {authModalInfo}
            </div>
          )}

          <form onSubmit={handleCheckoutModalAuth} className="flex flex-col gap-3">
            {authModalMode === "signup" && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="modal-auth-name"
                  className="text-xs font-semibold text-[#0F172A]"
                >
                  Full Name
                </label>
                <Input
                  id="modal-auth-name"
                  required
                  value={authModalName}
                  onChange={(e) => setAuthModalName(e.target.value)}
                  placeholder="Your full name"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F7F9F8]"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="modal-auth-email"
                className="text-xs font-semibold text-[#0F172A]"
              >
                Email Address
              </label>
              <Input
                id="modal-auth-email"
                type="email"
                autoComplete="username"
                required
                value={authModalEmail}
                onChange={(e) => setAuthModalEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 rounded-xl border-[#E2E8F0] bg-[#F7F9F8]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="modal-auth-password"
                className="text-xs font-semibold text-[#0F172A]"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="modal-auth-password"
                  type={showAuthPassword ? "text" : "password"}
                  autoComplete={
                    authModalMode === "signin"
                      ? "current-password"
                      : "new-password"
                  }
                  minLength={6}
                  required
                  value={authModalPassword}
                  onChange={(e) => setAuthModalPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-10 rounded-xl border-[#E2E8F0] bg-[#F7F9F8] pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowAuthPassword((prev) => !prev)}
                  aria-label={
                    showAuthPassword ? "Hide password" : "Show password"
                  }
                  className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#64748B] hover:text-[#0F172A]"
                >
                  {showAuthPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authModalLoading}
              className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[#0F172A] px-5 font-heading text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#1E293B] disabled:opacity-60"
            >
              {authModalLoading
                ? "Please wait..."
                : authModalMode === "signin"
                  ? "Sign In & Place Order"
                  : "Create Account & Place Order"}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
