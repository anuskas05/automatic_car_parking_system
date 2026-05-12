import FaceRecognition from "@/components/FaceRecognition";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { inr } from "@/lib/format";
import { CalendarPlus, Sparkles, Car, Activity } from "lucide-react";
import { format } from "date-fns";
import { ref, onValue } from "firebase/database";
import { database } from "../../firebase";

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [points, setPoints] = useState(0);
  const [activeFree, setActiveFree] = useState(0);
const [slotStatus, setSlotStatus] = useState("");
const [gateStatus, setGateStatus] = useState("");
  useEffect(() => {

  const slotRef = ref(database, "slot1");

  onValue(slotRef, (snapshot) => {

    setSlotStatus(snapshot.val());

  });

  const gateRef = ref(database, "gate");

  onValue(gateRef, (snapshot) => {

    setGateStatus(snapshot.val());

  });

}, []);

useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      setProfile(p);
      const { data: b } = await supabase
        .from("bookings")
        .select("*, parking_zones(name, code)")
        .eq("user_id", user.id)
        .order("start_time", { ascending: false })
        .limit(5);
      setBookings(b ?? []);
      const { data: r } = await supabase.from("rewards_ledger").select("points").eq("user_id", user.id);
      setPoints((r ?? []).reduce((a, x) => a + x.points, 0));
      const { count } = await supabase.from("parking_slots").select("*", { count: "exact", head: true }).eq("status", "free");
      setActiveFree(count ?? 0);
    })();
}, [user]);

  return (
  <>
    <PageHeader
      title={`Welcome back${profile?.display_name ? `, ${profile.display_name}` : ""}`}
      description={`System ID · ${profile?.system_user_id ?? "—"}`}
    >
      <Button asChild>
        <Link to="/app/book">
          <CalendarPlus className="h-4 w-4" /> Book a slot
        </Link>
      </Button>
    </PageHeader>

    <div className="grid gap-4 px-6 py-8 md:px-10 lg:grid-cols-4">

      <Stat
        icon={Activity}
        label="Free slots right now"
        value={activeFree}
        accent="text-status-free"
      />

      <Stat
        icon={Sparkles}
        label="Reward points"
        value={points}
        accent="text-status-reserved"
      />

      <Stat
        icon={Car}
        label="Your bookings"
        value={bookings.length}
        accent="text-accent"
      />

      <Stat
        icon={CalendarPlus}
        label="Status"
        value={profile?.suspended ? "Suspended" : "Active"}
        accent={profile?.suspended ? "text-status-occupied" : "text-status-free"}
      />

      <Stat
        icon={Car}
        label="Slot Status"
        value={slotStatus}
        accent="text-status-free"
      />

      <Stat
        icon={Activity}
        label="Gate Status"
        value={gateStatus}
        accent="text-accent"
      />

    </div>

    {/* FACE RECOGNITION SECTION */}

    <section className="px-6 pb-12 md:px-10">
      <h2 className="mb-4 font-display text-xl font-semibold">
        Face Recognition Access
      </h2>

      <Card className="p-6 border-border">
        <FaceRecognition />
      </Card>
    </section>

    {/* RECENT BOOKINGS */}

    <section className="px-6 pb-12 md:px-10">

      <h2 className="mb-3 font-display text-xl font-semibold">
        Recent bookings
      </h2>

      <Card className="overflow-hidden border-border">

        {bookings.length === 0 ? (

          <div className="p-10 text-center text-sm text-muted-foreground">
            No bookings yet.

            <Link
              className="text-foreground underline"
              to="/app/book"
            >
              {" "}Book your first slot
            </Link>.
          </div>

        ) : (

          <table className="w-full text-sm">

            <thead className="bg-surface-1 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Booking</th>
                <th className="px-4 py-2 font-medium">Zone</th>
                <th className="px-4 py-2 font-medium">Window</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>

            <tbody>

              {bookings.map((b) => (

                <tr key={b.id} className="border-t border-border">

                  <td className="px-4 py-3 font-mono text-xs">
                    {b.id.slice(0, 8)}
                  </td>

                  <td className="px-4 py-3">
                    {b.parking_zones?.name}
                  </td>

                  <td className="px-4 py-3">
                    {format(new Date(b.start_time), "dd MMM HH:mm")}
                    {" → "}
                    {format(new Date(b.end_time), "HH:mm")}
                  </td>

                  <td className="px-4 py-3">
                    <span className="rounded border border-border bg-surface-1 px-2 py-0.5 text-xs">
                      {b.status}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right font-medium">
                    {inr(Number(b.total_amount))}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        )}

      </Card>

    </section>

  </>
);
}

function Stat({ icon: Icon, label, value, accent }: any) {
  return (
    <Card className="p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <div className={`mt-3 font-display text-3xl font-bold ${accent}`}>{value}</div>
    </Card>
    
  );
}