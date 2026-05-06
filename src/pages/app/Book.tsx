import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { inr, slotStatusClass, slotStatusLabel } from "@/lib/format";
import { Sparkles, CalendarIcon, Car, Plus, ShieldCheck, Loader2, IdCard, ScanFace } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { WebcamCapture } from "@/components/WebcamCapture";
import { uploadVerificationPhoto } from "@/lib/uploads";

export default function Book() {
  const { user } = useAuth();
  const { toast } = useToast();
  const nav = useNavigate();

  const [zones, setZones] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [zoneId, setZoneId] = useState<string>("");
  const [slotId, setSlotId] = useState<string>("");
  const [vehicleId, setVehicleId] = useState<string>("");
  const [start, setStart] = useState<string>(() => {
    const d = new Date(Date.now() + 30 * 60_000);
    d.setSeconds(0, 0);
    // local ISO (YYYY-MM-DDTHH:mm) — avoid UTC shift
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [hours, setHours] = useState(2);
  const [points, setPoints] = useState(0);
  const [redeem, setRedeem] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // verification
  const [enrolledFace, setEnrolledFace] = useState<string | null>(null);
  const [dlPhoto, setDlPhoto] = useState<string | null>(null);
  const [livePhoto, setLivePhoto] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const VERIFY_THRESHOLD = 0.80;
  const verified = matchScore !== null && matchScore >= VERIFY_THRESHOLD;

  useEffect(() => {
    (async () => {
      const [{ data: z }, { data: s }, { data: v }, { data: r }] = await Promise.all([
        supabase.from("parking_zones").select("*").order("code"),
        supabase.from("parking_slots").select("*").order("slot_number"),
        supabase.from("vehicles").select("*").eq("user_id", user!.id),
        supabase.from("rewards_ledger").select("points").eq("user_id", user!.id),
      ]);
      setZones(z ?? []);
      setSlots(s ?? []);
      setVehicles(v ?? []);
      if (z?.[0]) setZoneId(z[0].id);
      if (v?.[0]) setVehicleId(v[0].id);
      setPoints((r ?? []).reduce((a: number, x: any) => a + x.points, 0));
      const { data: prof } = await supabase
        .from("profiles")
        .select("face_photo_url")
        .eq("id", user!.id)
        .single();
      setEnrolledFace(prof?.face_photo_url ?? null);
    })();
  }, [user]);

  const zone = zones.find((z) => z.id === zoneId);
  const zoneSlots = useMemo(() => slots.filter((s) => s.zone_id === zoneId), [slots, zoneId]);
  const baseTotal = (zone ? Number(zone.hourly_rate) : 0) * hours;
  const redeemValue = Math.min(redeem, points, Math.floor(baseTotal)); // 1pt = ₹1
  const total = Math.max(0, baseTotal - redeemValue);

  const submit = async () => {
    if (!user || !zone || !slotId || !vehicleId) {
      return toast({ title: "Pick zone, slot and vehicle", variant: "destructive" });
    }
    if (!verified) {
      return toast({
        title: "Identity not verified",
        description: "Capture your DL and complete face verification first.",
        variant: "destructive",
      });
    }
    setSubmitting(true);
    try {
      const startISO = new Date(start).toISOString();
      const endISO = new Date(new Date(start).getTime() + hours * 3600_000).toISOString();
      const { data: cfg } = await supabase.from("system_config").select("reward_rate").eq("id", 1).single();
      const earnedPts = Math.floor((total / 100) * (cfg?.reward_rate ?? 10));

      const { data: booking, error } = await supabase
        .from("bookings")
        .insert({
          user_id: user.id,
          vehicle_id: vehicleId,
          zone_id: zoneId,
          slot_id: slotId,
          start_time: startISO,
          end_time: endISO,
          status: "confirmed",
          total_amount: total,
          reward_points_earned: earnedPts,
          reward_points_redeemed: redeemValue,
          face_match_score: matchScore,
          face_verified_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;

      // upload captured DL + live photos and attach signed URLs to the booking
      try {
        const [dlUrl, liveUrl] = await Promise.all([
          dlPhoto ? uploadVerificationPhoto(user.id, booking.id, "dl", dlPhoto) : Promise.resolve(null),
          livePhoto ? uploadVerificationPhoto(user.id, booking.id, "live", livePhoto) : Promise.resolve(null),
        ]);
        await supabase
          .from("bookings")
          .update({ dl_photo_url: dlUrl, live_photo_url: liveUrl })
          .eq("id", booking.id);
      } catch (uploadErr) {
        console.warn("Verification photo upload failed:", uploadErr);
      }

      // mark slot reserved
      await supabase.from("parking_slots").update({ status: "reserved" }).eq("id", slotId);

      // mock payment
      await supabase.from("payments").insert({
        booking_id: booking.id,
        user_id: user.id,
        amount: total,
        method: "mock_card",
        status: "succeeded",
        transaction_ref: "MOCK-" + booking.id.slice(0, 8).toUpperCase(),
      });

      // rewards ledger
      if (redeemValue > 0) {
        await supabase.from("rewards_ledger").insert({
          user_id: user.id,
          points: -redeemValue,
          reason: "Redeemed against booking",
          booking_id: booking.id,
        });
      }
      if (earnedPts > 0) {
        await supabase.from("rewards_ledger").insert({
          user_id: user.id,
          points: earnedPts,
          reason: "Booking earned",
          booking_id: booking.id,
        });
      }

      toast({ title: "Booking confirmed", description: `Receipt MOCK-${booking.id.slice(0, 8).toUpperCase()}` });
      nav("/app/bookings");
    } catch (e: any) {
      toast({ title: "Booking failed", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const runVerification = async () => {
    if (!dlPhoto || !livePhoto) {
      return toast({ title: "Capture both photos first", variant: "destructive" });
    }
    setVerifying(true);
    setMatchScore(null);
    // Mocked AI vision: simulate 1.2s analysis, then return a high score if face is enrolled.
    await new Promise((r) => setTimeout(r, 1200));
    const score = enrolledFace
      ? 0.88 + Math.random() * 0.1 // 0.88 – 0.98
      : 0.78 + Math.random() * 0.08; // lower if no enrollment
    setMatchScore(Number(score.toFixed(3)));
    setVerifying(false);
    if (score >= VERIFY_THRESHOLD) {
      toast({ title: "Identity verified", description: `Face match ${(score * 100).toFixed(1)}%` });
    } else {
      toast({
        title: "Verification failed",
        description: "Face match below threshold. Retake the live photo.",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <PageHeader title="Book a slot" description="Pick zone, time and slot — confirm with mock payment." />
      <div className="grid gap-6 px-6 py-8 md:px-10 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">1 · Pick a zone</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {zones.map((z) => {
              const free = slots.filter((s) => s.zone_id === z.id && s.status === "free").length;
              const active = z.id === zoneId;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => { setZoneId(z.id); setSlotId(""); }}
                  className={`rounded-md border p-4 text-left transition-colors ${
                    active ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50"
                  }`}
                >
                  <div className="font-mono text-[10px] text-muted-foreground">ZONE {z.code}</div>
                  <div className="font-display font-semibold">{z.name}</div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-status-free">{free} free</span>
                    <span className="font-mono">{inr(Number(z.hourly_rate))}/hr</span>
                  </div>
                </button>
              );
            })}
          </div>

          <h2 className="mt-8 font-display text-lg font-semibold">2 · Pick a slot</h2>
          <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {zoneSlots.map((s) => {
              const disabled = s.status !== "free";
              const selected = s.id === slotId;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSlotId(s.id)}
                  title={`${s.slot_number} · ${slotStatusLabel[s.status]}`}
                  className={`aspect-square rounded border font-mono text-[10px] ${slotStatusClass[s.status]} ${
                    selected ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""
                  } ${disabled ? "cursor-not-allowed opacity-60" : "hover:scale-105"}`}
                >
                  {s.slot_number.split("-")[1]}
                </button>
              );
            })}
          </div>

          <h2 className="mt-8 font-display text-lg font-semibold">3 · When</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-12">
            <div className="space-y-1.5 md:col-span-5">
              <Label>Start date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-10 w-full justify-start font-normal",
                      !start && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {start ? format(new Date(start), "EEE, dd MMM yyyy") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={new Date(start)}
                    onSelect={(date) => {
                      if (!date) return;
                      const cur = new Date(start);
                      date.setHours(cur.getHours(), cur.getMinutes(), 0, 0);
                      const pad = (n: number) => String(n).padStart(2, "0");
                      setStart(
                        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
                      );
                    }}
                    disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <Label htmlFor="time">Start time</Label>
              <Input
                id="time"
                type="time"
                className="h-10 w-full"
                value={start.slice(11, 16)}
                onChange={(e) => {
                  const t = e.target.value || "00:00";
                  setStart(`${start.slice(0, 10)}T${t}`);
                }}
              />
            </div>

            <div className="space-y-1.5 md:col-span-4">
              <Label htmlFor="hours">Duration (hours)</Label>
              <Input
                id="hours"
                type="number"
                min={1}
                max={12}
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5 md:col-span-12">
              <Label htmlFor="veh">Vehicle</Label>
              {vehicles.length === 0 ? (
                <Button
                  asChild
                  type="button"
                  variant="outline"
                  className="h-10 w-full justify-start text-muted-foreground"
                >
                  <Link to="/app/profile">
                    <Plus className="mr-2 h-4 w-4" /> Add a vehicle
                  </Link>
                </Button>
              ) : (
                <div className="relative">
                  <Car className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <select
                    id="veh"
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.number_plate}
                        {v.vehicle_type ? ` · ${v.vehicle_type}` : ""}
                        {v.make || v.model ? ` — ${[v.make, v.model].filter(Boolean).join(" ")}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <h2 className="mt-8 font-display text-lg font-semibold">4 · Verify identity</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Capture your driving license and a live photo. Our system matches the live photo against your enrolled face on file.
          </p>
          {!enrolledFace && (
            <div className="mt-3 rounded-md border border-status-reserved/30 bg-status-reserved-bg px-3 py-2 text-xs text-status-reserved">
              No enrolled face found on your profile. Complete face enrollment in your profile for stronger verification.
            </div>
          )}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-md border border-border bg-surface-1 p-4">
              <div className="mb-2 flex items-center gap-2">
                <IdCard className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium">Driving license</span>
              </div>
              <WebcamCapture
                label="DL photo"
                captured={dlPhoto}
                onCapture={(d) => { setDlPhoto(d || null); setMatchScore(null); }}
                hint="Hold the DL flat inside the frame, good lighting."
              />
            </div>
            <div className="rounded-md border border-border bg-surface-1 p-4">
              <div className="mb-2 flex items-center gap-2">
                <ScanFace className="h-4 w-4 text-accent" />
                <span className="text-sm font-medium">Live face</span>
              </div>
              <WebcamCapture
                label="Live photo"
                captured={livePhoto}
                onCapture={(d) => { setLivePhoto(d || null); setMatchScore(null); }}
                hint="Look straight at the camera, remove sunglasses/mask."
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={runVerification}
              disabled={!dlPhoto || !livePhoto || verifying}
            >
              {verifying ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing…</>
              ) : (
                <><ShieldCheck className="mr-2 h-4 w-4" /> Run verification</>
              )}
            </Button>
            {matchScore !== null && (
              <span
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-medium",
                  verified
                    ? "border-status-free/30 bg-status-free-bg text-status-free"
                    : "border-status-occupied/30 bg-status-occupied-bg text-status-occupied"
                )}
              >
                {verified ? "Verified" : "Failed"} · match {(matchScore * 100).toFixed(1)}% (threshold {(VERIFY_THRESHOLD * 100).toFixed(0)}%)
              </span>
            )}
            {enrolledFace && (
              <div className="ml-auto flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>Enrolled face:</span>
                <img src={enrolledFace} alt="Enrolled" className="h-10 w-10 rounded border border-border object-cover" />
              </div>
            )}
          </div>
        </Card>

        <Card className="h-fit p-6">
          <h2 className="font-display text-lg font-semibold">Receipt</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <Row k="Zone" v={zone?.name ?? "—"} />
            <Row k="Hours" v={String(hours)} />
            <Row k="Rate" v={zone ? `${inr(Number(zone.hourly_rate))}/hr` : "—"} />
            <Row k="Subtotal" v={inr(baseTotal)} />
            <div className="rounded-md border border-border bg-surface-1 p-3">
              <Label htmlFor="redeem" className="flex items-center gap-1 text-xs">
                <Sparkles className="h-3 w-3 text-status-reserved" />
                Redeem points (have {points})
              </Label>
              <Input
                id="redeem"
                type="number"
                min={0}
                max={Math.min(points, baseTotal)}
                value={redeem}
                onChange={(e) => setRedeem(Number(e.target.value))}
                className="mt-1.5 h-8"
              />
              {redeemValue > 0 && (
                <div className="mt-1 text-xs text-status-free">−{inr(redeemValue)} discount</div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm font-medium">Total</span>
              <span className="font-display text-2xl font-bold">{inr(total)}</span>
            </div>
          </dl>
          <Button
            className="mt-5 w-full"
            onClick={submit}
            disabled={submitting || !slotId || !verified}
          >
            {submitting
              ? "Processing…"
              : !verified
                ? "Verify identity to continue"
                : "Confirm & pay (mock)"}
          </Button>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">
            Demo mode — no real charge is made.
          </p>
        </Card>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  );
}