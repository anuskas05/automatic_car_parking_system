import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import {
  Activity,
  Cpu,
  Cloud,
  Radio,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Gauge,
  ArrowRight,
  Camera,
  Wallet,
  Receipt,
} from "lucide-react";

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 grid-bg opacity-40" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-background" aria-hidden />

        <div className="container relative grid gap-12 py-20 lg:grid-cols-12 lg:py-28">
          <div className="lg:col-span-7 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs">
              <span className="status-dot bg-status-free animate-pulse-slot" /> Live IoT telemetry · Region IN-MH-PUN-01
            </div>
            <h1 className="mt-5 max-w-3xl font-display text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Operate parking & toll plazas with the precision of an{" "}
              <span className="bg-gradient-hero bg-clip-text text-transparent">enterprise control room.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
              SmartPark unifies IR & ultrasonic sensors, ANPR cameras and a cloud control plane —
              so drivers book in seconds and operators see every barrier, slot and toll in real time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth?mode=signup">
                  Create operator account <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/availability">View live availability</Link>
              </Button>
            </div>

            <dl className="mt-12 grid max-w-xl grid-cols-3 gap-6">
              {[
                { k: "40", l: "Smart slots" },
                { k: "<300ms", l: "Sensor → cloud" },
                { k: "99.95%", l: "Uptime SLA" },
              ].map((s) => (
                <div key={s.l}>
                  <dt className="font-display text-3xl font-bold">{s.k}</dt>
                  <dd className="text-xs uppercase tracking-wider text-muted-foreground">{s.l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* console mock */}
          <div className="lg:col-span-5">
            <Card className="overflow-hidden border-border bg-surface-1 shadow-elevated">
              <div className="flex items-center justify-between border-b border-border bg-surface-2/60 px-4 py-2.5">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="status-dot bg-status-free animate-pulse-slot" />
                  smartpark-control · live
                </div>
                <span className="font-mono text-[10px] text-muted-foreground">v1.0.0</span>
              </div>
              <div className="p-4">
                <div className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Zone A — Main Lot</div>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 24 }).map((_, i) => {
                    const s =
                      i % 7 === 0
                        ? "occupied"
                        : i % 11 === 0
                          ? "reserved"
                          : i % 13 === 0
                            ? "maintenance"
                            : "free";
                    return (
                      <div
                        key={i}
                        className={`aspect-square rounded border bg-status-${s}-bg border-status-${s}/30`}
                        title={s}
                      />
                    );
                  })}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
                  <Legend color="free" label="Free" />
                  <Legend color="occupied" label="Occupied" />
                  <Legend color="reserved" label="Reserved" />
                </div>

                <div className="mt-5 rounded-md border border-border bg-background/60 p-3 font-mono text-[11px] leading-relaxed">
                  <div className="text-status-free">[ESP32-A] slot=A-07 status=occupied dist=42cm ✓</div>
                  <div className="text-muted-foreground">[gateway] broadcast → 12 clients</div>
                  <div className="text-status-reserved">[booking] B-1187 confirmed · ₹160</div>
                  <div className="text-status-free">[ANPR] MH-12-AB-1234 → entry · zone B</div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* 3-tier architecture */}
      <section className="border-b border-border bg-surface-1">
        <div className="container py-20">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Three-tier IoT architecture
            </div>
            <h2 className="mt-2 font-display text-4xl font-bold">From sensor edge to cloud control plane</h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Radio,
                tier: "Tier 1 — Perception",
                title: "Sensors & Cameras",
                body: "Ultrasonic / IR slot sensors, ANPR cameras, gate magnetics. Sample rate 5 Hz.",
                tag: "ESP32 · MQTT",
              },
              {
                icon: Cpu,
                tier: "Tier 2 — Edge Gateway",
                title: "On-prem aggregation",
                body: "Local buffering, OCR pre-processing, barrier control logic. Survives network drops.",
                tag: "Linux · Docker",
              },
              {
                icon: Cloud,
                tier: "Tier 3 — Cloud Platform",
                title: "SmartPark Control",
                body: "This dashboard. Bookings, payments, rewards, audit, AI assistant.",
                tag: "Realtime · RLS",
              },
            ].map((t) => (
              <Card key={t.tier} className="border-border p-6 shadow-soft">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-md bg-primary text-primary-foreground">
                    <t.icon className="h-4 w-4" />
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t.tier}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold">{t.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{t.body}</p>
                <div className="mt-4 inline-flex rounded border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {t.tag}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-b border-border">
        <div className="container py-20">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Capabilities
              </div>
              <h2 className="mt-2 font-display text-4xl font-bold">Everything an operator needs.</h2>
              <p className="mt-4 text-muted-foreground">
                Built around the SRS for a Smart Parking & Toll Plaza Management System — every
                functional requirement is implemented end-to-end.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
              {[
                { icon: Activity, t: "Live slot map", d: "Realtime status updates from ESP32 sensors via webhook." },
                { icon: ScanLine, t: "ANPR & face match", d: "Mocked vision pipeline ready to swap for real models." },
                { icon: Wallet, t: "Bookings & payments", d: "Pick zone, time, slot · mock checkout · auto receipt." },
                { icon: Sparkles, t: "Rewards engine", d: "Earn points per booking, redeem on future stays." },
                { icon: Camera, t: "Toll automation", d: "Plate-triggered entries / exits with audit trail." },
                { icon: ShieldCheck, t: "Role-based admin", d: "User · admin · super_admin with full audit log." },
                { icon: Gauge, t: "System config", d: "Tune rates, limits and recognition thresholds live." },
                { icon: Receipt, t: "AI assistant", d: "Streaming chatbot via Lovable AI for FAQs & support." },
              ].map((f) => (
                <div key={f.t} className="rounded-lg border border-border bg-card p-5 transition-shadow hover:shadow-soft">
                  <f.icon className="h-5 w-5 text-accent" />
                  <div className="mt-3 font-display font-semibold">{f.t}</div>
                  <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-20">
        <Card className="overflow-hidden border-border bg-gradient-hero p-10 text-primary-foreground shadow-elevated">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="font-display text-3xl font-bold">Ready to bring your plaza online?</h2>
              <p className="mt-2 max-w-xl text-primary-foreground/80">
                Sign up to provision a system user ID, connect your ESP32 fleet to the secure
                webhook, and start ingesting live sensor data in minutes.
              </p>
            </div>
            <div className="flex gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link to="/auth?mode=signup">Get started</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                <Link to="/availability">See live availability</Link>
              </Button>
            </div>
          </div>
        </Card>
      </section>

      <SiteFooter />
    </div>
  );
}

function Legend({ color, label }: { color: "free" | "occupied" | "reserved"; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-muted-foreground">
      <span className={`status-dot bg-status-${color}`} />
      {label}
    </div>
  );
}
