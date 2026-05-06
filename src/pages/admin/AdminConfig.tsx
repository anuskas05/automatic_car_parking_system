import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { logAdminAction } from "@/lib/admin";

export default function AdminConfig() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [cfg, setCfg] = useState<any>(null);
  const [zones, setZones] = useState<any[]>([]);

  const load = async () => {
    const [{ data: c }, { data: z }] = await Promise.all([
      supabase.from("system_config").select("*").eq("id", 1).maybeSingle(),
      supabase.from("parking_zones").select("*").order("code"),
    ]);
    setCfg(c);
    setZones(z ?? []);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    const { error } = await supabase
      .from("system_config")
      .update({
        reward_rate: cfg.reward_rate,
        max_booking_hours: cfg.max_booking_hours,
        recognition_threshold: cfg.recognition_threshold,
        toll_base_charge: cfg.toll_base_charge,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    if (user) await logAdminAction(user.id, "config.update", "system_config", "1", cfg);
    toast({ title: "Configuration saved" });
  };

  const updateZoneRate = async (id: string, rate: number) => {
    await supabase.from("parking_zones").update({ hourly_rate: rate }).eq("id", id);
    if (user) await logAdminAction(user.id, "zone.update_rate", "parking_zone", id, { rate });
    toast({ title: "Zone rate updated" });
    load();
  };

  if (!cfg) return null;

  return (
    <>
      <PageHeader title="System configuration" description="Tune rates, limits and thresholds." />
      <div className="grid gap-6 px-6 py-8 md:px-10 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold">Global settings</h2>
          <div className="mt-4 grid gap-4">
            <Field label="Reward rate (points per ₹100)" value={cfg.reward_rate}
              onChange={(v) => setCfg({ ...cfg, reward_rate: Number(v) })} />
            <Field label="Max booking duration (hours)" value={cfg.max_booking_hours}
              onChange={(v) => setCfg({ ...cfg, max_booking_hours: Number(v) })} />
            <Field label="Face recognition threshold (0–1)" value={cfg.recognition_threshold} step={0.01}
              onChange={(v) => setCfg({ ...cfg, recognition_threshold: Number(v) })} />
            <Field label="Toll base charge (₹)" value={cfg.toll_base_charge}
              onChange={(v) => setCfg({ ...cfg, toll_base_charge: Number(v) })} />
            <Button onClick={save}>Save settings</Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold">Zone hourly rates</h2>
          <div className="mt-4 space-y-3">
            {zones.map((z) => (
              <div key={z.id} className="flex items-center gap-3">
                <div className="w-32 text-sm">
                  <div className="font-mono text-[10px] uppercase text-muted-foreground">ZONE {z.code}</div>
                  {z.name}
                </div>
                <Input type="number" defaultValue={z.hourly_rate}
                  onBlur={(e) => updateZoneRate(z.id, Number(e.target.value))} className="w-32" />
                <span className="text-xs text-muted-foreground">₹/hour</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function Field({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: string) => void; step?: number }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type="number" step={step} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}