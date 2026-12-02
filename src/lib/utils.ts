import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function usernameToEmail(usernameOrEmail: string): string {
  const cleaned = usernameOrEmail.trim().toLowerCase();
  if (cleaned.includes("@")) return cleaned;
  const domain = process.env.NEXT_PUBLIC_LUMI_AUTH_DOMAIN || "lumi.app";
  return `${cleaned}@${domain}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatNumberBR(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function formatRatingBR(value: number | null): string {
  if (value === null || Number.isNaN(value)) return "—";
  return value.toFixed(1).replace(".", ",");
}
