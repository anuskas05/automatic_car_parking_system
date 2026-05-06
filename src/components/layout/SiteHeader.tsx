import { Link, NavLink, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { ParkingSquare, LogOut, LayoutDashboard, ShieldCheck } from "lucide-react";

export function SiteHeader() {
  const { user, isAdmin, signOut } = useAuth();
  const nav = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-2 font-display font-bold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <ParkingSquare className="h-4 w-4" />
          </span>
          <span className="text-lg">SmartPark</span>
          <span className="hidden rounded bg-secondary px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-secondary-foreground sm:inline">
            IoT
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {[
            { to: "/", label: "Home" },
            { to: "/availability", label: "Live Availability" },
            { to: "/about", label: "How it works" },
          ].map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end
              className={({ isActive }) =>
                `rounded-md px-3 py-1.5 text-sm transition-colors ${
                  isActive
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              {isAdmin && (
                <Button size="sm" variant="ghost" onClick={() => nav("/admin")}>
                  <ShieldCheck className="h-4 w-4" /> Admin
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => nav("/app")}>
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Button>
              <Button size="sm" variant="ghost" onClick={signOut} aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="ghost" onClick={() => nav("/auth")}>
                Sign in
              </Button>
              <Button size="sm" onClick={() => nav("/auth?mode=signup")}>
                Get started
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}