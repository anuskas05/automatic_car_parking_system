export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const PLATE_REGEX = /^[A-Z]{2}-\d{1,2}-[A-Z]{1,2}-\d{1,4}$/;

export const slotStatusLabel: Record<string, string> = {
  free: "Free",
  occupied: "Occupied",
  reserved: "Reserved",
  maintenance: "Maintenance",
};

export const slotStatusClass: Record<string, string> = {
  free: "bg-status-free-bg text-status-free border-status-free/30",
  occupied: "bg-status-occupied-bg text-status-occupied border-status-occupied/30",
  reserved: "bg-status-reserved-bg text-status-reserved border-status-reserved/30",
  maintenance: "bg-status-maintenance-bg text-status-maintenance border-status-maintenance/30",
};