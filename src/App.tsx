import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Availability from "./pages/Availability";
import About from "./pages/About";
import AuthPage from "./pages/Auth";
import Onboarding from "./pages/app/Onboarding";
import Dashboard from "./pages/app/Dashboard";
import Book from "./pages/app/Book";
import MyBookings from "./pages/app/MyBookings";
import Rewards from "./pages/app/Rewards";
import Profile from "./pages/app/Profile";
import MonthlyPass from "./pages/app/MonthlyPass";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppShell } from "./components/layout/AppShell";
import { AdminShell } from "./components/layout/AdminShell";
import SlotMap from "./pages/admin/SlotMap";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminTollLog from "./pages/admin/AdminTollLog";
import AdminBlacklist from "./pages/admin/AdminBlacklist";
import AdminWebhook from "./pages/admin/AdminWebhook";
import AdminConfig from "./pages/admin/AdminConfig";
import AdminAudit from "./pages/admin/AdminAudit";
import AdminMonthlyPasses from "./pages/admin/AdminMonthlyPasses";
import AdminScanPass from "./pages/admin/AdminScanPass";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/availability" element={<Availability />} />
            <Route path="/about" element={<About />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <Onboarding />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="book" element={<Book />} />
              <Route path="bookings" element={<MyBookings />} />
              <Route path="passes" element={<MonthlyPass />} />
              <Route path="rewards" element={<Rewards />} />
              <Route path="profile" element={<Profile />} />
            </Route>
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<SlotMap />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="passes" element={<AdminMonthlyPasses />} />
              <Route path="scan" element={<AdminScanPass />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="toll" element={<AdminTollLog />} />
              <Route path="blacklist" element={<AdminBlacklist />} />
              <Route path="webhook" element={<AdminWebhook />} />
              <Route path="config" element={<AdminConfig />} />
              <Route path="audit" element={<AdminAudit />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
