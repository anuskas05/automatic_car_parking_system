import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { slotStatusClass, slotStatusLabel } from "@/lib/format";
import { logAdminAction } from "@/lib/admin";

const STATUSES = ["free", "occupied", "reserved", "maintenance"] as const;

export default function SlotMap() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [zones, setZones] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);

  const load = async () => {
    const [{ data: z }, { data: s }] = await Promise.all([
      supabase.from("parking_zones").select("*").order("code"),
      supabase.from("parking_slots").select("*").order("slot_number"),
    ]);
    setZones(z ?? []);
    setSlots(s ?? []);
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel("admin-slots")
      .on("postgres_changes", { event: "*", schema: "public", table: "parking_slots" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const updateStatus = async (id: string, status: typeof STATUSES[number]) => {
    const { error } = await supabase.from("parking_slots").update({ status, last_updated: new Date().toISOString() }).eq("id", id);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    if (user) await logAdminAction(user.id, "slot.override", "parking_slot", id, { status });
    toast({ title: `Slot set to ${status}` });
    setSelected({ ...selected, status });
    load();
  };

  return (
    <>
      <PageHeader
        title="Live slot map"
        description="Real-time grid of every slot. Click a slot to override its status."
      />
      <div className="space-y-6 px-6 py-8 md:px-10">
        {zones.map((z) => {
          const zSlots = slots.filter((s) => s.zone_id === z.id);
          const free = zSlots.filter((s) => s.status === "free").length;
          return (
            <Card key={z.id} className="p-6">
              <div className="flex items-end justify-between">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    ZONE {z.code}
                  </div>
                  <h2 className="font-display text-xl font-bold">{z.name}</h2>
                </div>
                <div className="font-mono text-xs text-muted-foreground">
                  {free} / {z.total_slots} free
                </div>
              </div>
              <div className="mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-12">
                {zSlots.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelected(s)}
                    title={`${s.slot_number} · ${slotStatusLabel[s.status]}`}
                    className={`aspect-square rounded border font-mono text-[10px] ${slotStatusClass[s.status]} hover:scale-105`}
                  >
                    {s.slot_number.split("-")[1]}
                  </button>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4"
          onClick={() => setSelected(null)}
        >
          <Card className="w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="font-mono text-[10px] uppercase text-muted-foreground">Slot</div>
            <h3 className="font-display text-2xl font-bold">{selected.slot_number}</h3>
            <div className="mt-2 text-xs text-muted-foreground">
              Last updated: {new Date(selected.last_updated).toLocaleString()}
              {selected.sensor_distance != null && ` · sensor ${selected.sensor_distance}cm`}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {STATUSES.map((s) => (
                <Button
                  key={s}
                  variant={selected.status === s ? "default" : "outline"}
                  onClick={() => updateStatus(selected.id, s)}
                >
                  {slotStatusLabel[s]}
                </Button>
              ))}
            </div>
            <Button className="mt-4 w-full" variant="ghost" onClick={() => setSelected(null)}>
              Close
            </Button>
          </Card>
        </div>
      )}
    </>
  );
}