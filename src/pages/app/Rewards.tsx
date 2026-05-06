import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { Sparkles, Trophy } from "lucide-react";

function tierFor(points: number) {
  if (points >= 1000) return { name: "Platinum", color: "text-status-reserved" };
  if (points >= 500) return { name: "Gold", color: "text-status-reserved" };
  if (points >= 100) return { name: "Silver", color: "text-muted-foreground" };
  return { name: "Bronze", color: "text-muted-foreground" };
}

export default function Rewards() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<any[]>([]);
  const total = entries.reduce((a, x) => a + x.points, 0);
  const tier = tierFor(total);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("rewards_ledger")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setEntries(data ?? []));
  }, [user]);

  return (
    <>
      <PageHeader title="Rewards" description="Earn 10 points per ₹100 spent. 1 point = ₹1 off your next booking." />
      <div className="grid gap-6 px-6 py-8 md:px-10 lg:grid-cols-3">
        <Card className="bg-gradient-hero p-6 text-primary-foreground shadow-elevated">
          <Sparkles className="h-6 w-6" />
          <div className="mt-4 text-xs uppercase tracking-wider text-primary-foreground/70">Balance</div>
          <div className="font-display text-5xl font-bold">{total}</div>
          <div className="mt-1 text-sm text-primary-foreground/80">points</div>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded border border-primary-foreground/30 px-2 py-1 text-xs">
            <Trophy className="h-3 w-3" /> {tier.name} tier
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Activity</h2>
          <div className="mt-3 divide-y divide-border">
            {entries.length === 0 && <div className="py-6 text-sm text-muted-foreground">No activity yet.</div>}
            {entries.map((e) => (
              <div key={e.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <div>{e.reason}</div>
                  <div className="text-xs text-muted-foreground">{format(new Date(e.created_at), "dd MMM yyyy HH:mm")}</div>
                </div>
                <div className={`font-mono text-base font-semibold ${e.points >= 0 ? "text-status-free" : "text-status-occupied"}`}>
                  {e.points >= 0 ? "+" : ""}{e.points}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}