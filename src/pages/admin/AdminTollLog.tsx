import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { inr } from "@/lib/format";
import { format } from "date-fns";

export default function AdminTollLog() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    supabase
      .from("toll_log")
      .select("*, parking_zones(name, code), profiles!toll_log_user_id_fkey(display_name, system_user_id)")
      .order("created_at", { ascending: false })
      .limit(200)
      .then(({ data }) => setItems((data as any[]) ?? []));
  }, []);

  return (
    <>
      <PageHeader title="Toll log" description="Entries and exits captured by ANPR (mocked)." />
      <div className="px-6 py-8 md:px-10">
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-1 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Time</th>
                <th className="px-4 py-2 font-medium">Direction</th>
                <th className="px-4 py-2 font-medium">Plate</th>
                <th className="px-4 py-2 font-medium">Match</th>
                <th className="px-4 py-2 font-medium">User</th>
                <th className="px-4 py-2 font-medium">Zone</th>
                <th className="px-4 py-2 text-right font-medium">Charge</th>
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id} className="border-t border-border">
                  <td className="px-4 py-2 text-xs">{format(new Date(t.created_at), "dd MMM HH:mm:ss")}</td>
                  <td className="px-4 py-2">
                    <span className={`rounded px-2 py-0.5 text-xs ${
                      t.direction === "entry"
                        ? "bg-status-free-bg text-status-free"
                        : "bg-status-reserved-bg text-status-reserved"
                    }`}>{t.direction}</span>
                  </td>
                  <td className="px-4 py-2 font-mono">{t.plate_recognized}</td>
                  <td className="px-4 py-2 font-mono text-xs">
                    {t.face_match_score != null ? `${(t.face_match_score * 100).toFixed(1)}%` : "—"}
                  </td>
                  <td className="px-4 py-2 text-xs">{t.profiles?.display_name ?? "—"}</td>
                  <td className="px-4 py-2 text-xs">{t.parking_zones?.code ?? "—"}</td>
                  <td className="px-4 py-2 text-right">{inr(Number(t.charge))}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={7} className="p-8 text-center text-sm text-muted-foreground">No toll events yet</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}