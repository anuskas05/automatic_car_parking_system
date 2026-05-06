import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Card } from "@/components/ui/card";

export default function About() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="container py-16">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          System overview
        </div>
        <h1 className="mt-2 max-w-3xl font-display text-4xl font-bold">How SmartPark works</h1>
        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
          A condensed walkthrough of the SRS-defined functional requirements (FR-01 → FR-10) and
          how each is implemented in this platform.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[
            { id: "FR-01", t: "User registration", d: "Email + password signup auto-provisions a system user ID and default role." },
            { id: "FR-02", t: "Driving license capture", d: "Upload + mocked validation. AI Vision badge denotes simulated OCR." },
            { id: "FR-03", t: "Number plate format check", d: "Regex enforced (e.g. MH-12-AB-1234) before booking." },
            { id: "FR-04", t: "Face enrollment", d: "Browser camera capture. Recognition pipeline mocked." },
            { id: "FR-05", t: "Authentication & roles", d: "Lovable Cloud auth + RLS policies + has_role() definer function." },
            { id: "FR-06", t: "Slot booking", d: "Pick zone → time → slot → mock payment → receipt." },
            { id: "FR-07", t: "Live availability", d: "Realtime slot status fed by ESP32 webhook." },
            { id: "FR-08", t: "Rewards", d: "Points per booking, redeemable against future bookings." },
            { id: "FR-09", t: "Admin operations", d: "Manage users, slots, blacklist, audit, system config." },
            { id: "FR-10", t: "AI assistant", d: "Streaming Lovable AI chatbot for FAQs and support." },
          ].map((f) => (
            <Card key={f.id} className="border-border p-6">
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{f.id}</div>
              <h3 className="mt-1 font-display text-lg font-semibold">{f.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
            </Card>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}