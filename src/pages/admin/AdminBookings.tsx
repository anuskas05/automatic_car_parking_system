import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { inr } from "@/lib/format";
import { format } from "date-fns";
import { logAdminAction } from "@/lib/admin";
import { Search, X } from "lucide-react";

export default function AdminBookings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [active, setActive] = useState<any>(null);

  const load = async () => {
    const { data } = await supabase
      .from("bookings")
      .select(`
        *,
        parking_zones(name, code),
        parking_slots(slot_number),
        vehicles(number_plate, vehicle_type, make, model),
        profiles!bookings_user_id_fkey(display_name, system_user_id),
        payments(amount, status, transaction_ref)
      `)
      .order("created_at", { ascending: false });
    setItems((data as any[]) ?? []);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = filter.toLowerCase();
    return items.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.vehicles?.number_plate?.toLowerCase().includes(q) ||
        b.profiles?.display_name?.toLowerCase().includes(q) ||
        b.profiles?.system_user_id?.toLowerCase().includes(q)
      );
    });
  }, [items, filter, statusFilter]);

  const cancel = async (b: any) => {
    if (!confirm(`Cancel booking ${b.id.slice(0, 8)}?`)) return;
    await supabase.from("bookings").update({ status: "cancelled" }).eq("id", b.id);
    if (b.slot_id) await supabase.from("parking_slots").update({ status: "free" }).eq("id", b.slot_id);
    if (user) await logAdminAction(user.id, "booking.cancel", "booking", b.id);
    toast({ title: "Booking cancelled" });
    load();
  };

  return (
    <>
      <PageHeader title="Bookings" description={`${items.length} total · ${filtered.length} shown`} />
      <div className="space-y-4 px-6 py-8 md:px-10">
        <Card className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative flex-1 min-w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by ID, plate, user, system ID…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {["all", "pending", "confirmed", "active", "completed", "cancelled", "expired"].map((s) => (
              <option key={s} value={s}>{s === "all" ? "All statuses" : s}</option>
            ))}
          </select>
        </Card>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-1 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">ID</th>
                  <th className="px-4 py-2 font-medium">User</th>
                  <th className="px-4 py-2 font-medium">Vehicle</th>
                  <th className="px-4 py-2 font-medium">Zone / Slot</th>
                  <th className="px-4 py-2 font-medium">Window</th>
                  <th className="px-4 py-2 font-medium">Match</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Total</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id} className="border-t border-border hover:bg-surface-1/60">
                    <td className="px-4 py-2 font-mono text-xs">{b.id.slice(0, 8)}</td>
                    <td className="px-4 py-2">
                      <div>{b.profiles?.display_name ?? "—"}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">{b.profiles?.system_user_id}</div>
                    </td>
                    <td className="px-4 py-2">
                      <div className="font-mono">{b.vehicles?.number_plate ?? "—"}</div>
                      <div className="text-[10px] uppercase text-muted-foreground">{b.vehicles?.vehicle_type}</div>
                    </td>
                    <td className="px-4 py-2">
                      {b.parking_zones?.code} · {b.parking_slots?.slot_number}
                    </td>
                    <td className="px-4 py-2 text-xs">
                      {format(new Date(b.start_time), "dd MMM HH:mm")} → {format(new Date(b.end_time), "HH:mm")}
                    </td>
                    <td className="px-4 py-2 font-mono text-xs">
                      {b.face_match_score != null ? `${(b.face_match_score * 100).toFixed(1)}%` : "—"}
                    </td>
                    <td className="px-4 py-2">
                      <span className="rounded border border-border bg-surface-1 px-2 py-0.5 text-xs">{b.status}</span>
                    </td>
                    <td className="px-4 py-2 text-right font-medium">{inr(Number(b.total_amount))}</td>
                    <td className="px-4 py-2 text-right">
                      <Button size="sm" variant="ghost" onClick={() => setActive(b)}>View</Button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={9} className="p-8 text-center text-sm text-muted-foreground">No bookings</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {active && (
        <BookingDetail booking={active} onClose={() => setActive(null)} onCancel={() => { cancel(active); setActive(null); }} />
      )}
    </>
  );
}

function BookingDetail({ booking, onClose, onCancel }: { booking: any; onClose: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-foreground/40 p-4" onClick={onClose}>
      <Card className="my-8 w-full max-w-2xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase text-muted-foreground">Booking</div>
            <h3 className="font-display text-xl font-bold">{booking.id.slice(0, 8).toUpperCase()}</h3>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>

        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <Row k="User" v={booking.profiles?.display_name ?? "—"} />
          <Row k="System ID" v={booking.profiles?.system_user_id ?? "—"} mono />
          <Row k="Vehicle" v={`${booking.vehicles?.number_plate ?? "—"} (${booking.vehicles?.vehicle_type ?? "—"})`} />
          <Row k="Make / Model" v={[booking.vehicles?.make, booking.vehicles?.model].filter(Boolean).join(" ") || "—"} />
          <Row k="Zone" v={`${booking.parking_zones?.code} · ${booking.parking_zones?.name}`} />
          <Row k="Slot" v={booking.parking_slots?.slot_number ?? "—"} />
          <Row k="Start" v={format(new Date(booking.start_time), "dd MMM yyyy HH:mm")} />
          <Row k="End" v={format(new Date(booking.end_time), "dd MMM yyyy HH:mm")} />
          <Row k="Status" v={booking.status} />
          <Row k="Total" v={inr(Number(booking.total_amount))} />
          <Row k="Reward earned" v={String(booking.reward_points_earned)} />
          <Row k="Reward redeemed" v={String(booking.reward_points_redeemed)} />
          <Row k="Payment ref" v={booking.payments?.[0]?.transaction_ref ?? "—"} mono />
          <Row k="Payment status" v={booking.payments?.[0]?.status ?? "—"} />
        </dl>

        <div className="mt-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Identity verification (AI Vision: Simulated)
          </div>
          <div className="mt-2 flex items-center gap-3">
            <span className={`rounded border px-2 py-0.5 text-xs ${
              (booking.face_match_score ?? 0) >= 0.8
                ? "border-status-free/30 bg-status-free-bg text-status-free"
                : "border-status-occupied/30 bg-status-occupied-bg text-status-occupied"
            }`}>
              Face match {booking.face_match_score != null ? `${(booking.face_match_score * 100).toFixed(1)}%` : "—"}
            </span>
            {booking.face_verified_at && (
              <span className="text-xs text-muted-foreground">
                {format(new Date(booking.face_verified_at), "dd MMM yyyy HH:mm:ss")}
              </span>
            )}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <PhotoTile label="Driving license" url={booking.dl_photo_url} />
            <PhotoTile label="Live capture" url={booking.live_photo_url} />
          </div>
        </div>

        {!["cancelled", "completed"].includes(booking.status) && (
          <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="destructive" onClick={onCancel}>Cancel booking</Button>
          </div>
        )}
      </Card>
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 pb-1.5">
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{k}</dt>
      <dd className={mono ? "font-mono text-xs" : "text-sm"}>{v}</dd>
    </div>
  );
}

function PhotoTile({ label, url }: { label: string; url: string | null }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={label} className="mt-1 aspect-video w-full rounded-md border border-border object-cover" />
        </a>
      ) : (
        <div className="mt-1 grid aspect-video w-full place-items-center rounded-md border border-dashed border-border text-xs text-muted-foreground">
          Not captured
        </div>
      )}
    </div>
  );
}