import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { PLATE_REGEX } from "@/lib/format";
import { Trash2, Star, Save } from "lucide-react";

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [license, setLicense] = useState<any>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [newPlate, setNewPlate] = useState("");
  const [newVehicleType, setNewVehicleType] = useState("Sedan");
  const [newPwd, setNewPwd] = useState("");

  // editable DL fields
  const [dlNumber, setDlNumber] = useState("");
  const [dlName, setDlName] = useState("");
  const [dlExpiry, setDlExpiry] = useState("");
  const [savingDL, setSavingDL] = useState(false);

  const load = async () => {
    if (!user) return;
    const [{ data: p }, { data: l }, { data: v }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("driving_licenses").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("vehicles").select("*").eq("user_id", user.id).order("created_at"),
    ]);
    setProfile(p);
    setLicense(l);
    setVehicles(v ?? []);
    setDlNumber(l?.license_number ?? "");
    setDlName(l?.name_on_license ?? "");
    setDlExpiry(l?.expiry_date ?? "");
  };

  useEffect(() => { load(); }, [user]);

  const addVehicle = async (e: FormEvent) => {
    e.preventDefault();
    const plate = newPlate.trim().toUpperCase();
    if (!PLATE_REGEX.test(plate)) return toast({ title: "Invalid plate (e.g. MH-12-AB-1234)", variant: "destructive" });
    if (vehicles.some((v) => v.number_plate === plate)) {
      return toast({ title: "Plate already added", variant: "destructive" });
    }
    const { error } = await supabase.from("vehicles").insert({
      user_id: user!.id,
      number_plate: plate,
      vehicle_type: newVehicleType,
      is_primary: vehicles.length === 0,
    });
    if (error) return toast({ title: "Could not add vehicle", description: error.message, variant: "destructive" });
    setNewPlate("");
    setNewVehicleType("Sedan");
    load();
  };

  const removeVehicle = async (id: string, isPrimary: boolean) => {
    if (!confirm("Remove this vehicle?")) return;
    const { error } = await supabase.from("vehicles").delete().eq("id", id);
    if (error) return toast({ title: "Could not remove", description: error.message, variant: "destructive" });
    // promote next vehicle to primary if we removed the primary one
    if (isPrimary) {
      const next = vehicles.find((v) => v.id !== id);
      if (next) await supabase.from("vehicles").update({ is_primary: true }).eq("id", next.id);
    }
    load();
  };

  const setPrimary = async (id: string) => {
    await supabase.from("vehicles").update({ is_primary: false }).eq("user_id", user!.id);
    await supabase.from("vehicles").update({ is_primary: true }).eq("id", id);
    load();
  };

  const saveDL = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (dlNumber.trim().length < 6) {
      return toast({ title: "Enter a valid license number", variant: "destructive" });
    }
    if (!dlName.trim()) {
      return toast({ title: "Enter the name on the license", variant: "destructive" });
    }
    if (dlExpiry && new Date(dlExpiry) < new Date(new Date().toDateString())) {
      return toast({ title: "License is expired", description: "Pick a future expiry date", variant: "destructive" });
    }
    setSavingDL(true);
    const { error } = await supabase.from("driving_licenses").upsert(
      {
        user_id: user.id,
        license_number: dlNumber.trim(),
        name_on_license: dlName.trim(),
        expiry_date: dlExpiry || null,
        verified: true, // mocked
      },
      { onConflict: "user_id" },
    );
    setSavingDL(false);
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    toast({ title: "License saved", description: "AI Vision: Simulated — auto-verified for demo." });
    load();
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    setNewPwd("");
    toast({ title: "Password updated" });
  };

  const dlExpired = license?.expiry_date && new Date(license.expiry_date) < new Date(new Date().toDateString());

  return (
    <>
      <PageHeader title="Profile" description={`System ID · ${profile?.system_user_id ?? "—"}`} />
      <div className="grid gap-6 px-6 py-8 md:px-10 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold">Account</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <Row k="Display name" v={profile?.display_name ?? "—"} />
            <Row k="Email" v={user?.email ?? "—"} />
            <Row k="System ID" v={profile?.system_user_id ?? "—"} mono />
            <Row k="Status" v={profile?.suspended ? "Suspended" : "Active"} />
          </dl>

          {profile?.face_photo_url && (
            <div className="mt-4">
              <Label className="text-xs uppercase text-muted-foreground">Face on file</Label>
              <img src={profile.face_photo_url} alt="Face" className="mt-2 h-32 w-32 rounded-md border border-border object-cover" />
            </div>
          )}

          <form onSubmit={changePassword} className="mt-6 space-y-2 border-t border-border pt-4">
            <Label htmlFor="pwd">Change password</Label>
            <div className="flex gap-2">
              <Input id="pwd" type="password" minLength={6} required value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
              <Button type="submit" variant="secondary">Update</Button>
            </div>
          </form>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Driving license</h2>
            <span className="rounded border border-status-reserved/30 bg-status-reserved-bg px-2 py-0.5 text-[10px] font-medium text-status-reserved">
              AI Vision: Simulated
            </span>
          </div>
          {dlExpired && (
            <p className="mt-2 rounded-md border border-status-occupied/30 bg-status-occupied-bg px-3 py-1.5 text-xs text-status-occupied">
              This license expired on {license.expiry_date}. Update the expiry date below.
            </p>
          )}
          <form onSubmit={saveDL} className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="dlnum">License number</Label>
              <Input
                id="dlnum"
                value={dlNumber}
                onChange={(e) => setDlNumber(e.target.value)}
                placeholder="MH1420180012345"
                className="font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dlname">Name on license</Label>
              <Input id="dlname" value={dlName} onChange={(e) => setDlName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dlexp">Expiry date</Label>
              <Input id="dlexp" type="date" value={dlExpiry} onChange={(e) => setDlExpiry(e.target.value)} />
            </div>
            <div className="sm:col-span-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Status: {license?.verified ? "Verified (mocked)" : "Not verified"}
              </span>
              <Button type="submit" size="sm" disabled={savingDL}>
                <Save className="mr-1.5 h-3.5 w-3.5" />
                {savingDL ? "Saving…" : license ? "Update license" : "Save license"}
              </Button>
            </div>
          </form>

          <div className="mt-6 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Vehicles</h2>
            <span className="text-xs text-muted-foreground">{vehicles.length} on file</span>
          </div>
          {vehicles.length === 0 ? (
            <p className="mt-2 rounded border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
              No vehicles yet. Add one below.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {vehicles.map((v) => (
                <li key={v.id} className="flex items-center justify-between rounded border border-border bg-surface-1 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono">{v.number_plate}</span>
                    {v.vehicle_type && (
                      <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
                        {v.vehicle_type}
                      </span>
                    )}
                    {v.is_primary && (
                      <span className="rounded bg-status-free-bg px-1.5 py-0.5 text-[10px] uppercase text-status-free">
                        primary
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {!v.is_primary && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        title="Set as primary"
                        onClick={() => setPrimary(v.id)}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-status-occupied hover:text-status-occupied"
                      title="Remove vehicle"
                      onClick={() => removeVehicle(v.id, v.is_primary)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={addVehicle} className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <Input placeholder="MH-12-AB-1234" value={newPlate} onChange={(e) => setNewPlate(e.target.value.toUpperCase())} className="font-mono uppercase" />
            <select
              value={newVehicleType}
              onChange={(e) => setNewVehicleType(e.target.value)}
              className="flex h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {["Hatchback", "Sedan", "SUV", "MUV", "Coupe", "Pickup", "Van", "Bike", "Other"].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <Button type="submit" variant="secondary">Add</Button>
          </form>
        </Card>
      </div>
    </>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className={mono ? "font-mono" : ""}>{v}</dd>
    </div>
  );
}