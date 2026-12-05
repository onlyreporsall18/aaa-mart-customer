import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind CSS classes safely without style conflicts.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats an INR currency value cleanly (e.g. ₹225 or ₹225.50).
 */
export function formatCurrency(amount: number | null | undefined): string {
  const safeAmount = Number.isFinite(amount) ? Number(amount) : 0;
  const hasDecimals = Math.round(safeAmount * 100) % 100 !== 0;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}
