
# Smart Parking & Toll Plaza Management System

Build a full web platform implementing FR-01 through FR-10 from your SRS, with **Lovable Cloud** for auth/database/storage, **Lovable AI** powering the chatbot, mocked face/OCR vision, and a **REST webhook endpoint** so real ESP32 hardware can push live slot status.

**Visual direction:** Slate & Steel enterprise — neutral grays (`#2d3748` → `#a0aec0`), Sora headings + Manrope body, dense data-driven dashboard layout with clean cards and clear status colors (green = free, red = occupied, amber = reserved).

---

## Public Site
- **Landing page** — hero, system overview (3-tier IoT architecture), feature highlights, login/register CTAs.
- **Live slot availability** — public read-only view of zones A/B/C with current free/occupied counts (FR-07).

## Auth & User Onboarding (FR-01, FR-02, FR-03, FR-04)
- Email + password registration via Lovable Cloud.
- Multi-step profile setup: Driving License upload (mocked validation), number plate entry with regional format check (e.g. `MH-12-AB-1234`), face enrollment (camera capture stored as user photo — recognition mocked).
- System-generated User ID issued on signup, shown on profile.
- Roles: `user`, `admin`, `super_admin` stored in a separate `user_roles` table.

## User Portal (FR-06, FR-07, FR-08, FR-09, FR-10)
- **Dashboard** — current/upcoming bookings, reward points balance, recent activity.
- **Book a slot** — pick zone → date/time → duration → see price → confirm → mock payment (Stripe-style UI, no real charge unless you later add Stripe). Confirmation generates a booking + receipt.
- **My bookings** — history, active session timer, extend-time button, downloadable receipts.
- **Rewards** — points earned per booking, tier badge, redeem against future bookings.
- **Profile** — vehicle(s), DL info (masked), face photo, change password.
- **AI Chatbot** — floating widget on every page, streaming responses via Lovable AI (Gemini), context-aware about bookings/FAQs, last 10 sessions saved.

## Admin Dashboard (FR-09)
- **Live slot map** — visual grid of all zones, real-time status (color-coded), click to inspect or manually toggle/override.
- **Bookings** — table with filters (date, zone, user, status), refund/cancel actions.
- **Users** — search, view full DL details (admin-only), suspend, blacklist a number plate.
- **Toll log** — entries/exits with timestamp, plate, recognized face thumbnail (mocked), charge.
- **System config** — parking rates, time limits, reward rate, recognition threshold sliders.
- **Audit log** — every admin action recorded with timestamp + IP.
- **Manual barrier control** — open/close gate buttons (simulated).

## ESP32 Webhook Endpoint
- Edge function `POST /slot-update` accepting `{ slot_id, status, sensor_distance, timestamp }` secured by an API key admin generates in settings.
- On receipt: updates DB → broadcasts via Supabase Realtime → dashboard slot map updates instantly.
- Admin settings page shows the endpoint URL, API key, and a `curl` example for the firmware engineer.
- A "Simulator" toggle in admin lets you fake sensor input for demo purposes when no hardware is connected.

## Database (Lovable Cloud)
Tables: `profiles`, `user_roles`, `vehicles`, `driving_licenses`, `parking_zones`, `parking_slots`, `bookings`, `payments`, `rewards_ledger`, `toll_log`, `blacklist`, `admin_audit`, `chatbot_sessions`, `system_config`, `webhook_keys`. RLS on every table — users see only their own data, admins see all via `has_role()` security definer function.

## Out of Scope (clearly noted in UI)
- Real face recognition / OCR — UI shows "AI Vision: Simulated" badge where these features appear.
- Real payment processing — mock checkout (can be upgraded to Stripe later).
- ESP32 firmware itself — only the receiving endpoint is built.

---

After approval I'll scaffold this in phases, starting with auth + database + landing page, then user portal, then admin dashboard + webhook + chatbot.
