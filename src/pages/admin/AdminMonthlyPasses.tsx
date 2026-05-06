import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Ban, RefreshCw, IdCard, IndianRupee, Clock, AlertTriangle } from "lucide-react";
import { statusBadgeClass, type PassStatus } from "@/lib/passes";
import { format } from "date-fns";

type Pass = {
  id: string;
  pass_id: string;
  user_id: string;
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
  payment_status: string;
  created_at: string;
};

export default function AdminMonthlyPasses() {
  const [passes, setPasses] = useState<Pass[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await (supabase as any)
      .from("monthly_passes")
      .select("*")
      .order("created_at", { ascending: false });
    setPasses((data ?? []) as Pass[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const ch = (supabase as any)
      .channel("admin-mp")
      .on("postgres_changes", { event: "*", schema: "public", table: "monthly_passes" }, load)
      .subscribe();
    return () => {
      (supabase as any).removeChannel(ch);
    };
  }, []);

  const stats = useMemo(() => {
    const active = passes.filter((p) => p.status === "active");
    return {
      active: active.length,
      pending: passes.filter((p) => p.status === "pending").length,
      expired: passes.filter((p) => p.status === "expired").length,
      revenue: passes
        .filter((p) => p.payment_status === "paid")
        .reduce((a, p) => a + Number(p.amount), 0),
    };
  }, [passes]);

  const filtered = passes.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.vehicle_number.toLowerCase().includes(q) ||
      p.pass_id.toLowerCase().includes(q) ||
      p.owner_name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q)
    );
  });

  const update = async (p: Pass, status: PassStatus, action: string) => {
    const { error } = await (supabase as any)
      .from("monthly_passes")
      .update({ status })
      .eq("id", p.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    const { data: u } = await supabase.auth.getUser();
    if (u?.user) {
      await supabase.from("admin_audit").insert({
        admin_id: u.user.id,
        action,
        target_type: "monthly_pass",
        target_id: p.id,
        details: { pass_id: p.pass_id, status },
      });
    }
    toast.success(`Pass ${p.pass_id} ${status}`);
    load();
  };

  return (
    <>
      <PageHeader title="Monthly passes" description="Approve, suspend and monitor monthly parking passes." />
      <div className="space-y-6 px-6 py-8 md:px-10">
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="Active passes" value={stats.active} icon={<IdCard className="h-4 w-4" />} accent="text-status-free" />
          <StatCard label="Revenue" value={`₹${stats.revenue.toLocaleString("en-IN")}`} icon={<IndianRupee className="h-4 w-4" />} accent="text-primary" />
          <StatCard label="Pending approvals" value={stats.pending} icon={<Clock className="h-4 w-4" />} accent="text-status-reserved" />
          <StatCard label="Expired" value={stats.expired} icon={<AlertTriangle className="h-4 w-4" />} accent="text-status-maintenance" />
        </div>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b p-4">
            <Input
              className="max-w-sm"
              placeholder="Search by vehicle, pass ID, name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="text-xs text-muted-foreground">{filtered.length} of {passes.length}</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pass ID</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Valid till</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No passes found.</TableCell></TableRow>
              ) : (
                filtered.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">{p.pass_id}</TableCell>
                    <TableCell className="font-medium">{p.vehicle_number}<div className="text-xs text-muted-foreground">{p.vehicle_type}</div></TableCell>
                    <TableCell>{p.owner_name}<div className="text-xs text-muted-foreground">{p.email}</div></TableCell>
                    <TableCell>{p.duration_months}m</TableCell>
                    <TableCell>{p.end_date ? format(new Date(p.end_date), "dd MMM yyyy") : "—"}</TableCell>
                    <TableCell><Badge variant="secondary">{p.payment_status}</Badge></TableCell>
                    <TableCell><Badge className={statusBadgeClass(p.status)}>{p.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {p.status === "pending" && (
                          <>
                            <Button size="sm" variant="secondary" className="gap-1" onClick={() => update(p, "active", "approve_pass")}>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </Button>
                            <Button size="sm" variant="ghost" className="gap-1 text-destructive" onClick={() => update(p, "rejected", "reject_pass")}>
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </Button>
                          </>
                        )}
                        {p.status === "active" && (
                          <Button size="sm" variant="ghost" className="gap-1 text-destructive" onClick={() => update(p, "blocked", "block_pass")}>
                            <Ban className="h-3.5 w-3.5" /> Block
                          </Button>
                        )}
                        {(p.status === "blocked" || p.status === "rejected") && (
                          <Button size="sm" variant="secondary" className="gap-1" onClick={() => update(p, "active", "reactivate_pass")}>
                            <RefreshCw className="h-3.5 w-3.5" /> Reactivate
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </>
  );
}

function StatCard({ label, value, accent, icon }: { label: string; value: string | number; accent: string; icon: React.ReactNode }) {
  return (
    <Card className="p-5 shadow-soft transition-shadow hover:shadow-elevated">
      <div className={`flex items-center gap-2 text-xs uppercase tracking-wider ${accent}`}>{icon}{label}</div>
      <div className="mt-2 font-display text-3xl font-bold">{value}</div>
    </Card>
  );
}