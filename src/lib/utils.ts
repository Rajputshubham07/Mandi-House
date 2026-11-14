import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency in Indian Rupee format: ₹ 2,500 / Quintal
 */
export function formatINR(amount: number): string {
  if (amount === undefined || amount === null || isNaN(amount)) return "₹0";
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format quantity in Quintals (e.g. 25.5 Qtl)
 */
export function formatQuintals(tonnesOrQuintals: number, isTonnes = false): string {
  const quintals = isTonnes ? tonnesOrQuintals * 10 : tonnesOrQuintals;
  return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(quintals)} Qtl`;
}

/**
 * Format date in localized friendly format (e.g. "14 Nov 2026")
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

