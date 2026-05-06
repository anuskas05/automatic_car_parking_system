import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  CalendarPlus,
  Receipt,
  Sparkles,
  User,
  ParkingSquare,
  LogOut,
  ShieldCheck,
  IdCard,
} from "lucide-react";

const links = [
  { to: "/app", icon: LayoutDashboard, label: "Overview", end: true },
  { to: "/app/book", icon: CalendarPlus, label: "Book a slot" },
  { to: "/app/bookings", icon: Receipt, label: "My bookings" },
  { to: "/app/passes", icon: IdCard, label: "Monthly Pass" },
  { to: "/app/rewards", icon: Sparkles, label: "Rewards" },
  { to: "/app/profile", icon: User, label: "Profile" },
];

export function AppShell() {
  const { signOut, isAdmin } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex md:flex-col">
          <Link to="/" className="flex items-center gap-2 border-b border-sidebar-border px-5 py-4 font-display font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
              <ParkingSquare className="h-4 w-4" />
            </span>
            SmartPark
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
            {isAdmin && (
              <Button asChild variant="secondary" size="sm" className="w-full justify-start">
                <Link to="/admin">
                  <ShieldCheck className="h-4 w-4" /> Admin console
                </Link>
              </Button>
            )}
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
          <div className="border-b border-border bg-background/80 px-6 py-3 backdrop-blur md:hidden">
            <Link to="/app" className="font-display font-bold">SmartPark</Link>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}