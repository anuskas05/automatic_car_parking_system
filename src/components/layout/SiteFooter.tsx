export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface-1">
      <div className="container grid gap-8 py-12 md:grid-cols-4">
        <div>
          <div className="font-display text-lg font-bold">SmartPark</div>
          <p className="mt-2 max-w-xs text-sm text-muted-foreground">
            IoT-powered parking & toll plaza management built on a 3-tier architecture: sensors,
            edge gateway, and cloud platform.
          </p>
        </div>
        <FooterCol title="Platform" items={["Live availability", "Bookings", "Toll automation", "Rewards"]} />
        <FooterCol title="Operators" items={["Admin dashboard", "ESP32 webhook", "System config", "Audit log"]} />
        <FooterCol title="System" items={["Status: Operational", "v1.0.0", "AI Vision: Simulated"]} />
      </div>
      <div className="border-t border-border py-4">
        <div className="container flex items-center justify-between text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} SmartPark Systems</span>
          <span className="font-mono">Region: IN-MH-PUN-01</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {items.map((i) => (
          <li key={i} className="text-foreground/80">{i}</li>
        ))}
      </ul>
    </div>
  );
}