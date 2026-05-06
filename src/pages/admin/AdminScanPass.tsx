import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { ScanLine, CheckCircle2, XCircle } from "lucide-react";
import { statusBadgeClass, type PassStatus } from "@/lib/passes";
import { format } from "date-fns";

export default function AdminScanPass() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const verify = async () => {
    setError(null);
    setResult(null);
    if (!query.trim()) return;
    setLoading(true);
    let passId = query.trim();
    let vehicle: string | null = null;
    try {
      const parsed = JSON.parse(passId);
      if (parsed?.t === "smartpark.mp") {
        passId = parsed.id;
        vehicle = parsed.v;
      }
    } catch {}
    const { data } = await (supabase as any)
      .from("monthly_passes")
      .select("*")
      .or(`pass_id.eq.${passId},vehicle_number.eq.${passId.toUpperCase()}`)
      .limit(1)
      .maybeSingle();
    setLoading(false);
    if (!data) {
      setError("Pass not found");
      return;
    }
    if (vehicle && data.vehicle_number !== vehicle) {
      setError("QR vehicle mismatch");
      return;
    }
    setResult(data);
  };

  const valid = result && result.status === "active" && result.end_date && new Date(result.end_date) >= new Date();

  return (
    <>
      <PageHeader title="Scan monthly pass" description="Verify a monthly pass by QR payload, pass ID or vehicle number." />
      <div className="grid gap-6 px-6 py-8 md:px-10 lg:grid-cols-2">
        <Card className="p-6">
          <Label>Pass ID, vehicle, or QR payload</Label>
          <div className="mt-2 flex gap-2">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="MP-26-001000 or MH12AB1234" />
            <Button onClick={verify} disabled={loading} className="gap-2"><ScanLine className="h-4 w-4" /> Verify</Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Operators can paste the scanned QR JSON or type a pass ID directly.</p>
        </Card>
        <Card className="p-6">
          {error && (
            <div className="flex items-center gap-2 rounded-md bg-status-occupied-bg px-3 py-2 text-status-occupied">
              <XCircle className="h-4 w-4" /> {error}
            </div>
          )}
          {result && (
            <div className="space-y-3">
              <div className={`flex items-center gap-2 rounded-md px-3 py-2 ${valid ? "bg-status-free-bg text-status-free" : "bg-status-occupied-bg text-status-occupied"}`}>
                {valid ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {valid ? "Valid pass" : "Invalid / not active"}
              </div>
              <div className="grid gap-1 text-sm">
                <Row label="Pass ID" value={result.pass_id} mono />
                <Row label="Vehicle" value={result.vehicle_number} />
                <Row label="Owner" value={result.owner_name} />
                <Row label="Type" value={result.vehicle_type} />
                <Row label="Valid till" value={result.end_date ? format(new Date(result.end_date), "dd MMM yyyy") : "—"} />
                <div className="flex justify-between"><span className="text-muted-foreground">Status</span><Badge className={statusBadgeClass(result.status as PassStatus)}>{result.status}</Badge></div>
              </div>
            </div>
          )}
          {!result && !error && <div className="text-sm text-muted-foreground">No scan yet.</div>}
        </Card>
      </div>
    </>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className={mono ? "font-mono" : "font-medium"}>{value}</span>
    </div>
  );
}