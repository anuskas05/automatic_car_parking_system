import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  LayoutGrid,
  Calendar,
  Users,
  Receipt,
  Settings,
  ShieldAlert,
  History,
  Webhook,
  ParkingSquare,
  LogOut,
  IdCard,
  ScanLine,
} from "lucide-react";

const links = [
  { to: "/admin", icon: LayoutGrid, label: "Slot map", end: true },
  { to: "/admin/bookings", icon: Calendar, label: "Bookings" },
  { to: "/admin/passes", icon: IdCard, label: "Monthly passes" },
  { to: "/admin/scan", icon: ScanLine, label: "Scan pass" },
  { to: "/admin/users", icon: Users, label: "Users" },
  { to: "/admin/toll", icon: Receipt, label: "Toll log" },
  { to: "/admin/blacklist", icon: ShieldAlert, label: "Blacklist" },
  { to: "/admin/webhook", icon: Webhook, label: "ESP32 webhook" },
  { to: "/admin/config", icon: Settings, label: "System config" },
  { to: "/admin/audit", icon: History, label: "Audit log" },
];

export function AdminShell() {
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex md:flex-col">
          <Link to="/" className="flex items-center gap-2 border-b border-sidebar-border px-5 py-4 font-display font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-status-occupied text-primary-foreground">
              <ParkingSquare className="h-4 w-4" />
            </span>
            <span>
              SmartPark <span className="text-xs font-normal text-sidebar-foreground/60">/ admin</span>
            </span>
          </Link>
          <nav className="flex-1 space-y-0.5 p-3">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                  }`
                }
              >
                <l.icon className="h-4 w-4" />
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-1 border-t border-sidebar-border p-3">
            <Button asChild variant="secondary" size="sm" className="w-full justify-start">
              <Link to="/app">User dashboard</Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}