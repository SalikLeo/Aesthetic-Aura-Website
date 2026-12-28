/**
 * Aesthetic Aura Clinic — Unified Clinic Database & Sync Engine
 * Powers both the public patient website (Treatments & Online Booking)
 * and the full Web Admin Clinic Management System (replaces Electron SQLite app).
 *
 * Storage: Browser localStorage + JSON Backup/Restore + optional Supabase Cloud Sync.
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'aa_clinic_db_v1';

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatCurrency(val) {
    const n = Number(val || 0);
    return `Rs. ${Math.round(n).toLocaleString('en-PK')}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function monthISO(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function formatDateDisplay(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr.length === 10 ? isoStr + 'T00:00:00' : isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatTime12h(timeStr) {
    if (!timeStr) return '—';
    const parts = String(timeStr).split(':');
    if (parts.length < 2) return timeStr;
    let h = parseInt(parts[0], 10);
    const m = parts[1].slice(0, 2);
    if (Number.isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
  }

  function defaultSettings() {
    return {
      clinicName: 'Aesthetic Aura',
      subtitle: 'By Dr. Maryum Qazi',
      tagline: 'Advanced Skin & Laser Clinic',
      phone: '0300 0140566',
      whatsapp: '923000140566',
      email: 'appointments@aestheticauraclinic.pk',
      instagram: 'https://www.instagram.com/drmaryumqazi/',
      instagramHandle: '@drmaryumqazi',
      facebook: 'https://www.facebook.com/',
      skincareUrl: 'https://www.skintuitionbydrmr.com',
      address: 'Ground Floor, Shop #1, City Center Plaza, Gate #1, New City Phase 2, Wah Cantt, Punjab 47040',
      shortAddress: 'Shop #1, City Center Plaza, New City Phase 2, Wah Cantt',
      hours: 'Mon – Sat · 11:00 AM – 8:00 PM',
      admin_password: 'aura2026',
      action_password: '',
      supabase_url: '',
      supabase_key: '',
      booking_enabled: true,
      booking_notice: '',
    };
  }

  function defaultServices() {
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        name: 'Signature Hydrafacial',
        department: 'Facials & Glow',
        cost: 8000,
        duration: '45 min',
        description: 'Deep medical-grade pore cleansing, gentle exfoliation, hydration infusion, and barrier radiance with zero downtime.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 2,
        name: 'PRP Face with Microneedling',
        department: 'Skin Rejuvenation',
        cost: 12000,
        duration: '60 min',
        description: 'Autologous platelet-rich plasma paired with medical microneedling to boost collagen, refine pores, soften acne scars, and restore texture.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 3,
        name: 'Acne & Acne Scar Solution',
        department: 'Clinical Dermatology',
        cost: 6000,
        duration: '40 min',
        description: 'Personalized dermatologist-led protocol targeting active breakouts, excess sebum, clogged pores, and post-acne scarring.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 4,
        name: 'Pigmentation & Dark Spots Treatment',
        department: 'Clinical Dermatology',
        cost: 7500,
        duration: '45 min',
        description: 'Targeted brightening and melasma protocols to reduce sun spots, hormonal pigmentation, and uneven tone safely.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 5,
        name: 'Q-Switch Laser Toning',
        department: 'Laser Treatments',
        cost: 9000,
        duration: '35 min',
        description: 'Precision non-ablative laser toning for stubborn pigmentation, dullness, freckles, and overall skin clarity.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 6,
        name: 'PRP Hair with Microneedling',
        department: 'Hair Restoration',
        cost: 11000,
        duration: '50 min',
        description: 'Targeted scalp growth-factor therapy to strengthen hair follicles, reduce shedding, and improve density.',
        featured: true,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 7,
        name: 'Black Doll Facial (Carbon Laser)',
        department: 'Laser Treatments',
        cost: 8500,
        duration: '45 min',
        description: 'Activated carbon peel paired with Q-Switch laser for deep oil control, tightened pores, and immediate smoothness.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 8,
        name: 'Laser Hair Removal',
        department: 'Laser Treatments',
        cost: 10000,
        duration: '45 min',
        description: 'Safe, comfortable diode laser reduction tailored to South Asian skin tones with calibrated energy tracking each session.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 9,
        name: 'BB Glow Brightening Facial',
        department: 'Facials & Glow',
        cost: 9500,
        duration: '50 min',
        description: 'Gentle nano-infusion brightening serum facial for a soft, luminous, even-toned complexion.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 10,
        name: 'Whitening Mesotherapy',
        department: 'Skin Rejuvenation',
        cost: 8500,
        duration: '40 min',
        description: 'Micro-infusion of medical antioxidants, vitamins, and hyaluronic acid to revitalize dull, tired skin.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 11,
        name: 'Chemical Peeling',
        department: 'Clinical Dermatology',
        cost: 6500,
        duration: '30 min',
        description: 'Dermatologist-formulated AHA, BHA, or TCA peels calibrated to renew skin surface, clear congestion, and fade marks.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 12,
        name: 'Botox & Dermal Fillers',
        department: 'Injectables',
        cost: 28000,
        duration: '45 min',
        description: 'Natural, conservative medical aesthetics by Dr. Maryum Qazi to soften expression lines and restore facial harmony.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 13,
        name: 'IV Glowing Drips',
        department: 'Skin Rejuvenation',
        cost: 12000,
        duration: '45 min',
        description: 'Clinically supervised antioxidant and vitamin infusions supporting skin luminosity and hydration from within.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
      {
        id: 14,
        name: 'Eye Booster & Fat-Dissolving Injections',
        department: 'Injectables',
        cost: 15000,
        duration: '40 min',
        description: 'Specialized under-eye rejuvenation for dark circles and fine lines, or targeted contouring injections.',
        featured: false,
        showOnWeb: true,
        created_at: now,
      },
    ];
  }

  function defaultDoctors() {
    const now = new Date().toISOString();
    return [
      {
        id: 1,
        name: 'Dr. Maryum Qazi',
        department: 'Dermatology & Aesthetics',
        specialization: 'Clinical Dermatologist (PGDIP Ireland) & Aesthetic Physician (AACME / UK)',
        mobile: '0300 0140566',
        visit_fee: 2000,
        status: 'active',
        created_at: now,
      },
    ];
  }

  function defaultProducts() {
    const now = new Date().toISOString();
    return [
      { id: 1, name: 'Skintuition Soleil Defense SPF 50+ PA+++', category: 'Sunscreen', price: 2450, stock: 24, created_at: now },
      { id: 2, name: 'Barrier Repair Ceramide Moisturizer', category: 'Moisturizer', price: 2800, stock: 18, created_at: now },
      { id: 3, name: 'Vitamin C + Ferulic Brightening Serum', category: 'Serum', price: 3200, stock: 14, created_at: now },
      { id: 4, name: 'Niacinamide 10% + Zinc Clarity Serum', category: 'Serum', price: 2200, stock: 16, created_at: now },
      { id: 5, name: 'Gentle Amino Acid Clinical Cleanser', category: 'Cleanser', price: 1850, stock: 20, created_at: now },
      { id: 6, name: 'Post-Laser Centella Soothing Gel', category: 'Aftercare', price: 1950, stock: 12, created_at: now },
    ];
  }

  function createSeedState() {
    const today = todayISO();
    const now = new Date().toISOString();
    return {
      version: 1,
      updatedAt: now,
      nextIds: {
        patients: 4,
        doctors: 2,
        services: 15,
        appointments: 3,
        sessions: 3,
        products: 7,
        invoices: 3,
        employees: 3,
        expenses: 3,
        attendance: 3,
      },
      settings: defaultSettings(),
      doctors: defaultDoctors(),
      services: defaultServices(),
      products: defaultProducts(),
      expense_categories: ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'],
      employee_roles: ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'],
      patients: [
        {
          id: 1,
          name: 'Ayesha Tariq',
          age: 28,
          gender: 'Female',
          phone: '0321 5541290',
          email: '',
          address: 'New City Phase 2, Wah Cantt',
          blood_group: 'B+',
          weight: 56,
          allergies: 'None reported',
          chronic_diseases: 'None',
          medical_history: 'Mild post-acne pigmentation on cheeks.',
          laser: 'Q-Switch',
          session: 'Session 2',
          created_at: now,
        },
        {
          id: 2,
          name: 'Hina Kamran',
          age: 34,
          gender: 'Female',
          phone: '0333 9812045',
          email: '',
          address: 'Lalarukh, Wah Cantt',
          blood_group: 'O+',
          weight: 61,
          allergies: 'None',
          chronic_diseases: 'None',
          medical_history: 'PRP Face with Microneedling maintenance.',
          laser: 'Diode',
          session: 'Session 3',
          created_at: now,
        },
        {
          id: 3,
          name: 'Usman Farooq',
          age: 31,
          gender: 'Male',
          phone: '0301 7742319',
          email: '',
          address: 'Basti, Wah Cantt',
          blood_group: 'A+',
          weight: 74,
          allergies: 'None',
          chronic_diseases: 'None',
          medical_history: 'Androgenetic hair thinning — PRP Hair protocol.',
          laser: '',
          session: 'Session 1',
          created_at: now,
        },
      ],
      appointments: [
        {
          id: 1,
          booking_ref: 'AA-1001',
          patient_id: 1,
          patient_name: 'Ayesha Tariq',
          patient_phone: '0321 5541290',
          doctor_id: 1,
          service_name: 'Signature Hydrafacial',
          date: today,
          time: '14:00',
          reminder_date: today,
          reminder_time: '13:30',
          reminder_notified: false,
          reason: 'Signature Hydrafacial — follow-up glow session',
          status: 'confirmed',
          source: 'website',
          created_at: now,
        },
        {
          id: 2,
          booking_ref: 'AA-1002',
          patient_id: 2,
          patient_name: 'Hina Kamran',
          patient_phone: '0333 9812045',
          doctor_id: 1,
          service_name: 'PRP Face with Microneedling',
          date: today,
          time: '16:30',
          reminder_date: today,
          reminder_time: '16:00',
          reminder_notified: false,
          reason: 'PRP Face with Microneedling — Session 3',
          status: 'pending',
          source: 'clinic',
          created_at: now,
        },
      ],
      sessions: [
        {
          id: 1,
          patient_id: 1,
          doctor_id: 1,
          date: today,
          description: 'Q-Switch laser toning full face. Mild erythema expected for 2 hours.',
          products: 'Skintuition Soleil Defense SPF 50+, Centella Soothing Gel',
          advices: 'No direct sun for 48 hours. Apply SPF every 3 hours. Avoid actives for 5 days.',
          diseases: 'Post-inflammatory hyperpigmentation',
          laser: 'Q-Switch Nd:YAG 1064nm',
          session: 'Session 2 of 4',
          energy: 6,
          created_at: now,
        },
        {
          id: 2,
          patient_id: 2,
          doctor_id: 1,
          date: today,
          description: 'PRP Face with Microneedling (1.0mm cheek depth, 0.5mm forehead). Good pinpoint response.',
          products: 'Post-Laser Centella Soothing Gel',
          advices: 'No makeup 24h, no acids/retinol 7 days, avoid intense workouts/sauna, wear SPF 50+.',
          diseases: 'Acne scars & texture refinement',
          laser: 'Dermapen Microneedling',
          session: 'Session 2 of 3',
          energy: 0,
          created_at: now,
        },
      ],
      invoices: [
        {
          id: 1,
          invoice_number: 'INV-1001',
          patient_id: 1,
          patient_name: 'Ayesha Tariq',
          date: today,
          subtotal: 11450,
          item_discount: 450,
          discount: 0,
          total: 11000,
          payment_method: 'Cash',
          cash_amount: 11000,
          online_amount: 0,
          address: 'New City Phase 2, Wah Cantt',
          status: 'paid',
          items: [
            { type: 'service', ref_id: 5, name: 'Q-Switch Laser Toning', quantity: 1, price: 9000, discount: 450 },
            { type: 'product', ref_id: 1, name: 'Skintuition Soleil Defense SPF 50+ PA+++', quantity: 1, price: 2450, discount: 0 },
          ],
          created_at: now,
        },
        {
          id: 2,
          invoice_number: 'INV-1002',
          patient_id: 2,
          patient_name: 'Hina Kamran',
          date: today,
          subtotal: 14000,
          item_discount: 1000,
          discount: 0,
          total: 13000,
          payment_method: 'Online',
          cash_amount: 0,
          online_amount: 13000,
          address: 'Lalarukh, Wah Cantt',
          status: 'paid',
          items: [
            { type: 'doctor', ref_id: 1, name: 'Dr. Maryum Qazi (Consultation)', quantity: 1, price: 2000, discount: 0 },
            { type: 'service', ref_id: 2, name: 'PRP Face with Microneedling', quantity: 1, price: 12000, discount: 1000 },
          ],
          created_at: now,
        },
      ],
      employees: [
        { id: 1, name: 'Sana Malik', role: 'Receptionist', phone: '0314 5520191', salary: 35000, status: 'active', created_at: now },
        { id: 2, name: 'Nadia Hussain', role: 'Laser Technician', phone: '0315 8821044', salary: 45000, status: 'active', created_at: now },
      ],
      attendance: [
        { id: 1, employee_id: 1, date: today, status: 'Present', created_at: now },
        { id: 2, employee_id: 2, date: today, status: 'Present', created_at: now },
      ],
      expenses: [
        { id: 1, title: 'Medical Consumables & PRP Kits', amount: 18500, category: 'Supplies', date: today, created_at: now },
        { id: 2, title: 'Clinic Electricity & Utility Bill', amount: 14200, category: 'Utility', date: today, created_at: now },
      ],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          parsed.settings = Object.assign(defaultSettings(), parsed.settings || {});
          parsed.nextIds = Object.assign(
            { patients: 1, doctors: 1, services: 1, appointments: 1, sessions: 1, products: 1, invoices: 1, employees: 1, expenses: 1, attendance: 1 },
            parsed.nextIds || {}
          );
          ['patients', 'doctors', 'services', 'appointments', 'sessions', 'products', 'invoices', 'employees', 'expenses', 'attendance'].forEach(function (k) {
            if (!Array.isArray(parsed[k])) parsed[k] = [];
          });
          if (!Array.isArray(parsed.expense_categories) || !parsed.expense_categories.length) {
            parsed.expense_categories = ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'];
          }
          if (!Array.isArray(parsed.employee_roles) || !parsed.employee_roles.length) {
            parsed.employee_roles = ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'];
          }
          return parsed;
        }
      }
    } catch (e) {
      console.error('ClinicDB load error:', e);
    }
    const seed = createSeedState();
    saveState(seed, true);
    return seed;
  }

  function saveState(state, silent) {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('ClinicDB save error:', e);
    }
    if (!silent) {
      window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { updatedAt: state.updatedAt } }));
      if (state.settings && state.settings.supabase_url && state.settings.supabase_key) {
        pushToSupabase(state).catch(function () {});
      }
    }
  }

  function nextId(state, key) {
    const existing = state[key] || [];
    const maxExisting = existing.reduce(function (m, item) {
      return Math.max(m, Number(item.id) || 0);
    }, 0);
    const next = Math.max(Number(state.nextIds[key] || 1), maxExisting + 1);
    state.nextIds[key] = next + 1;
    return next;
  }

  // ── Period Filter Helper ──
  function matchesPeriod(isoDateStr, period, customRange) {
    if (!period || period === 'All') return true;
    if (!isoDateStr) return false;
    const dStr = String(isoDateStr).slice(0, 10);
    const today = todayISO();
    const now = new Date(today + 'T00:00:00');

    if (period === 'Daily' || period === 'Today') {
      return dStr === today;
    }
    if (period === 'Weekly' || period === 'Week') {
      const weekAgo = new Date(now);
      weekAgo.setDate(now.getDate() - 7);
      return dStr >= weekAgo.toISOString().slice(0, 10);
    }
    if (period === 'Monthly' || period === 'Month') {
      return dStr.slice(0, 7) === today.slice(0, 7);
    }
    if (period === 'Annual') {
      return dStr.slice(0, 4) === today.slice(0, 4);
    }
    if (period === 'Custom' && customRange && customRange.start && customRange.end) {
      return dStr >= customRange.start && dStr <= customRange.end;
    }
    return true;
  }

  // ── Optional Supabase Cloud Sync (single clinic_state snapshot row) ──
  async function pushToSupabase(stateOverride) {
    const state = stateOverride || loadState();
    const url = (state.settings.supabase_url || '').replace(/\/+$/, '');
    const key = state.settings.supabase_key || '';
    if (!url || !key) return { ok: false, error: 'Supabase not configured' };

    const res = await fetch(`${url}/rest/v1/clinic_state?on_conflict=id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: 'primary',
        payload: state,
        updated_at: state.updatedAt || new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return res.statusText; });
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    return { ok: true };
  }

  async function pullFromSupabase() {
    const state = loadState();
    const url = (state.settings.supabase_url || '').replace(/\/+$/, '');
    const key = state.settings.supabase_key || '';
    if (!url || !key) return { ok: false, error: 'Supabase not configured' };

    const res = await fetch(`${url}/rest/v1/clinic_state?id=eq.primary&select=payload,updated_at`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });
    if (!res.ok) {
      const errText = await res.text().catch(function () { return res.statusText; });
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    const rows = await res.json();
    if (!rows || !rows.length || !rows[0].payload) {
      return { ok: false, error: 'No remote backup found yet — try Push to Cloud first.' };
    }
    const remote = rows[0].payload;
    // Preserve local supabase credentials so sync stays connected
    remote.settings = Object.assign(defaultSettings(), remote.settings || {}, {
      supabase_url: state.settings.supabase_url,
      supabase_key: state.settings.supabase_key,
    });
    saveState(remote, true);
    window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { updatedAt: remote.updatedAt, source: 'supabase' } }));
    return { ok: true, updatedAt: rows[0].updated_at };
  }

  // ── Public API ──
  const ClinicDB = {
    STORAGE_KEY,
    escapeHtml,
    formatCurrency,
    todayISO,
    monthISO,
    formatDateDisplay,
    formatTime12h,
    normalizePhone,
    matchesPeriod,

    getState: loadState,

    getSettings: function () {
      return loadState().settings;
    },

    updateSettings: function (partial) {
      const state = loadState();
      state.settings = Object.assign({}, state.settings, partial);
      saveState(state);
      return state.settings;
    },

    // ── Patients ──
    getPatients: function () {
      return loadState().patients;
    },

    getPatientById: function (id) {
      const numId = Number(id);
      return loadState().patients.find(function (p) { return Number(p.id) === numId; }) || null;
    },

    savePatient: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.patients.findIndex(function (p) { return Number(p.id) === Number(data.id); });
        if (idx >= 0) {
          state.patients[idx] = Object.assign({}, state.patients[idx], data, { id: Number(data.id) });
          saveState(state);
          return state.patients[idx];
        }
      }
      const record = {
        id: nextId(state, 'patients'),
        name: String(data.name || '').trim(),
        age: data.age ? Number(data.age) : '',
        gender: data.gender || 'Female',
        phone: String(data.phone || '').trim(),
        email: String(data.email || '').trim(),
        address: String(data.address || '').trim(),
        blood_group: String(data.blood_group || '').trim(),
        weight: data.weight ? Number(data.weight) : '',
        allergies: String(data.allergies || '').trim(),
        chronic_diseases: String(data.chronic_diseases || '').trim(),
        medical_history: String(data.medical_history || '').trim(),
        laser: String(data.laser || '').trim(),
        session: String(data.session || '').trim(),
        created_at: new Date().toISOString(),
      };
      state.patients.unshift(record);
      saveState(state);
      return record;
    },

    deletePatient: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.patients = state.patients.filter(function (p) { return Number(p.id) !== numId; });
      saveState(state);
    },

    // ── Doctors ──
    getDoctors: function () {
      return loadState().doctors;
    },

    saveDoctor: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.doctors.findIndex(function (d) { return Number(d.id) === Number(data.id); });
        if (idx >= 0) {
          state.doctors[idx] = Object.assign({}, state.doctors[idx], data, {
            id: Number(data.id),
            visit_fee: Number(data.visit_fee || 0),
          });
          saveState(state);
          return state.doctors[idx];
        }
      }
      const record = {
        id: nextId(state, 'doctors'),
        name: String(data.name || '').trim(),
        department: String(data.department || 'Dermatology & Aesthetics').trim(),
        specialization: String(data.specialization || '').trim(),
        mobile: String(data.mobile || '').trim(),
        visit_fee: Number(data.visit_fee || 0),
        status: data.status || 'active',
        created_at: new Date().toISOString(),
      };
      state.doctors.unshift(record);
      saveState(state);
      return record;
    },

    deleteDoctor: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.doctors = state.doctors.filter(function (d) { return Number(d.id) !== numId; });
      saveState(state);
    },

    // ── Services ──
    getServices: function (webOnly) {
      const list = loadState().services;
      return webOnly ? list.filter(function (s) { return s.showOnWeb !== false; }) : list;
    },

    saveService: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.services.findIndex(function (s) { return Number(s.id) === Number(data.id); });
        if (idx >= 0) {
          state.services[idx] = Object.assign({}, state.services[idx], data, {
            id: Number(data.id),
            cost: Number(data.cost || 0),
          });
          saveState(state);
          return state.services[idx];
        }
      }
      const record = {
        id: nextId(state, 'services'),
        name: String(data.name || '').trim(),
        department: String(data.department || 'Clinical Dermatology').trim(),
        cost: Number(data.cost || 0),
        duration: String(data.duration || '45 min').trim(),
        description: String(data.description || '').trim(),
        featured: Boolean(data.featured),
        showOnWeb: data.showOnWeb !== false,
        created_at: new Date().toISOString(),
      };
      state.services.unshift(record);
      saveState(state);
      return record;
    },

    deleteService: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.services = state.services.filter(function (s) { return Number(s.id) !== numId; });
      saveState(state);
    },

    // ── Products ──
    getProducts: function () {
      return loadState().products;
    },

    saveProduct: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.products.findIndex(function (p) { return Number(p.id) === Number(data.id); });
        if (idx >= 0) {
          state.products[idx] = Object.assign({}, state.products[idx], data, {
            id: Number(data.id),
            price: Number(data.price || 0),
            stock: Number(data.stock || 0),
          });
          saveState(state);
          return state.products[idx];
        }
      }
      const record = {
        id: nextId(state, 'products'),
        name: String(data.name || '').trim(),
        category: String(data.category || 'Skincare').trim(),
        price: Number(data.price || 0),
        stock: Number(data.stock || 0),
        created_at: new Date().toISOString(),
      };
      state.products.unshift(record);
      saveState(state);
      return record;
    },

    deleteProduct: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.products = state.products.filter(function (p) { return Number(p.id) !== numId; });
      saveState(state);
    },

    // ── Appointments & Online Patient Booking ──
    getAppointments: function () {
      return loadState().appointments;
    },

    saveAppointment: function (data) {
      const state = loadState();
      let patientId = data.patient_id ? Number(data.patient_id) : null;
      let patientName = data.patient_name || '';
      let patientPhone = data.patient_phone || '';

      if (patientId) {
        const p = state.patients.find(function (x) { return Number(x.id) === patientId; });
        if (p) {
          patientName = p.name;
          patientPhone = p.phone;
        }
      }

      if (data.id) {
        const idx = state.appointments.findIndex(function (a) { return Number(a.id) === Number(data.id); });
        if (idx >= 0) {
          state.appointments[idx] = Object.assign({}, state.appointments[idx], data, {
            id: Number(data.id),
            patient_id: patientId,
            patient_name: patientName,
            patient_phone: patientPhone,
            doctor_id: data.doctor_id ? Number(data.doctor_id) : state.appointments[idx].doctor_id,
          });
          saveState(state);
          return state.appointments[idx];
        }
      }

      const id = nextId(state, 'appointments');
      const record = {
        id: id,
        booking_ref: data.booking_ref || `AA-${1000 + id}`,
        patient_id: patientId,
        patient_name: patientName,
        patient_phone: patientPhone,
        doctor_id: data.doctor_id ? Number(data.doctor_id) : (state.doctors[0] ? state.doctors[0].id : 1),
        service_name: String(data.service_name || '').trim(),
        date: data.date || todayISO(),
        time: data.time || '12:00',
        reminder_date: data.reminder_date || data.date || todayISO(),
        reminder_time: data.reminder_time || '11:30',
        reminder_notified: false,
        reason: String(data.reason || data.service_name || 'Consultation').trim(),
        status: data.status || 'pending',
        source: data.source || 'clinic',
        created_at: new Date().toISOString(),
      };
      state.appointments.unshift(record);
      saveState(state);
      return record;
    },

    bookFromWebsite: function (payload) {
      const state = loadState();
      const cleanName = String(payload.name || '').trim();
      const cleanPhone = String(payload.phone || '').trim();
      const normPhone = normalizePhone(cleanPhone);

      // Find or create patient
      let patient = null;
      if (normPhone) {
        patient = state.patients.find(function (p) {
          return normalizePhone(p.phone) === normPhone;
        });
      }
      if (!patient) {
        patient = {
          id: nextId(state, 'patients'),
          name: cleanName,
          age: payload.age ? Number(payload.age) : '',
          gender: payload.gender || 'Female',
          phone: cleanPhone,
          email: String(payload.email || '').trim(),
          address: String(payload.address || '').trim(),
          blood_group: '',
          weight: '',
          allergies: '',
          chronic_diseases: '',
          medical_history: payload.notes ? `Web booking note: ${payload.notes}` : '',
          laser: '',
          session: '',
          created_at: new Date().toISOString(),
        };
        state.patients.unshift(patient);
      }

      const appId = nextId(state, 'appointments');
      const bookingRef = `AA-${String(new Date().getFullYear()).slice(-2)}${String(new Date().getMonth() + 1).padStart(2, '0')}-${100 + appId}`;
      const serviceText = String(payload.service || 'Dermatology Consultation').trim();
      const reasonText = payload.notes ? `${serviceText} — ${String(payload.notes).trim()}` : serviceText;

      const appointment = {
        id: appId,
        booking_ref: bookingRef,
        patient_id: patient.id,
        patient_name: patient.name,
        patient_phone: patient.phone,
        doctor_id: payload.doctor_id ? Number(payload.doctor_id) : (state.doctors[0] ? state.doctors[0].id : 1),
        service_name: serviceText,
        date: payload.date || todayISO(),
        time: payload.time || '12:00',
        reminder_date: payload.date || todayISO(),
        reminder_time: payload.time || '11:30',
        reminder_notified: false,
        reason: reasonText,
        status: 'pending',
        source: 'website',
        created_at: new Date().toISOString(),
      };
      state.appointments.unshift(appointment);
      saveState(state);
      return { appointment: appointment, patient: patient };
    },

    updateAppointmentStatus: function (id, status) {
      const state = loadState();
      const numId = Number(id);
      const item = state.appointments.find(function (a) { return Number(a.id) === numId; });
      if (item) {
        item.status = status;
        saveState(state);
      }
      return item;
    },

    deleteAppointment: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.appointments = state.appointments.filter(function (a) { return Number(a.id) !== numId; });
      saveState(state);
    },

    // ── Sessions ──
    getSessions: function () {
      return loadState().sessions;
    },

    saveSession: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.sessions.findIndex(function (s) { return Number(s.id) === Number(data.id); });
        if (idx >= 0) {
          state.sessions[idx] = Object.assign({}, state.sessions[idx], data, {
            id: Number(data.id),
            patient_id: Number(data.patient_id),
            doctor_id: Number(data.doctor_id),
            energy: data.energy !== '' && data.energy !== undefined ? Number(data.energy) : 0,
          });
          saveState(state);
          return state.sessions[idx];
        }
      }
      const record = {
        id: nextId(state, 'sessions'),
        patient_id: Number(data.patient_id),
        doctor_id: Number(data.doctor_id),
        date: data.date || todayISO(),
        description: String(data.description || '').trim(),
        products: String(data.products || '').trim(),
        advices: String(data.advices || '').trim(),
        diseases: String(data.diseases || '').trim(),
        laser: String(data.laser || '').trim(),
        session: String(data.session || '').trim(),
        energy: data.energy !== '' && data.energy !== undefined ? Number(data.energy) : 0,
        created_at: new Date().toISOString(),
      };
      state.sessions.unshift(record);
      saveState(state);
      return record;
    },

    deleteSession: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.sessions = state.sessions.filter(function (s) { return Number(s.id) !== numId; });
      saveState(state);
    },

    // ── Invoices / Billing ──
    getInvoices: function () {
      return loadState().invoices;
    },

    createInvoice: function (data) {
      const state = loadState();
      const id = nextId(state, 'invoices');
      const items = (data.items || []).map(function (it) {
        return {
          type: it.type,
          ref_id: Number(it.ref_id),
          name: String(it.name || ''),
          quantity: Math.max(1, Number(it.quantity || 1)),
          price: Number(it.price || 0),
          discount: Number(it.discount || 0),
        };
      });

      const subtotal = items.reduce(function (sum, it) { return sum + (it.price * it.quantity); }, 0);
      const itemDiscount = items.reduce(function (sum, it) { return sum + (it.discount || 0); }, 0);
      const extraDiscount = Number(data.discount || 0);
      const total = Math.max(0, subtotal - itemDiscount - extraDiscount);

      const method = data.payment_method || 'Cash';
      let cashAmt = 0;
      let onlineAmt = 0;
      if (method === 'Cash') cashAmt = total;
      else if (method === 'Online') onlineAmt = total;
      else {
        cashAmt = Number(data.cash_amount || 0);
        onlineAmt = Number(data.online_amount || 0);
      }

      // Auto-decrement product stock
      items.forEach(function (it) {
        if (it.type === 'product') {
          const prod = state.products.find(function (p) { return Number(p.id) === Number(it.ref_id); });
          if (prod) {
            prod.stock = Math.max(0, Number(prod.stock || 0) - it.quantity);
          }
        }
      });

      let patientName = data.patient_name || 'Walking Customer';
      let address = data.address || '';
      if (data.patient_id) {
        const p = state.patients.find(function (x) { return Number(x.id) === Number(data.patient_id); });
        if (p) {
          patientName = p.name;
          if (!address) address = p.address || '';
        }
      }

      const invoice = {
        id: id,
        invoice_number: `INV-${1000 + id}`,
        patient_id: data.patient_id ? Number(data.patient_id) : null,
        patient_name: patientName,
        date: data.date || todayISO(),
        subtotal: subtotal,
        item_discount: itemDiscount,
        discount: extraDiscount,
        total: total,
        payment_method: method,
        cash_amount: cashAmt,
        online_amount: onlineAmt,
        address: address,
        status: data.status || 'paid',
        items: items,
        created_at: new Date().toISOString(),
      };

      state.invoices.unshift(invoice);
      saveState(state);
      return invoice;
    },

    toggleInvoiceStatus: function (id) {
      const state = loadState();
      const inv = state.invoices.find(function (i) { return Number(i.id) === Number(id); });
      if (inv) {
        inv.status = inv.status === 'paid' ? 'unpaid' : 'paid';
        saveState(state);
      }
      return inv;
    },

    deleteInvoice: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.invoices = state.invoices.filter(function (i) { return Number(i.id) !== numId; });
      saveState(state);
    },

    // ── Employees, Roles & Attendance ──
    getEmployees: function () {
      return loadState().employees;
    },

    saveEmployee: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.employees.findIndex(function (e) { return Number(e.id) === Number(data.id); });
        if (idx >= 0) {
          state.employees[idx] = Object.assign({}, state.employees[idx], data, {
            id: Number(data.id),
            salary: Number(data.salary || 0),
          });
          saveState(state);
          return state.employees[idx];
        }
      }
      const record = {
        id: nextId(state, 'employees'),
        name: String(data.name || '').trim(),
        role: String(data.role || 'Staff').trim(),
        phone: String(data.phone || '').trim(),
        salary: Number(data.salary || 0),
        status: data.status || 'active',
        created_at: new Date().toISOString(),
      };
      state.employees.unshift(record);
      saveState(state);
      return record;
    },

    deleteEmployee: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.employees = state.employees.filter(function (e) { return Number(e.id) !== numId; });
      state.attendance = state.attendance.filter(function (a) { return Number(a.employee_id) !== numId; });
      saveState(state);
    },

    getEmployeeRoles: function () {
      return loadState().employee_roles;
    },

    addEmployeeRole: function (name) {
      const clean = String(name || '').trim();
      if (!clean) return;
      const state = loadState();
      if (!state.employee_roles.includes(clean)) {
        state.employee_roles.push(clean);
        saveState(state);
      }
    },

    deleteEmployeeRole: function (name) {
      const state = loadState();
      state.employee_roles = state.employee_roles.filter(function (r) { return r !== name; });
      saveState(state);
    },

    getAttendance: function () {
      return loadState().attendance;
    },

    markAttendance: function (employeeId, dateStr, status) {
      const state = loadState();
      const eid = Number(employeeId);
      const d = dateStr || todayISO();
      const existing = state.attendance.find(function (a) {
        return Number(a.employee_id) === eid && a.date === d;
      });
      if (existing) {
        existing.status = status;
      } else {
        state.attendance.unshift({
          id: nextId(state, 'attendance'),
          employee_id: eid,
          date: d,
          status: status,
          created_at: new Date().toISOString(),
        });
      }
      saveState(state);
    },

    payEmployeeSalary: function (employeeId, monthStr) {
      const state = loadState();
      const emp = state.employees.find(function (e) { return Number(e.id) === Number(employeeId); });
      if (!emp) return null;
      const targetMonth = monthStr || monthISO();
      const title = `Salary - ${emp.name}`;
      const alreadyPaid = state.expenses.some(function (ex) {
        return ex.category === 'Salary' && ex.title === title && String(ex.date).slice(0, 7) === targetMonth;
      });
      if (alreadyPaid) return null;
      const payDate = targetMonth === monthISO() ? todayISO() : `${targetMonth}-28`;
      const expense = {
        id: nextId(state, 'expenses'),
        title: title,
        amount: Number(emp.salary || 0),
        category: 'Salary',
        date: payDate,
        created_at: new Date().toISOString(),
      };
      state.expenses.unshift(expense);
      saveState(state);
      return expense;
    },

    // ── Expenses & Categories ──
    getExpenses: function () {
      return loadState().expenses;
    },

    saveExpense: function (data) {
      const state = loadState();
      if (data.id) {
        const idx = state.expenses.findIndex(function (e) { return Number(e.id) === Number(data.id); });
        if (idx >= 0) {
          state.expenses[idx] = Object.assign({}, state.expenses[idx], data, {
            id: Number(data.id),
            amount: Number(data.amount || 0),
          });
          saveState(state);
          return state.expenses[idx];
        }
      }
      const record = {
        id: nextId(state, 'expenses'),
        title: String(data.title || '').trim(),
        amount: Number(data.amount || 0),
        category: String(data.category || 'General').trim(),
        date: data.date || todayISO(),
        created_at: new Date().toISOString(),
      };
      state.expenses.unshift(record);
      saveState(state);
      return record;
    },

    deleteExpense: function (id) {
      const state = loadState();
      const numId = Number(id);
      state.expenses = state.expenses.filter(function (e) { return Number(e.id) !== numId; });
      saveState(state);
    },

    getExpenseCategories: function () {
      return loadState().expense_categories;
    },

    addExpenseCategory: function (name) {
      const clean = String(name || '').trim();
      if (!clean) return;
      const state = loadState();
      if (!state.expense_categories.includes(clean)) {
        state.expense_categories.push(clean);
        saveState(state);
      }
    },

    deleteExpenseCategory: function (name) {
      const state = loadState();
      state.expense_categories = state.expense_categories.filter(function (c) { return c !== name; });
      saveState(state);
    },

    // ── Backup / Restore / Reset / Cloud Sync ──
    exportBackupJSON: function () {
      return JSON.stringify(loadState(), null, 2);
    },

    importBackupJSON: function (jsonText) {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.patients)) {
        throw new Error('Invalid Aesthetic Aura backup file.');
      }
      saveState(parsed);
      return parsed;
    },

    resetToFreshClinic: function () {
      const currentSettings = loadState().settings;
      const fresh = {
        version: 1,
        updatedAt: new Date().toISOString(),
        nextIds: { patients: 1, doctors: 2, services: 15, appointments: 1, sessions: 1, products: 1, invoices: 1, employees: 1, expenses: 1, attendance: 1 },
        settings: currentSettings,
        doctors: defaultDoctors(),
        services: defaultServices(),
        products: [],
        expense_categories: ['General', 'Rent', 'Utility', 'Salary', 'Supplies', 'Marketing'],
        employee_roles: ['Doctor', 'Receptionist', 'Nurse', 'Laser Technician', 'Manager', 'Accountant'],
        patients: [],
        appointments: [],
        sessions: [],
        invoices: [],
        employees: [],
        attendance: [],
        expenses: [],
      };
      saveState(fresh);
      return fresh;
    },

    restoreDemoData: function () {
      const currentSettings = loadState().settings;
      const seed = createSeedState();
      seed.settings = Object.assign(seed.settings, {
        admin_password: currentSettings.admin_password,
        action_password: currentSettings.action_password,
        supabase_url: currentSettings.supabase_url,
        supabase_key: currentSettings.supabase_key,
      });
      saveState(seed);
      return seed;
    },

    pushToSupabase: pushToSupabase,
    pullFromSupabase: pullFromSupabase,
  };

  // Cross-tab reactivity
  window.addEventListener('storage', function (ev) {
    if (ev.key === STORAGE_KEY) {
      window.dispatchEvent(new CustomEvent('aa-db-update', { detail: { source: 'storage' } }));
    }
  });

  global.ClinicDB = ClinicDB;
})(window);
