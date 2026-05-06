import QRCode from "qrcode";

export const PASS_PRICING: Record<number, number> = {
  1: 1500,
  3: 4200,
  6: 7800,
  12: 14400,
};

export function durationLabel(months: number) {
  return months === 1 ? "1 Month" : `${months} Months`;
}

export function computeEndDate(start: Date, months: number) {
  const d = new Date(start);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function buildPassQrPayload(passId: string, vehicle: string, end: string) {
  return JSON.stringify({ t: "smartpark.mp", id: passId, v: vehicle, exp: end });
}

export async function passQrDataUrl(payload: string) {
  return QRCode.toDataURL(payload, { width: 320, margin: 1, color: { dark: "#0F172A", light: "#FFFFFF" } });
}

export type PassStatus = "pending" | "active" | "expired" | "blocked" | "rejected";

export function statusBadgeClass(status: PassStatus) {
  switch (status) {
    case "active":
      return "bg-status-free-bg text-status-free border border-status-free/30";
    case "pending":
      return "bg-status-reserved-bg text-status-reserved border border-status-reserved/30";
    case "expired":
      return "bg-status-maintenance-bg text-status-maintenance border border-status-maintenance/30";
    case "blocked":
    case "rejected":
      return "bg-status-occupied-bg text-status-occupied border border-status-occupied/30";
  }
}

export function isExpiringSoon(endDate: string | null | undefined, withinDays = 7) {
  if (!endDate) return false;
  const ms = new Date(endDate).getTime() - Date.now();
  return ms > 0 && ms < withinDays * 86400000;
}