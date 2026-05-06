import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Card } from "@/components/ui/card";
import { inr, slotStatusClass, slotStatusLabel } from "@/lib/format";

type Zone = { id: string; code: string; name: string; description: string | null; hourly_rate: number; total_slots: number };
type Slot = { id: string; zone_id: string; slot_number: string; status: string; last_updated: string };

export default function Availability() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    (async () => {
      const [{ data: z }, { data: s }] = await Promise.all([
        supabase.from("parking_zones").select("*").order("code"),
        supabase.from("parking_slots").select("id,zone_id,slot_number,status,last_updated").order("slot_number"),
      ]);
      setZones((z as Zone[]) ?? []);
      setSlots((s as Slot[]) ?? []);
    })();

    // realtime
    const ch = supabase
      .channel("public-slots")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "parking_slots" },
        (payload: any) => {
          setSlots((prev) => {
            const next = [...prev];
            const idx = next.findIndex((p) => p.id === payload.new?.id);
            if (payload.eventType === "DELETE") return next.filter((p) => p.id !== payload.old?.id);
            if (idx >= 0) next[idx] = { ...next[idx], ...payload.new };
            else if (payload.new) next.push(payload.new);
            return next;
          });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="border-b border-border bg-surface-1">
        <div className="container py-12">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Public · live telemetry
          </div>
          <h1 className="mt-2 font-display text-4xl font-bold">Live slot availability</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Read-only view of all parking zones — refreshes instantly when sensors push updates.
          </p>
        </div>
      </section>

      <section className="container py-12">
        <div className="grid gap-6 lg:grid-cols-3">
          {zones.map((z) => {
            const zSlots = slots.filter((s) => s.zone_id === z.id);
            const free = zSlots.filter((s) => s.status === "free").length;
            return (
              <Card key={z.id} className="border-border p-6 shadow-soft">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-mono text-xs text-muted-foreground">ZONE {z.code}</div>
                    <h2 className="font-display text-2xl font-bold">{z.name}</h2>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-3xl font-bold text-status-free">{free}</div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                      / {z.total_slots} free
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{z.description}</p>
                <div className="mt-3 inline-flex items-center rounded border border-border bg-background px-2 py-0.5 font-mono text-[11px]">
                  {inr(Number(z.hourly_rate))}/hr
                </div>

                <div className="mt-5 grid grid-cols-6 gap-1.5">
                  {zSlots.map((s) => (
                    <div
                      key={s.id}
                      title={`${s.slot_number} — ${slotStatusLabel[s.status]}`}
                      className={`aspect-square rounded border ${slotStatusClass[s.status]} grid place-items-center font-mono text-[9px]`}
                    >
                      {s.slot_number.split("-")[1]}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}