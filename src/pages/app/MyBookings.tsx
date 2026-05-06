import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { inr } from "@/lib/format";
import { format, formatDistanceToNowStrict, isAfter } from "date-fns";

export default function MyBookings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);

  const load = async () => {
    const { data } = await supabase
      .from("bookings")
      .select("*, parking_zones(name, code), parking_slots(slot_number), payments(transaction_ref, amount)")
      .eq("user_id", user!.id)
      .order("start_time", { ascending: false });
    setItems(data ?? []);
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const extend = async (b: any) => {
    const newEnd = new Date(new Date(b.end_time).getTime() + 60 * 60_000).toISOString();
    await supabase.from("bookings").update({ end_time: newEnd }).eq("id", b.id);
    toast({ title: "Extended by 1 hour" });
    load();
  };

  const cancel = async (b: any) => {
    await supabase.from("bookings").update({ status: "cancelled" }).eq("id", b.id);
    if (b.slot_id) await supabase.from("parking_slots").update({ status: "free" }).eq("id", b.slot_id);
    toast({ title: "Booking cancelled" });
    load();
  };

  const downloadReceipt = (b: any) => {
    const txt = `SmartPark Receipt\n----------------\nBooking: ${b.id}\nZone: ${b.parking_zones?.name}\nSlot: ${b.parking_slots?.slot_number}\nStart: ${b.start_time}\nEnd: ${b.end_time}\nTotal: ${inr(Number(b.total_amount))}\nRef: ${b.payments?.[0]?.transaction_ref ?? "—"}\n`;
    const blob = new Blob([txt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${b.id.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader title="My bookings" description="Active sessions, history and receipts." />
      <div className="space-y-3 px-6 py-8 md:px-10">
        {items.length === 0 && (
          <Card className="p-10 text-center text-sm text-muted-foreground">No bookings yet.</Card>
        )}
        {items.map((b) => {
          const start = new Date(b.start_time);
          const end = new Date(b.end_time);
          const active = b.status !== "cancelled" && isAfter(end, new Date()) && isAfter(new Date(), start);
          return (
            <Card key={b.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-[11px] text-muted-foreground">{b.id.slice(0, 8).toUpperCase()}</div>
                  <div className="mt-1 font-display text-lg font-semibold">
                    {b.parking_zones?.name} · slot {b.parking_slots?.slot_number ?? "—"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {format(start, "dd MMM yyyy HH:mm")} → {format(end, "HH:mm")}
                  </div>
                  {active && (
                    <div className="mt-1 inline-flex items-center gap-1 rounded border border-status-free/30 bg-status-free-bg px-2 py-0.5 text-xs text-status-free">
                      <span className="status-dot bg-status-free animate-pulse-slot" />
                      Active · ends in {formatDistanceToNowStrict(end)}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-display text-xl font-bold">{inr(Number(b.total_amount))}</div>
                  <div className="text-xs uppercase text-muted-foreground">{b.status}</div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {active && b.status !== "cancelled" && (
                  <Button size="sm" variant="secondary" onClick={() => extend(b)}>+ 1 hour</Button>
                )}
                {b.status !== "cancelled" && b.status !== "completed" && (
                  <Button size="sm" variant="ghost" onClick={() => cancel(b)}>Cancel</Button>
                )}
                <Button size="sm" variant="outline" onClick={() => downloadReceipt(b)}>Download receipt</Button>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}