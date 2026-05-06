import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { logAdminAction } from "@/lib/admin";
import { PLATE_REGEX } from "@/lib/format";
import { format } from "date-fns";

export default function AdminBlacklist() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [plate, setPlate] = useState("");
  const [reason, setReason] = useState("");

  const load = async () => {
    const { data } = await supabase.from("blacklist").select("*").order("created_at", { ascending: false });
    setItems(data ?? []);
  };

  useEffect(() => { load(); }, []);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const p = plate.trim().toUpperCase();
    if (!PLATE_REGEX.test(p)) return toast({ title: "Invalid plate", variant: "destructive" });
    if (!reason.trim()) return toast({ title: "Reason required", variant: "destructive" });
    const { error } = await supabase.from("blacklist").insert({ number_plate: p, reason: reason.trim(), added_by: user!.id });
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    if (user) await logAdminAction(user.id, "blacklist.add", "plate", p, { reason });
    setPlate(""); setReason("");
    toast({ title: "Plate blacklisted" });
    load();
  };

  const remove = async (row: any) => {
    await supabase.from("blacklist").delete().eq("id", row.id);
    if (user) await logAdminAction(user.id, "blacklist.remove", "plate", row.number_plate);
    load();
  };

  return (
    <>
      <PageHeader title="Blacklist" description="Plates denied entry at the toll gate." />
      <div className="grid gap-6 px-6 py-8 md:px-10 lg:grid-cols-3">
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold">Add to blacklist</h2>
          <form onSubmit={add} className="mt-3 space-y-3">
            <Input placeholder="MH-12-AB-1234" value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} className="font-mono uppercase" />
            <Input placeholder="Reason (visible to admins)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button type="submit" className="w-full">Add to blacklist</Button>
          </form>
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="bg-surface-1 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Plate</th>
                <th className="px-4 py-2 font-medium">Reason</th>
                <th className="px-4 py-2 font-medium">Added</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((b) => (
                <tr key={b.id} className="border-t border-border">
                  <td className="px-4 py-2 font-mono">{b.number_plate}</td>
                  <td className="px-4 py-2">{b.reason}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {format(new Date(b.created_at), "dd MMM yyyy HH:mm")}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Button size="icon" variant="ghost" onClick={() => remove(b)}>
                      <Trash2 className="h-4 w-4 text-status-occupied" />
                    </Button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={4} className="p-8 text-center text-sm text-muted-foreground">No blacklisted plates</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}