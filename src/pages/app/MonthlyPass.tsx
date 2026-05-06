import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Download, RefreshCw, BellRing, ShieldCheck, IdCard, Calendar, CreditCard } from "lucide-react";
import {
  PASS_PRICING,
  buildPassQrPayload,
  computeEndDate,
  durationLabel,
  isExpiringSoon,
  passQrDataUrl,
  statusBadgeClass,
  type PassStatus,
} from "@/lib/passes";
import { format } from "date-fns";

type Pass = {
  id: string;
  pass_id: string;
  vehicle_number: string;
  vehicle_type: string;
  owner_name: string;
  phone: string;
  email: string;
  duration_months: number;
  amount: number;
  start_date: string | null;
  end_date: string | null;
  status: PassStatus;
  qr_payload: string | null;
  payment_status: string;
  created_at: string;
};

const VEHICLE_TYPES = ["Hatchback", "Sedan", "SUV", "Bike", "EV", "Truck"];

export default function MonthlyPass() {
  const { user } = useAuth();
  const [passes, setPasses] = useState<Pass[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [qrModal, setQrModal] = useState<{ pass: Pass; dataUrl: string } | null>(null);

  // Form state
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleType, setVehicleType] = useState("Sedan");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [duration, setDuration] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await (supabase as any)
      .from("monthly_passes")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setPasses((data ?? []) as Pass[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    if (!user) return;
    const ch = (supabase as any)
      .channel("mp-user")
      .on("postgres_changes", { event: "*", schema: "public", table: "monthly_passes", filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => {
      (supabase as any).removeChannel(ch);
    };
  }, [user]);

  const stats = useMemo(() => {
    return {
      active: passes.filter((p) => p.status === "active").length,
      pending: passes.filter((p) => p.status === "pending").length,
      expired: passes.filter((p) => p.status === "expired").length,
      total: passes.length,
    };
  }, [passes]);

  const expiringSoon = passes.filter((p) => p.status === "active" && isExpiringSoon(p.end_date));

  const submit = async () => {
    if (!user) return;
    if (!vehicleNumber || !ownerName || !phone || !email) {
      toast.error("Please fill in all fields");
      return;
    }
    setSubmitting(true);
    const amount = PASS_PRICING[duration];
    const start = new Date();
    const end = computeEndDate(start, duration);
    const startStr = format(start, "yyyy-MM-dd");
    const endStr = format(end, "yyyy-MM-dd");

    // Insert pending pass
    const { data: inserted, error } = await (supabase as any)
      .from("monthly_passes")
      .insert({
        user_id: user.id,
        vehicle_number: vehicleNumber.toUpperCase().trim(),
        vehicle_type: vehicleType,
        owner_name: ownerName,
        phone,
        email,
        duration_months: duration,
        amount,
        start_date: startStr,
        end_date: endStr,
      })
      .select("*")
      .single();

    if (error || !inserted) {
      setSubmitting(false);
      toast.error(error?.message ?? "Failed to create pass");
      return;
    }

    // Mock payment + activate
    const txRef = `MP-TX-${Date.now()}`;
    await (supabase as any).from("monthly_pass_payments").insert({
      pass_id: inserted.id,
      user_id: user.id,
      amount,
      method: "mock_card",
      status: "paid",
      transaction_ref: txRef,
    });

    const qrPayload = buildPassQrPayload(inserted.pass_id, inserted.vehicle_number, endStr);
    await (supabase as any)
      .from("monthly_passes")
      .update({
        status: "active",
        payment_status: "paid",
        payment_ref: txRef,
        qr_payload: qrPayload,
      })
      .eq("id", inserted.id);

    toast.success(`Pass ${inserted.pass_id} activated!`);
    setSubmitting(false);
    setOpen(false);
    setVehicleNumber("");
    setOwnerName("");
    setPhone("");
    load();
  };

  const renew = async (p: Pass) => {
    if (!user) return;
    const amount = PASS_PRICING[p.duration_months];
    const start = new Date();
    const end = computeEndDate(start, p.duration_months);
    const { data: inserted } = await (supabase as any)
      .from("monthly_passes")
      .insert({
        user_id: user.id,
        vehicle_number: p.vehicle_number,
        vehicle_type: p.vehicle_type,
        owner_name: p.owner_name,
        phone: p.phone,
        email: p.email,
        duration_months: p.duration_months,
        amount,
        start_date: format(start, "yyyy-MM-dd"),
        end_date: format(end, "yyyy-MM-dd"),
      })
      .select("*")
      .single();
    if (!inserted) return;
    const txRef = `MP-TX-${Date.now()}`;
    await (supabase as any).from("monthly_pass_payments").insert({
      pass_id: inserted.id,
      user_id: user.id,
      amount,
      status: "paid",
      transaction_ref: txRef,
    });
    await (supabase as any)
      .from("monthly_passes")
      .update({
        status: "active",
        payment_status: "paid",
        payment_ref: txRef,
        qr_payload: buildPassQrPayload(inserted.pass_id, inserted.vehicle_number, format(end, "yyyy-MM-dd")),
      })
      .eq("id", inserted.id);
    toast.success("Pass renewed");
    load();
  };

  const showQr = async (p: Pass) => {
    const payload = p.qr_payload ?? buildPassQrPayload(p.pass_id, p.vehicle_number, p.end_date ?? "");
    const dataUrl = await passQrDataUrl(payload);
    setQrModal({ pass: p, dataUrl });
  };

  const downloadQr = (dataUrl: string, name: string) => {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${name}.png`;
    a.click();
  };

  const filterBy = (s: PassStatus | "all") => (s === "all" ? passes : passes.filter((p) => p.status === s));

  return (
    <>
      <PageHeader title="Monthly Pass" description="Buy, renew and manage your monthly parking passes.">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Apply for new pass
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Apply for monthly pass</DialogTitle>
              <DialogDescription>Fill in details and complete payment to activate instantly.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <Label>Vehicle number</Label>
                  <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="MH12AB1234" />
                </div>
                <div>
                  <Label>Vehicle type</Label>
                  <Select value={vehicleType} onValueChange={setVehicleType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {VEHICLE_TYPES.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Owner name</Label>
                <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <Label>Phone</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Duration</Label>
                <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 3, 6, 12].map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {durationLabel(m)} — ₹{PASS_PRICING[m].toLocaleString("en-IN")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="rounded-md border bg-surface-1 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Total payable</span>
                  <span className="font-display text-lg font-bold">₹{PASS_PRICING[duration].toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={submit} disabled={submitting} className="gap-2">
                <CreditCard className="h-4 w-4" />
                {submitting ? "Processing..." : "Pay & activate"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="space-y-6 px-6 py-8 md:px-10">
        {expiringSoon.length > 0 && (
          <Card className="flex items-start gap-3 border-status-reserved/30 bg-status-reserved-bg p-4">
            <BellRing className="mt-0.5 h-5 w-5 text-status-reserved" />
            <div className="text-sm">
              <div className="font-semibold text-status-reserved">Renewal reminder</div>
              <div className="text-muted-foreground">
                {expiringSoon.length} pass{expiringSoon.length > 1 ? "es" : ""} expiring within 7 days. Renew to avoid lapse.
              </div>
            </div>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="Active passes" value={stats.active} accent="text-status-free" icon={<ShieldCheck className="h-4 w-4" />} />
          <StatCard label="Pending" value={stats.pending} accent="text-status-reserved" icon={<RefreshCw className="h-4 w-4" />} />
          <StatCard label="Expired" value={stats.expired} accent="text-status-maintenance" icon={<Calendar className="h-4 w-4" />} />
          <StatCard label="Total purchased" value={stats.total} accent="text-primary" icon={<IdCard className="h-4 w-4" />} />
        </div>

        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="expired">Expired</TabsTrigger>
          </TabsList>
          {(["all", "active", "pending", "expired"] as const).map((tab) => (
            <TabsContent key={tab} value={tab} className="space-y-4">
              {loading ? (
                <div className="text-sm text-muted-foreground">Loading...</div>
              ) : filterBy(tab).length === 0 ? (
                <Card className="p-10 text-center text-sm text-muted-foreground">No passes here yet.</Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filterBy(tab).map((p) => (
                    <PassCard key={p.id} pass={p} onShowQr={() => showQr(p)} onRenew={() => renew(p)} />
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <Dialog open={!!qrModal} onOpenChange={(v) => !v && setQrModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Digital pass</DialogTitle>
            <DialogDescription>Show this at entry. Operators can scan to verify.</DialogDescription>
          </DialogHeader>
          {qrModal && (
            <div className="space-y-3">
              <div className="rounded-lg border bg-card p-4 text-center">
                <div className="font-mono text-sm text-muted-foreground">{qrModal.pass.pass_id}</div>
                <div className="font-display text-xl font-bold">{qrModal.pass.vehicle_number}</div>
                <div className="text-xs text-muted-foreground">
                  Valid till {qrModal.pass.end_date ? format(new Date(qrModal.pass.end_date), "dd MMM yyyy") : "—"}
                </div>
                <img src={qrModal.dataUrl} alt="Pass QR" className="mx-auto mt-3 h-56 w-56" />
              </div>
              <Button className="w-full gap-2" onClick={() => downloadQr(qrModal.dataUrl, qrModal.pass.pass_id)}>
                <Download className="h-4 w-4" /> Download
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function StatCard({
  label,
  value,
  accent,
  icon,
}: {
  label: string;
  value: number;
  accent: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="p-5 shadow-soft transition-shadow hover:shadow-elevated">
      <div className={`flex items-center gap-2 text-xs uppercase tracking-wider ${accent}`}>
        {icon}
        {label}
      </div>
      <div className="mt-2 font-display text-3xl font-bold">{value}</div>
    </Card>
  );
}

function PassCard({
  pass,
  onShowQr,
  onRenew,
}: {
  pass: Pass;
  onShowQr: () => void;
  onRenew: () => void;
}) {
  const expiring = pass.status === "active" && isExpiringSoon(pass.end_date);
  return (
    <Card className="overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-elevated">
      <div className="bg-gradient-hero p-5 text-primary-foreground">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-primary-foreground/70">SmartPark Monthly Pass</span>
          <Badge className={statusBadgeClass(pass.status)}>{pass.status}</Badge>
        </div>
        <div className="mt-3 font-display text-2xl font-bold">{pass.vehicle_number}</div>
        <div className="font-mono text-xs text-primary-foreground/80">{pass.pass_id}</div>
      </div>
      <div className="space-y-2 p-5 text-sm">
        <Row label="Owner" value={pass.owner_name} />
        <Row label="Type" value={pass.vehicle_type} />
        <Row label="Duration" value={durationLabel(pass.duration_months)} />
        <Row label="Valid" value={pass.end_date ? format(new Date(pass.end_date), "dd MMM yyyy") : "—"} />
        <Row label="Amount" value={`₹${Number(pass.amount).toLocaleString("en-IN")}`} />
        {expiring && <div className="rounded-md bg-status-reserved-bg px-2 py-1 text-xs text-status-reserved">Expiring soon — renew now</div>}
        <div className="flex gap-2 pt-2">
          {pass.status === "active" && (
            <Button size="sm" variant="secondary" className="flex-1 gap-1" onClick={onShowQr}>
              <IdCard className="h-3.5 w-3.5" /> View QR
            </Button>
          )}
          {(pass.status === "expired" || expiring) && (
            <Button size="sm" className="flex-1 gap-1" onClick={onRenew}>
              <RefreshCw className="h-3.5 w-3.5" /> Renew
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}