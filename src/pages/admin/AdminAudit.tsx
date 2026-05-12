import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import FaceRecognition from "@/components/FaceRecognition";
export default function AdminAudit() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    supabase
      .from("admin_audit")
      .select("*, profiles!admin_audit_admin_id_fkey(display_name, system_user_id)")
      .order("created_at", { ascending: false })
      .limit(300)
      .then(({ data }) => setItems((data as any[]) ?? []));
  }, []);

  return (
    <>
    <div>
    <FaceRecognition />
  </div>
      <PageHeader title="Audit log" description="Every admin action recorded for compliance." />
      <div className="px-6 py-8 md:px-10">
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-1 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Time</th>
                <th className="px-4 py-2 font-medium">Admin</th>
                <th className="px-4 py-2 font-medium">Action</th>
                <th className="px-4 py-2 font-medium">Target</th>
                <th className="px-4 py-2 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id} className="border-t border-border align-top">
                  <td className="px-4 py-2 text-xs">{format(new Date(a.created_at), "dd MMM HH:mm:ss")}</td>
                  <td className="px-4 py-2 text-xs">
                    <div>{a.profiles?.display_name ?? "—"}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">{a.profiles?.system_user_id}</div>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">{a.action}</td>
                  <td className="px-4 py-2 font-mono text-xs">{a.target_type ?? "—"} · {a.target_id?.slice(0, 8) ?? "—"}</td>
                  <td className="px-4 py-2 font-mono text-[11px] text-muted-foreground">
                    {a.details ? JSON.stringify(a.details) : "—"}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-sm text-muted-foreground">No actions recorded yet</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}