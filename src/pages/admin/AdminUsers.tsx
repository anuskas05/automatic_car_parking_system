import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/admin";
import { Search, X, ShieldOff, ShieldCheck } from "lucide-react";

export default function AdminUsers() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [licenses, setLicenses] = useState<Record<string, any>>({});
  const [vehicles, setVehicles] = useState<Record<string, any[]>>({});
  const [roles, setRoles] = useState<Record<string, string[]>>({});
  const [filter, setFilter] = useState("");
  const [active, setActive] = useState<any>(null);

  const load = async () => {
    const [{ data: p }, { data: l }, { data: v }, { data: r }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("driving_licenses").select("*"),
      supabase.from("vehicles").select("*"),
      supabase.from("user_roles").select("*"),
    ]);
    setProfiles(p ?? []);
    const lm: Record<string, any> = {};
    (l ?? []).forEach((row: any) => { lm[row.user_id] = row; });
    setLicenses(lm);
    const vm: Record<string, any[]> = {};
    (v ?? []).forEach((row: any) => {
      (vm[row.user_id] ||= []).push(row);
    });
    setVehicles(vm);
    const rm: Record<string, string[]> = {};
    (r ?? []).forEach((row: any) => {
      (rm[row.user_id] ||= []).push(row.role);
    });
    setRoles(rm);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = filter.toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) =>
      (p.display_name ?? "").toLowerCase().includes(q) ||
      (p.system_user_id ?? "").toLowerCase().includes(q) ||
      (vehicles[p.id] ?? []).some((v: any) => v.number_plate.toLowerCase().includes(q)),
    );
  }, [profiles, filter, vehicles]);

  const toggleSuspend = async (p: any) => {
    const next = !p.suspended;
    await supabase.from("profiles").update({ suspended: next }).eq("id", p.id);
    if (user) await logAdminAction(user.id, next ? "user.suspend" : "user.unsuspend", "user", p.id);
    toast({ title: next ? "User suspended" : "User restored" });
    setActive({ ...active, suspended: next });
    load();
  };

  return (
    <>
      <PageHeader title="Users" description={`${profiles.length} registered`} />
      <div className="space-y-4 px-6 py-8 md:px-10">
        <Card className="p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, system ID, or plate…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="pl-9"
            />
          </div>
        </Card>

        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-1 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">System ID</th>
                <th className="px-4 py-2 font-medium">Roles</th>
                <th className="px-4 py-2 font-medium">Vehicles</th>
                <th className="px-4 py-2 font-medium">DL</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-t border-border hover:bg-surface-1/60">
                  <td className="px-4 py-2">{p.display_name ?? "—"}</td>
                  <td className="px-4 py-2 font-mono text-xs">{p.system_user_id}</td>
                  <td className="px-4 py-2 text-xs">{(roles[p.id] ?? ["user"]).join(", ")}</td>
                  <td className="px-4 py-2 text-xs">{vehicles[p.id]?.length ?? 0}</td>
                  <td className="px-4 py-2 text-xs">{licenses[p.id] ? "On file" : "Missing"}</td>
                  <td className="px-4 py-2">
                    <span className={`rounded px-2 py-0.5 text-xs ${
                      p.suspended ? "bg-status-occupied-bg text-status-occupied" : "bg-status-free-bg text-status-free"
                    }`}>
                      {p.suspended ? "Suspended" : "Active"}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Button size="sm" variant="ghost" onClick={() => setActive(p)}>View</Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-sm text-muted-foreground">No users</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>

      {active && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-foreground/40 p-4" onClick={() => setActive(null)}>
          <Card className="my-8 w-full max-w-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase text-muted-foreground">{active.system_user_id}</div>
                <h3 className="font-display text-xl font-bold">{active.display_name ?? "—"}</h3>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setActive(null)}><X className="h-4 w-4" /></Button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Driving license</div>
                {licenses[active.id] ? (
                  <dl className="mt-2 space-y-1 text-sm">
                    <div><span className="text-muted-foreground">Number: </span><span className="font-mono">{licenses[active.id].license_number}</span></div>
                    <div><span className="text-muted-foreground">Name: </span>{licenses[active.id].name_on_license}</div>
                    <div><span className="text-muted-foreground">Expiry: </span>{licenses[active.id].expiry_date ?? "—"}</div>
                    <div><span className="text-muted-foreground">Verified: </span>{licenses[active.id].verified ? "Yes (mocked)" : "No"}</div>
                  </dl>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Not provided.</p>
                )}
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Face on file</div>
                {active.face_photo_url ? (
                  <img src={active.face_photo_url} alt="Face" className="mt-2 h-32 w-32 rounded-md border border-border object-cover" />
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Not enrolled.</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vehicles</div>
              <ul className="mt-2 space-y-1 text-sm">
                {(vehicles[active.id] ?? []).map((v: any) => (
                  <li key={v.id} className="flex items-center justify-between rounded border border-border bg-surface-1 px-3 py-1.5">
                    <span className="font-mono">{v.number_plate}</span>
                    <span className="text-[10px] uppercase text-muted-foreground">
                      {v.vehicle_type}{v.is_primary ? " · primary" : ""}
                    </span>
                  </li>
                ))}
                {(vehicles[active.id] ?? []).length === 0 && <li className="text-sm text-muted-foreground">None</li>}
              </ul>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
              <Button variant={active.suspended ? "default" : "destructive"} onClick={() => toggleSuspend(active)}>
                {active.suspended ? <><ShieldCheck className="mr-2 h-4 w-4" /> Restore user</> : <><ShieldOff className="mr-2 h-4 w-4" /> Suspend user</>}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}