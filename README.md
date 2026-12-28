# Aesthetic Aura — Advanced Skin & Laser Clinic

Official clinic website and integrated Web Admin Clinic Management System for **Aesthetic Aura by Dr. Maryum Qazi** (Ground Floor, Shop #1, City Center Plaza, Gate #1, New City Phase 2, Wah Cantt, Punjab, Pakistan).

## Public Patient Website
- `index.html` — Calm, simple clinic homepage with Dr. Maryum Qazi's verified credentials, signature treatments, and inline patient appointment booking.
- `treatments.html` — Filterable clinical treatment menu synchronized live with Admin Services.
- `book.html` — Dedicated online patient appointment booking with clickable time slots, instant confirmation receipt, and WhatsApp dispatch (`0300 0140566`).
- `about.html` — Clinical qualifications, care standards, and Wah Cantt practice overview.
- `contact.html` — Clinic location, hours, phone/WhatsApp, Instagram (`@drmaryumqazi`), and direct message form.
- `privacy.html` & `terms.html` — Patient privacy and clinic care terms.

## Integrated Clinic Management Web Admin (`admin/`)
Replaces the standalone Electron clinic software so reception and clinic staff manage all operations directly inside the website:
- **Dashboard**: Period filters (`Daily / Weekly / Monthly / Annual / All`), Gross Sales, Discounts, Expenses, Net Profit (with Show/Hide privacy toggle), KPIs, and Upcoming Appointments.
- **Appointments**: Website bookings + clinic scheduling, doctor/status/period filters, quick-add new patients, WhatsApp confirmation, reminders, and one-click billing.
- **Patients**: Full medical profile (age, gender, blood group, weight, allergies, chronic diseases, laser/session notes) with per-patient Sessions, Invoices, and Appointments history.
- **Sessions**: Clinical and laser session logs (device, session count, energy J/cm², diagnosis, products, aftercare) with printable session sheets.
- **Billing**: POS invoice builder for Doctors, Services, and Skincare Products (auto stock deduction), per-item & bill discounts, Cash / Online / Mixed payment split, and 80mm thermal receipt printing.
- **Services & Products**: Live treatment catalog synced with the public website + skincare inventory with low-stock alerts.
- **Doctors, Employees & Expenses**: Doctor management, staff payroll (Pay Salary auto-logs Salary expenses), daily attendance & monthly summary sheet, and operational expense tracking.
- **Reports & Settings**: Financial P&L breakdown, admin login password (default `aura2026`), sensitive action security password, JSON Backup/Restore, and optional Supabase cloud synchronization.

## Tech Stack
- Pure static HTML5, CSS3, and Vanilla JavaScript (zero build step, deploys straight to GitHub Pages).
