# PRODUCT.md — Aesthetic Aura Clinic

## Product Truth
- **Brand**: Aesthetic Aura — By Dr. Maryum Qazi (Advanced Skin & Laser Clinic)
- **Lead Physician**: Dr. Maryum Qazi — MBBS (RMP), Clinical Dermatologist PGDIP (Ireland), Board Certified in Aesthetic Medicine (UK Certified), Certified by American Association (AACME) / UK, Cosmetologist.
- **Location**: Ground Floor, Shop #1, City Center Plaza, Gate #1, New City Phase 2, Wah Cantt, Punjab, Pakistan (47040).
- **Contact**: Phone & WhatsApp `0300 0140566` (`+92 300 0140566`), Instagram `@drmaryumqazi`, Facebook `Aesthetic Aura`.
- **Sister Skincare Brand**: Skintuition by Dr. M&R (`www.skintuitionbydrmr.com`).

## Core Surfaces
1. **Public Clinic Website (Persuade / Inform — Keep Very Simple)**:
   - Calm, trustworthy dermatology & laser clinic site in Porcelain, Deep Navy (`#0F203C`), and Warm Champagne Gold (`#B88A2E`).
   - Pages: Home (`index.html`), Treatments (`treatments.html`), Book Appointment (`book.html`), About Dr. Maryum (`about.html`), Contact (`contact.html`), Privacy (`privacy.html`), Terms (`terms.html`).
   - Online patient booking saves directly into the clinic's shared database and offers instant WhatsApp confirmation.

2. **Clinic Management Admin Portal (`admin/` — Operate Mode)**:
   - Replaces the desktop Electron Clinic Management Software so clinic staff manage all operations directly from the website.
   - Clean Light Clinical workspace (`#F8F9FB` / `#FFFFFF` / `#0F203C`) optimized for bright reception desks.
   - Complete 12-module system: Dashboard, Appointments, Patients (+ Medical Profile), Sessions (Clinical & Laser Logs), Billing (POS Invoices + 80mm Thermal Receipts), Services, Products (Inventory), Doctors, Employees (Payroll & Daily/Monthly Attendance), Expenses, Financial Reports, and Settings (Auth, Action Password, Supabase Cloud Sync, JSON Backup/Restore).

## Technical Constraints
- Static HTML5, CSS3, and Vanilla JavaScript (zero build step; deploys directly via GitHub Pages `.github/workflows/deploy.yml`).
- Shared client-side data store (`localStorage`) with optional Supabase cloud synchronization and JSON export/import backup.
