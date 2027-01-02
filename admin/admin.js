/**
 * Aesthetic Aura Clinic — Complete Web Admin Clinic Management System
 * Full 12-module web replacement for the Electron Clinic Management App:
 * Dashboard, Appointments, Patients (+ Profile), Sessions, Billing (POS + 80mm Receipt),
 * Services, Products, Doctors, Employees (+ Payroll & Attendance Sheet),
 * Expenses, Reports (P&L + Breakdown), Settings (Auth, Action Password, Supabase, Backup).
 */

(function () {
  'use strict';

  const DB = window.ClinicDB;
  const esc = DB.escapeHtml;
  const fmtRs = DB.formatCurrency;
  const fmtDate = DB.formatDateDisplay;
  const fmtTime = DB.formatTime12h;
  const fmtDateTime = DB.formatDateTimeDisplay || function (d) { return fmtDate(d); };

  const SESSION_AUTH_KEY = 'aa_admin_unlocked_v1';

  const WA_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42zM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.89-9.88 9.89zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z"/></svg>`;
  const TRASH_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;

  const _todayStr = DB.todayISO();
  const _todayParts = _todayStr.split('-');
  const _curYear = Number(_todayParts[0]) || new Date().getFullYear();
  const _curMonth = Number(_todayParts[1]) || (new Date().getMonth() + 1);
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function makePeriodSlot(mode) {
    return {
      mode: mode || 'Monthly',
      date: _todayStr,
      month: _curMonth,
      year: _curYear,
      start: `${_curYear}-${String(_curMonth).padStart(2, '0')}-01`,
      end: _todayStr,
    };
  }

  const state = {
    view: 'dashboard',
    showFigures: true,
    smartPeriod: {
      dash: makePeriodSlot('Monthly'),
      app: makePeriodSlot('Daily'),
      sess: makePeriodSlot('All'),
      sales: makePeriodSlot('Monthly'),
      exp: makePeriodSlot('Monthly'),
      rep: makePeriodSlot('Monthly'),
    },
    dashPeriod: 'Monthly',
    dashCustom: { start: DB.todayISO(), end: DB.todayISO() },
    dashBookingTab: 'Today',
    appPeriod: 'Today',
    appStatus: 'all',
    appDoctor: 'all',
    appSearch: '',
    appSort: 'date-asc',
    blogSearch: '',
    blogStatus: 'all',
    blogCat: 'All',
    blogDraftImage: 'assets/images/clinic-care.jpg',
    revStatus: 'all',
    revType: 'all',
    revSearch: '',
    patSearch: '',
    patType: 'all',
    patDate: 'All',
    patSort: 'latest',
    selectedPatientId: null,
    patientProfileTab: 'sessions',
    sessPeriod: 'All',
    sessDoctor: 'all',
    sessSearch: '',
    sessSort: 'latest',
    salesTab: 'all',
    salesPeriod: 'Monthly',
    salesPayFilter: 'all',
    salesStatusFilter: 'all',
    salesSearch: '',
    salesCustom: { start: DB.todayISO(), end: DB.todayISO() },
    soundEnabled: localStorage.getItem('aa_admin_sound') !== '0',
    knownOrderIds: new Set(),
    billPeriod: 'Monthly',
    billPayFilter: 'all',
    billSearch: '',
    billSort: 'date-desc',
    billCustom: { start: DB.todayISO(), end: DB.todayISO() },
    servSearch: '',
    servDept: 'All',
    servPrice: 'All',
    servSort: 'latest',
    prodSearch: '',
    prodCat: 'All',
    prodStock: 'all',
    prodSort: 'latest',
    prodDraftImage: 'assets/images/clinic-care.jpg',
    ordPeriod: 'All',
    ordStatus: 'all',
    ordSearch: '',
    docSearch: '',
    docSort: 'latest',
    expPeriod: 'Monthly',
    expCat: 'All',
    expSearch: '',
    repPeriod: 'Monthly',
    repCustom: { start: DB.todayISO(), end: DB.todayISO() },
    pendingActionCb: null,
    confirmState: null,
    invoiceDraft: {
      mode: 'existing',
      patient_id: '',
      newName: '',
      newPhone: '',
      newAddress: '',
      items: [],
      discount: 0,
      payment_method: 'Cash',
      cash_amount: 0,
      online_amount: 0,
      status: 'paid',
      date: DB.todayISO(),
      time: DB.nowTime24 ? DB.nowTime24() : '12:00',
    },
  };

  const VIEW_TITLES = {
    dashboard: 'Dashboard',
    appointments: 'Appointments & Reminders',
    patients: 'Patients & Customers',
    sessions: 'Treatment Sessions',
    sales: 'Sales & Billing',
    billing: 'Sales & Billing',
    orders: 'Sales & Billing',
    services: 'Treatments & Services',
    products: 'Products & Shop',
    doctors: 'Doctors',
    blogs: 'Blog Posts',
    reviews: 'Reviews',
    expenses: 'Expenses',
    reports: 'Reports',
    settings: 'Settings',
  };

  // ── Toast ──
  function toast(msg, type) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type || ''}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 3200);
  }

  // ── Modal Engine ──
  function openModal(title, bodyHtml, footHtml, size) {
    const backdrop = document.getElementById('adminModal');
    const box = document.getElementById('adminModalBox');
    const titleEl = document.getElementById('adminModalTitle');
    const bodyEl = document.getElementById('adminModalBody');
    const footEl = document.getElementById('adminModalFoot');
    if (!backdrop || !box) return;

    box.className = 'modal-box' + (size ? ' ' + size : '');
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    if (footHtml) {
      footEl.innerHTML = footHtml;
      footEl.style.display = 'flex';
    } else {
      footEl.innerHTML = '';
      footEl.style.display = 'none';
    }
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    enhanceSearchableSelects(bodyEl);
  }

  // ── Searchable Read-Only Dropdown Enhancer ──
  let ssDocListenerBound = false;
  function closeAllSearchSelects(exceptWrap) {
    document.querySelectorAll('.ss-wrap.open').forEach(function (w) {
      if (w !== exceptWrap) {
        w.classList.remove('open', 'ss-up', 'ss-right');
        const tr = w.querySelector('.ss-trigger');
        if (tr) tr.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function enhanceSearchableSelects(root) {
    if (!root) return;
    if (!ssDocListenerBound) {
      ssDocListenerBound = true;
      document.addEventListener('click', function (ev) {
        if (!ev.target.closest('.ss-wrap')) closeAllSearchSelects(null);
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') closeAllSearchSelects(null);
      });
    }

    const selects = root.querySelectorAll('select.select');
    selects.forEach(function (sel) {
      if (sel.dataset.ssEnhanced === '1') return;
      if (sel.closest('td')) return; // keep tiny inline table-cell status selects compact
      sel.dataset.ssEnhanced = '1';

      const wrap = document.createElement('div');
      wrap.className = 'ss-wrap';
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      sel.classList.add('ss-native-hidden');
      sel.tabIndex = -1;

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'ss-trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.innerHTML = `<span class="ss-trigger-text"></span><svg class="ss-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;

      const menu = document.createElement('div');
      menu.className = 'ss-menu';
      menu.innerHTML = `
        <div class="ss-search-box">
          <input type="search" class="ss-search-input" placeholder="Search options..." autocomplete="off">
        </div>
        <div class="ss-options" role="listbox"></div>
      `;

      wrap.appendChild(trigger);
      wrap.appendChild(menu);

      const triggerText = trigger.querySelector('.ss-trigger-text');
      const searchInput = menu.querySelector('.ss-search-input');
      const listEl = menu.querySelector('.ss-options');
      let focusIdx = -1;

      function syncTrigger() {
        const opt = sel.options[sel.selectedIndex] || sel.options[0];
        triggerText.textContent = opt ? opt.textContent : 'Select...';
        triggerText.classList.toggle('is-placeholder', Boolean(opt && opt.value === ''));
      }

      function renderOptions(query) {
        const q = String(query || '').trim().toLowerCase();
        listEl.innerHTML = '';
        focusIdx = -1;
        let visibleCount = 0;

        function appendOption(opt) {
          const text = opt.textContent || '';
          if (q && !text.toLowerCase().includes(q)) return;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ss-option' + (opt.value === sel.value ? ' selected' : '');
          btn.setAttribute('role', 'option');
          btn.setAttribute('aria-selected', opt.value === sel.value ? 'true' : 'false');
          btn.dataset.value = opt.value;
          btn.textContent = text;
          btn.addEventListener('click', function () {
            sel.value = opt.value;
            syncTrigger();
            closeAllSearchSelects(null);
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          });
          listEl.appendChild(btn);
          visibleCount++;
        }

        Array.from(sel.children).forEach(function (child) {
          if (child.tagName === 'OPTGROUP') {
            const matching = Array.from(child.children).filter(function (o) {
              return !q || (o.textContent || '').toLowerCase().includes(q);
            });
            if (matching.length) {
              const gl = document.createElement('div');
              gl.className = 'ss-group-label';
              gl.textContent = child.label || '';
              listEl.appendChild(gl);
              matching.forEach(appendOption);
            }
          } else if (child.tagName === 'OPTION') {
            appendOption(child);
          }
        });

        if (!visibleCount) {
          listEl.innerHTML = `<div class="ss-empty">No matching options</div>`;
        }
      }

      function openMenu() {
        const wasOpen = wrap.classList.contains('open');
        closeAllSearchSelects(wasOpen ? null : wrap);
        if (wasOpen) return;
        const rect = trigger.getBoundingClientRect();
        const modalBody = wrap.closest('.modal-body');
        const boundsBottom = modalBody ? Math.min(window.innerHeight || 800, modalBody.getBoundingClientRect().bottom) : (window.innerHeight || 800);
        const boundsTop = modalBody ? Math.max(0, modalBody.getBoundingClientRect().top) : 0;
        const spaceBelow = boundsBottom - rect.bottom;
        const spaceAbove = rect.top - boundsTop;
        wrap.classList.toggle('ss-up', spaceBelow < 240 && spaceAbove > spaceBelow);
        const estMenuW = Math.max(rect.width, 220);
        const spaceRight = (window.innerWidth || 1200) - rect.left;
        wrap.classList.toggle('ss-right', !wrap.closest('.field') && spaceRight < estMenuW + 12 && rect.right > estMenuW);
        wrap.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
        searchInput.value = '';
        renderOptions('');
        if ((window.innerWidth || 1024) > 760) {
          setTimeout(function () { searchInput.focus(); }, 10);
        }
      }

      trigger.addEventListener('click', openMenu);
      searchInput.addEventListener('input', function () { renderOptions(searchInput.value); });
      searchInput.addEventListener('keydown', function (ev) {
        const opts = Array.from(listEl.querySelectorAll('.ss-option'));
        if (!opts.length) return;
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          focusIdx = (focusIdx + 1) % opts.length;
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          focusIdx = (focusIdx - 1 + opts.length) % opts.length;
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          const target = opts[focusIdx >= 0 ? focusIdx : 0];
          if (target) target.click();
          return;
        } else {
          return;
        }
        opts.forEach(function (o, i) { o.classList.toggle('focused', i === focusIdx); });
        if (opts[focusIdx]) opts[focusIdx].scrollIntoView({ block: 'nearest' });
      });

      sel.addEventListener('change', syncTrigger);
      syncTrigger();
    });
  }

  function closeModal() {
    const backdrop = document.getElementById('adminModal');
    if (!backdrop) return;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal-backdrop.open')) {
      document.body.classList.remove('modal-open');
    }
  }

  // ── Styled In-App Confirmation Popup (Guards Every Admin Mutation) ──
  function confirmAction(opts, onConfirm, onCancel) {
    const modal = document.getElementById('confirmActionModal');
    const titleEl = document.getElementById('confirmActionTitle');
    const msgEl = document.getElementById('confirmActionMessage');
    const detailEl = document.getElementById('confirmActionDetail');
    const iconEl = document.getElementById('confirmActionIcon');
    const proceedBtn = document.getElementById('proceedConfirmActionBtn');
    if (!modal || !titleEl || !msgEl || !proceedBtn) {
      if (typeof onConfirm === 'function') onConfirm();
      return;
    }

    const isDanger = Boolean(opts && opts.danger);
    titleEl.textContent = (opts && opts.title) || 'Confirm Action';
    msgEl.textContent = (opts && opts.message) || 'Are you sure you want to proceed with this change?';

    if (detailEl) {
      if (opts && opts.detail) {
        detailEl.textContent = opts.detail;
        detailEl.style.display = 'block';
      } else {
        detailEl.textContent = '';
        detailEl.style.display = 'none';
      }
    }

    if (iconEl) {
      iconEl.className = 'confirm-badge-icon' + (isDanger ? ' is-danger' : '');
      iconEl.innerHTML = isDanger
        ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
        : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>';
    }

    proceedBtn.textContent = (opts && opts.confirmText) || (isDanger ? 'Yes, Proceed' : 'Yes, Confirm');
    proceedBtn.className = 'btn ' + (isDanger ? 'btn-danger' : 'btn-primary');

    state.confirmState = { onConfirm: onConfirm, onCancel: onCancel };
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setTimeout(function () { proceedBtn.focus(); }, 30);
  }

  function closeConfirmModal(runCancel) {
    const modal = document.getElementById('confirmActionModal');
    const st = state.confirmState;
    state.confirmState = null;
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    if (!document.querySelector('.modal-backdrop.open')) {
      document.body.classList.remove('modal-open');
    }
    if (runCancel && st && typeof st.onCancel === 'function') {
      st.onCancel();
    }
  }

  // ── Action Password Gate (ports Electron PasswordModal.jsx) ──
  function requireActionPassword(actionName, callback) {
    const pass = (DB.getSettings().action_password || '').trim();
    if (!pass) {
      callback();
      return;
    }
    state.pendingActionCb = callback;
    const modal = document.getElementById('actionPassModal');
    const sub = document.getElementById('actionPassSubtitle');
    const input = document.getElementById('actionPassInput');
    const err = document.getElementById('actionPassError');
    sub.textContent = `Enter the clinic security password to authorize: ${actionName}.`;
    input.value = '';
    err.textContent = '';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setTimeout(function () { input.focus(); }, 40);
  }

  function closeActionPassModal() {
    const modal = document.getElementById('actionPassModal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    if (!document.querySelector('.modal-backdrop.open')) {
      document.body.classList.remove('modal-open');
    }
    state.pendingActionCb = null;
  }

  // ── Helpers ──
  function maskAmt(val) {
    return state.showFigures ? fmtRs(val) : 'Rs. •••••';
  }

  function doctorName(id) {
    const d = DB.getDoctors().find(function (x) { return Number(x.id) === Number(id); });
    return d ? d.name : 'Dr. Maryum Qazi';
  }

  function patientName(id, fallback) {
    if (!id) return fallback || 'Walk-in Customer';
    const p = DB.getPatientById(id);
    return p ? p.name : (fallback || `Patient #${id}`);
  }

  function statusBadge(status) {
    const map = {
      confirmed: 'badge-info',
      packed: 'badge-info',
      shipped: 'badge-gold',
      delivered: 'badge-success',
      completed: 'badge-success',
      paid: 'badge-success',
      active: 'badge-success',
      Present: 'badge-success',
      pending: 'badge-warning',
      unpaid: 'badge-danger',
      cancelled: 'badge-danger',
      inactive: 'badge-neutral',
      Absent: 'badge-danger',
      Leave: 'badge-info',
      'Half Day': 'badge-warning',
    };
    const cls = map[status] || 'badge-neutral';
    return `<span class="badge ${cls}">${esc(status)}</span>`;
  }

  function updateSidebarBadges() {
    const apps = DB.getAppointments();
    const pendingCount = apps.filter(function (a) { return a.status === 'pending'; }).length;
    const appBadge = document.getElementById('pendingAppsBadge');
    if (appBadge) {
      appBadge.textContent = String(pendingCount);
      appBadge.style.display = pendingCount > 0 ? 'inline-flex' : 'none';
    }

    const pendingOrders = (DB.getOrders ? DB.getOrders() : []).filter(function (o) { return o.status === 'pending'; }).length;
    const ordBadge = document.getElementById('pendingOrdersBadge');
    if (ordBadge) {
      ordBadge.textContent = String(pendingOrders);
      ordBadge.style.display = pendingOrders > 0 ? 'inline-flex' : 'none';
    }

    const lowCount = DB.getProducts().filter(function (p) { return Number(p.stock || 0) <= 5; }).length;
    const prodBadge = document.getElementById('lowStockBadge');
    if (prodBadge) {
      prodBadge.textContent = String(lowCount);
      prodBadge.style.display = lowCount > 0 ? 'inline-flex' : 'none';
    }

    const pendingReviews = (DB.getReviews ? DB.getReviews(false) : []).filter(function (r) { return r.status === 'pending'; }).length;
    const revBadge = document.getElementById('pendingReviewsBadge');
    if (revBadge) {
      revBadge.textContent = String(pendingReviews);
      revBadge.style.display = pendingReviews > 0 ? 'inline-flex' : 'none';
    }
  }

  // ── Reminder Checker (ports Electron ReminderManager.jsx) ──
  function checkReminders() {
    const now = new Date();
    const today = DB.todayISO();
    const apps = DB.getAppointments();
    const due = apps.find(function (a) {
      if (a.status !== 'pending' && a.status !== 'confirmed') return false;
      if (a.reminder_notified) return false;
      if (!a.reminder_date || !a.reminder_time) return false;
      if (a.reminder_date !== today) return false;
      const dt = new Date(`${a.reminder_date}T${a.reminder_time}`);
      const diffMin = (now - dt) / 60000;
      return diffMin >= 0 && diffMin <= 60;
    });
    const banner = document.getElementById('reminderBanner');
    const txt = document.getElementById('reminderBannerText');
    if (due && banner && txt) {
      txt.textContent = `Upcoming Appointment Reminder: ${due.patient_name} at ${fmtTime(due.time)} — ${due.service_name || due.reason}`;
      banner.classList.add('show');
      banner.dataset.appId = String(due.id);
    }
  }

  // ── Instant Order Notification Sound (Web Audio API Chime — zero external files) ──
  function playOrderChime() {
    if (!state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = [
        { freq: 880, start: 0, dur: 0.22, gain: 0.16 },
        { freq: 1174.66, start: 0.14, dur: 0.34, gain: 0.18 },
      ];
      notes.forEach(function (n) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        g.gain.setValueAtTime(0.001, now + n.start);
        g.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.05);
      });
    } catch (e) {}
  }

  function seedKnownOrders() {
    const orders = DB.getOrders ? DB.getOrders() : [];
    state.knownOrderIds = new Set(orders.map(function (o) { return Number(o.id); }));
  }

  function checkNewIncomingOrders(explicitOrder) {
    if (sessionStorage.getItem(SESSION_AUTH_KEY) !== '1') return;
    const orders = DB.getOrders ? DB.getOrders() : [];
    let foundNew = null;

    if (explicitOrder && explicitOrder.id && !state.knownOrderIds.has(Number(explicitOrder.id))) {
      state.knownOrderIds.add(Number(explicitOrder.id));
      foundNew = explicitOrder;
    } else {
      orders.forEach(function (o) {
        const oid = Number(o.id);
        if (!state.knownOrderIds.has(oid)) {
          state.knownOrderIds.add(oid);
          if (!foundNew) foundNew = o;
        }
      });
    }

    if (foundNew) {
      playOrderChime();
      toast(`New Shop Order ${foundNew.order_number || ''} · ${foundNew.customer_name || 'Customer'} (${fmtRs(foundNew.total || 0)})`, 'success');
      updateSidebarBadges();
      render();
    }
  }

  function toggleSoundAlerts() {
    state.soundEnabled = !state.soundEnabled;
    try { localStorage.setItem('aa_admin_sound', state.soundEnabled ? '1' : '0'); } catch (e) {}
    const btn = document.getElementById('soundToggleBtn');
    if (btn) btn.textContent = state.soundEnabled ? 'Sound: On' : 'Sound: Muted';
    if (state.soundEnabled) {
      playOrderChime();
      toast('New order sound alerts enabled', 'success');
    } else {
      toast('Order alert sound muted');
    }
  }

  function switchView(viewName) {
    if (viewName === 'billing') {
      state.salesTab = 'invoices';
      viewName = 'sales';
    } else if (viewName === 'orders') {
      state.salesTab = 'orders';
      viewName = 'sales';
    }
    state.view = viewName;
    if (viewName !== 'patients') state.selectedPatientId = null;
    const navKey = viewName === 'doctors' ? 'sessions' : viewName;
    document.querySelectorAll('#sidebarNav .nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.view === navKey);
    });
    const titleEl = document.getElementById('topbarTitle');
    if (titleEl) titleEl.textContent = VIEW_TITLES[viewName] || 'Clinic Admin';
    closeMobileSidebar();
    render();
  }

  function closeMobileSidebar() {
    const sb = document.getElementById('adminSidebar');
    const bd = document.getElementById('sidebarBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  // ── Smart Period Bar (Medina-style Daily / Monthly / Annual / Custom / All navigator) ──
  function getPeriodSlot(key) {
    if (!state.smartPeriod[key]) state.smartPeriod[key] = makePeriodSlot('Monthly');
    return state.smartPeriod[key];
  }

  function matchesSmartPeriod(isoDate, key) {
    const slot = getPeriodSlot(key);
    if (slot.mode === 'All') return true;
    const d = String(isoDate || '').slice(0, 10);
    if (!d) return false;
    if (slot.mode === 'Daily') return d === slot.date;
    if (slot.mode === 'Monthly') {
      const prefix = `${slot.year}-${String(slot.month).padStart(2, '0')}`;
      return d.startsWith(prefix);
    }
    if (slot.mode === 'Annual') return d.startsWith(String(slot.year));
    if (slot.mode === 'Custom') {
      if (slot.start && d < slot.start) return false;
      if (slot.end && d > slot.end) return false;
      return true;
    }
    return true;
  }

  function getSmartPeriodLabel(key) {
    const slot = getPeriodSlot(key);
    if (slot.mode === 'All') return 'All Time';
    if (slot.mode === 'Daily') return fmtDate(slot.date);
    if (slot.mode === 'Monthly') return `${MONTH_NAMES[(slot.month - 1) % 12]} ${slot.year}`;
    if (slot.mode === 'Annual') return String(slot.year);
    if (slot.mode === 'Custom') return `${fmtDate(slot.start)} – ${fmtDate(slot.end)}`;
    return slot.mode;
  }

  function renderPeriodBar(key) {
    const slot = getPeriodSlot(key);
    const modes = ['Daily', 'Monthly', 'Annual', 'Custom', 'All'];
    const years = [];
    for (let y = _curYear + 1; y >= _curYear - 5; y--) years.push(y);

    let navHtml = '';
    if (slot.mode === 'Daily') {
      navHtml = `
        <div class="pf-nav">
          <button type="button" class="pf-arrow" title="Previous day" onclick="AAAdmin.stepSmartPeriod('${key}', -1)">&lsaquo;</button>
          <input type="date" class="pf-date-input tabular" value="${esc(slot.date)}" onchange="AAAdmin.setSmartField('${key}', 'date', this.value)">
          <button type="button" class="pf-arrow" title="Next day" onclick="AAAdmin.stepSmartPeriod('${key}', 1)">&rsaquo;</button>
          <button type="button" class="pf-today-btn" onclick="AAAdmin.resetSmartToday('${key}')">Today</button>
        </div>
      `;
    } else if (slot.mode === 'Monthly') {
      navHtml = `
        <div class="pf-nav">
          <button type="button" class="pf-arrow" title="Previous month" onclick="AAAdmin.stepSmartPeriod('${key}', -1)">&lsaquo;</button>
          <select class="pf-select" aria-label="Select month" onchange="AAAdmin.setSmartField('${key}', 'month', Number(this.value))">
            ${MONTH_NAMES.map(function (m, idx) {
              return `<option value="${idx + 1}" ${slot.month === (idx + 1) ? 'selected' : ''}>${m}</option>`;
            }).join('')}
          </select>
          <select class="pf-select tabular" aria-label="Select year" onchange="AAAdmin.setSmartField('${key}', 'year', Number(this.value))">
            ${years.map(function (y) {
              return `<option value="${y}" ${slot.year === y ? 'selected' : ''}>${y}</option>`;
            }).join('')}
          </select>
          <button type="button" class="pf-arrow" title="Next month" onclick="AAAdmin.stepSmartPeriod('${key}', 1)">&rsaquo;</button>
          <button type="button" class="pf-today-btn" onclick="AAAdmin.resetSmartToday('${key}')">This Month</button>
        </div>
      `;
    } else if (slot.mode === 'Annual') {
      navHtml = `
        <div class="pf-nav">
          <button type="button" class="pf-arrow" title="Previous year" onclick="AAAdmin.stepSmartPeriod('${key}', -1)">&lsaquo;</button>
          <select class="pf-select tabular" aria-label="Select year" onchange="AAAdmin.setSmartField('${key}', 'year', Number(this.value))">
            ${years.map(function (y) {
              return `<option value="${y}" ${slot.year === y ? 'selected' : ''}>${y}</option>`;
            }).join('')}
          </select>
          <button type="button" class="pf-arrow" title="Next year" onclick="AAAdmin.stepSmartPeriod('${key}', 1)">&rsaquo;</button>
          <button type="button" class="pf-today-btn" onclick="AAAdmin.resetSmartToday('${key}')">This Year</button>
        </div>
      `;
    } else if (slot.mode === 'Custom') {
      navHtml = `
        <div class="pf-nav pf-nav-custom">
          <input type="date" class="pf-date-input tabular" value="${esc(slot.start)}" onchange="AAAdmin.setSmartField('${key}', 'start', this.value)">
          <span class="pf-to">to</span>
          <input type="date" class="pf-date-input tabular" value="${esc(slot.end)}" onchange="AAAdmin.setSmartField('${key}', 'end', this.value)">
        </div>
      `;
    }

    return `
      <div class="aa-period-bar">
        <span class="pf-label">Period</span>
        <div class="pf-modes" role="tablist" aria-label="Period mode">
          ${modes.map(function (m) {
            return `<button type="button" class="pf-mode-btn ${slot.mode === m ? 'active' : ''}" onclick="AAAdmin.setSmartMode('${key}', '${m}')">${m}</button>`;
          }).join('')}
        </div>
        ${navHtml}
      </div>
    `;
  }

  // =========================================================================
  // 1. DASHBOARD VIEW
  // =========================================================================
  function renderDashboard() {
    const invoices = DB.getInvoices().filter(function (i) {
      return matchesSmartPeriod(i.date, 'dash');
    });
    const allOrders = DB.getOrders ? DB.getOrders() : [];
    const periodPaidOrders = allOrders.filter(function (o) {
      return o.status !== 'cancelled' && matchesSmartPeriod(o.date, 'dash');
    });
    const pendingOrdersCount = allOrders.filter(function (o) { return o.status === 'pending'; }).length;
    const expenses = DB.getExpenses().filter(function (e) {
      return matchesSmartPeriod(e.date, 'dash');
    });
    const allPatients = DB.getPatients();
    const allApps = DB.getAppointments();
    const today = DB.todayISO();

    const shopSales = periodPaidOrders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    const grossSales = invoices.reduce(function (s, i) { return s + Number(i.subtotal || i.total || 0); }, 0) + shopSales;
    const totalDiscounts = invoices.reduce(function (s, i) { return s + Number(i.item_discount || 0) + Number(i.discount || 0); }, 0);
    const totalExpenses = expenses.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    const netProfit = grossSales - totalDiscounts - totalExpenses;

    const todayApps = allApps.filter(function (a) { return a.date === today && a.status !== 'cancelled'; }).length;
    const pendingWeb = allApps.filter(function (a) { return a.status === 'pending' && a.source === 'website'; }).length;

    // Top service, top product, items sold
    const servMap = {};
    const prodMap = {};
    let totalItemsSold = 0;
    invoices.forEach(function (inv) {
      (inv.items || []).forEach(function (it) {
        if (it.type === 'service') {
          servMap[it.name] = (servMap[it.name] || 0) + Number(it.quantity || 1);
          totalItemsSold += Number(it.quantity || 1);
        } else if (it.type === 'product') {
          prodMap[it.name] = (prodMap[it.name] || 0) + Number(it.quantity || 1);
          totalItemsSold += Number(it.quantity || 1);
        }
      });
    });

    function topEntry(map) {
      const entries = Object.entries(map).sort(function (a, b) { return b[1] - a[1]; });
      return entries.length ? `${entries[0][0]} (${entries[0][1]})` : 'None yet';
    }

    const todayCount = allApps.filter(function (a) { return DB.matchesPeriod(a.date, 'Today') && a.status !== 'cancelled'; }).length;
    const weekCount = allApps.filter(function (a) { return DB.matchesPeriod(a.date, 'ThisWeek') && a.status !== 'cancelled'; }).length;
    const monthCount = allApps.filter(function (a) { return DB.matchesPeriod(a.date, 'ThisMonth') && a.status !== 'cancelled'; }).length;
    const upcomingCount = allApps.filter(function (a) { return a.date >= today && a.status !== 'cancelled'; }).length;

    const activeBookingList = allApps.filter(function (a) {
      if (a.status === 'cancelled') return false;
      if (state.dashBookingTab === 'Today') return DB.matchesPeriod(a.date, 'Today');
      if (state.dashBookingTab === 'ThisWeek') return DB.matchesPeriod(a.date, 'ThisWeek');
      if (state.dashBookingTab === 'ThisMonth') return DB.matchesPeriod(a.date, 'ThisMonth');
      return a.date >= today;
    }).sort(function (a, b) {
      return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
    }).slice(0, 12);

    const periodLabel = getSmartPeriodLabel('dash');

    const bookingTabs = [
      { id: 'Today', label: "Today's", count: todayCount },
      { id: 'ThisWeek', label: 'This Week', count: weekCount },
      { id: 'ThisMonth', label: 'This Month', count: monthCount },
      { id: 'Upcoming', label: 'All Upcoming', count: upcomingCount },
    ].map(function (t) {
      return `<button type="button" class="seg-btn ${state.dashBookingTab === t.id ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('dashBookingTab','${t.id}')">${t.label} <span class="seg-count">${t.count}</span></button>`;
    }).join('');

    return `
      <div class="toolbar">
        <div class="toolbar-group">
          ${renderPeriodBar('dash')}
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.toggleFigures()">
            ${state.showFigures ? 'Hide Figures' : 'Show Figures'}
          </button>
          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openPatientModal()">+ Add Patient</button>
          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openProductModal()">+ Add Product</button>
          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openBlogModal()">+ New Blog</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="AAAdmin.openInvoiceModal()">+ New Invoice</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Gross Sales (${esc(periodLabel)})</div>
          <div class="kpi-value">${maskAmt(grossSales)}</div>
          <div class="kpi-sub tabular">${invoices.length} invoices &middot; ${periodPaidOrders.length} shop orders</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Online Shop Sales (${esc(periodLabel)})</div>
          <div class="kpi-value gold">${maskAmt(shopSales)}</div>
          <div class="kpi-sub tabular">${pendingOrdersCount} order${pendingOrdersCount === 1 ? '' : 's'} to send</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Expenses (${esc(periodLabel)})</div>
          <div class="kpi-value danger">${maskAmt(totalExpenses)}</div>
          <div class="kpi-sub tabular">${expenses.length} recorded expense${expenses.length === 1 ? '' : 's'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Net Profit (${esc(periodLabel)})</div>
          <div class="kpi-value ${netProfit >= 0 ? 'success' : 'danger'}">${maskAmt(netProfit)}</div>
          <div class="kpi-sub">Clinic + Shop − Discounts − Expenses</div>
        </div>
      </div>

      <div class="kpi-grid kpi-grid-5">
        <div class="kpi-card">
          <div class="kpi-label">Total Patients</div>
          <div class="kpi-value">${allPatients.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Today's Bookings</div>
          <div class="kpi-value">${todayApps}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Pending Web Bookings</div>
          <div class="kpi-value gold">${pendingWeb}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Top Service (${esc(periodLabel)})</div>
          <div class="kpi-value" style="font-size:14px; padding-top:4px;">${esc(topEntry(servMap))}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Items Billed (${esc(periodLabel)})</div>
          <div class="kpi-value">${totalItemsSold}</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
            <h2 class="panel-title">Patient Bookings &amp; Visit Reminders</h2>
            <div class="segmented">${bookingTabs}</div>
          </div>
          <div class="toolbar-group">
            <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.switchView('appointments')">All Appointments</button>
            <button type="button" class="btn btn-primary btn-xs" onclick="AAAdmin.openAppointmentModal()">+ Book Visit</button>
          </div>
        </div>
        <div class="table-wrap">
          ${activeBookingList.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Schedule</th>
                  <th>Treatment</th>
                  <th>Visit Reminder</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${activeBookingList.map(function (a) {
                  return `
                    <tr>
                      <td>
                        <div class="cell-primary">${esc(a.patient_name)} <span class="badge ${a.source === 'website' ? 'badge-gold' : 'badge-neutral'}" style="margin-left:4px;">${a.source === 'website' ? 'Web' : 'Clinic'}</span></div>
                        <div class="cell-sub tabular">${esc(a.patient_phone || '—')}</div>
                      </td>
                      <td class="tabular">
                        <div class="cell-primary">${fmtDate(a.date)}</div>
                        <div class="cell-sub">${fmtTime(a.time)}</div>
                      </td>
                      <td>${esc(a.service_name || a.reason || 'Consultation')}</td>
                      <td>
                        <button type="button" class="wa-remind-btn ${a.reminder_notified ? 'reminded' : ''}" onclick="AAAdmin.sendWhatsAppReminder(${a.id})" title="Send visit reminder on WhatsApp to ${esc(a.patient_name)}">
                          ${WA_ICON_SVG}
                          <span>${a.reminder_notified ? 'Reminded' : 'WhatsApp'}</span>
                        </button>
                      </td>
                      <td>${statusBadge(a.status)}</td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          ${a.status === 'pending' ? `<button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setAppStatus(${a.id},'confirmed')">Confirm</button>` : ''}
                          ${a.status !== 'completed' ? `<button type="button" class="btn btn-success btn-xs" onclick="AAAdmin.setAppStatus(${a.id},'completed')">Done</button>` : ''}
                          <button type="button" class="btn btn-primary btn-xs" onclick="AAAdmin.billFromAppointment(${a.id})">Bill</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `
            <div class="empty-state">
              <h3>No bookings in this window</h3>
              <p>Switch tabs above or add a clinic appointment. Website bookings appear here automatically.</p>
              <button type="button" class="btn btn-primary btn-xs" onclick="AAAdmin.openAppointmentModal()">Schedule Appointment</button>
            </div>
          `}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 2. APPOINTMENTS VIEW
  // =========================================================================
  function renderAppointments() {
    const allApps = DB.getAppointments();
    const doctors = DB.getDoctors();
    const q = state.appSearch.trim().toLowerCase();

    const cToday = allApps.filter(function (a) { return DB.matchesPeriod(a.date, 'Today'); }).length;
    const cWeek = allApps.filter(function (a) { return DB.matchesPeriod(a.date, 'ThisWeek'); }).length;
    const cMonth = allApps.filter(function (a) { return DB.matchesPeriod(a.date, 'ThisMonth'); }).length;
    const cAll = allApps.length;

    const periodApps = allApps.filter(function (a) { return matchesSmartPeriod(a.date, 'app'); });
    const filtered = periodApps.filter(function (a) {
      if (state.appStatus !== 'all' && a.status !== state.appStatus) return false;
      if (state.appDoctor !== 'all' && String(a.doctor_id) !== String(state.appDoctor)) return false;
      if (q) {
        const hay = `${a.booking_ref || ''} ${a.patient_name || ''} ${a.patient_phone || ''} ${a.service_name || ''} ${a.reason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (state.appSort === 'date-asc') return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
      if (state.appSort === 'patient-alpha') return (a.patient_name || '').localeCompare(b.patient_name || '');
      return `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
    });

    const stats = {
      total: periodApps.length,
      pending: periodApps.filter(function (a) { return a.status === 'pending'; }).length,
      confirmed: periodApps.filter(function (a) { return a.status === 'confirmed'; }).length,
      completed: periodApps.filter(function (a) { return a.status === 'completed'; }).length,
      cancelled: periodApps.filter(function (a) { return a.status === 'cancelled'; }).length,
    };

    const statusTabs = [
      { id: 'pending', label: 'Pending', count: stats.pending },
      { id: 'confirmed', label: 'Confirmed', count: stats.confirmed },
      { id: 'completed', label: 'Completed', count: stats.completed },
      { id: 'cancelled', label: 'Cancelled', count: stats.cancelled },
      { id: 'all', label: 'All', count: stats.total },
    ];

    const periodMap = [
      { id: 'Today', label: "Today's", count: cToday },
      { id: 'ThisWeek', label: 'This Week', count: cWeek },
      { id: 'ThisMonth', label: 'This Month', count: cMonth },
      { id: 'All', label: 'All Dates', count: cAll },
    ];

    return `
      <div class="kpi-grid">
        <div class="kpi-card is-clickable" onclick="AAAdmin.setAppFilter('appStatus','pending')"><div class="kpi-label">Pending Approval</div><div class="kpi-value warning">${stats.pending}</div></div>
        <div class="kpi-card is-clickable" onclick="AAAdmin.setAppFilter('appStatus','confirmed')"><div class="kpi-label">Confirmed Visits</div><div class="kpi-value">${stats.confirmed}</div></div>
        <div class="kpi-card is-clickable" onclick="AAAdmin.setAppFilter('appStatus','completed')"><div class="kpi-label">Completed</div><div class="kpi-value success">${stats.completed}</div></div>
        <div class="kpi-card is-clickable" onclick="AAAdmin.setAppFilter('appStatus','all')"><div class="kpi-label">Total Bookings</div><div class="kpi-value">${stats.total}</div></div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;">
        <div class="toolbar-group">
          ${renderPeriodBar('app')}
        </div>
        <button type="button" class="btn btn-primary" onclick="AAAdmin.openAppointmentModal()">+ New Appointment</button>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="segmented">
            ${statusTabs.map(function (st) {
              return `<button type="button" class="seg-btn ${state.appStatus === st.id ? 'active' : ''}" onclick="AAAdmin.setAppFilter('appStatus','${st.id}')">${st.label} <span class="seg-count">${st.count}</span></button>`;
            }).join('')}
          </div>
          <select class="select" onchange="AAAdmin.setAppFilter('appDoctor', this.value)" aria-label="Filter doctor">
            <option value="all">All Doctors</option>
            ${doctors.map(function (d) {
              return `<option value="${d.id}" ${String(state.appDoctor) === String(d.id) ? 'selected' : ''}>${esc(d.name)}</option>`;
            }).join('')}
          </select>
          <input type="search" class="input" placeholder="Search patient, ref, service..." value="${esc(state.appSearch)}" oninput="AAAdmin.setAppFilter('appSearch', this.value)">
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Ref / Source</th>
                  <th>Patient</th>
                  <th>Doctor &amp; Service</th>
                  <th>Schedule</th>
                  <th>Visit Reminder</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (a) {
                  return `
                    <tr>
                      <td>
                        <div class="cell-primary tabular">${esc(a.booking_ref || 'AA-' + a.id)}</div>
                        <span class="badge ${a.source === 'website' ? 'badge-gold' : 'badge-neutral'}">${a.source === 'website' ? 'Website' : 'Clinic'}</span>
                      </td>
                      <td>
                        <div class="cell-primary">${esc(a.patient_name)}</div>
                        <div class="cell-sub tabular">${esc(a.patient_phone || '—')}</div>
                      </td>
                      <td>
                        <div class="cell-primary">${esc(a.service_name || a.reason || 'Consultation')}</div>
                        <div class="cell-sub">${esc(doctorName(a.doctor_id))}</div>
                      </td>
                      <td class="tabular">
                        <div class="cell-primary">${fmtDate(a.date)} · ${fmtTime(a.time)}</div>
                        <div class="cell-sub">Alert: ${a.reminder_time ? fmtTime(a.reminder_time) : 'None'}</div>
                      </td>
                      <td>
                        <button type="button" class="wa-remind-btn ${a.reminder_notified ? 'reminded' : ''}" onclick="AAAdmin.sendWhatsAppReminder(${a.id})" title="Send visit reminder message on WhatsApp">
                          ${WA_ICON_SVG}
                          <span>${a.reminder_notified ? 'Reminded' : 'Remind'}</span>
                        </button>
                      </td>
                      <td>${statusBadge(a.status)}</td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          ${a.status === 'pending' ? `<button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setAppStatus(${a.id},'confirmed')">Confirm</button>` : ''}
                          ${a.status !== 'completed' ? `<button type="button" class="btn btn-success btn-xs" onclick="AAAdmin.setAppStatus(${a.id},'completed')">Done</button>` : ''}
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.billFromAppointment(${a.id})">Bill</button>
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openAppointmentModal(${a.id})">Edit</button>
                          <button type="button" class="btn-icon danger" title="Delete" onclick="AAAdmin.deleteAppointment(${a.id})">${TRASH_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `
            <div class="empty-state">
              <h3>No appointments in this range</h3>
              <p>Try switching to All Bookings or add a new appointment.</p>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function openAppointmentModal(editId) {
    const app = editId ? DB.getAppointments().find(function (a) { return Number(a.id) === Number(editId); }) : null;
    const patients = DB.getPatients();
    const doctors = DB.getDoctors().filter(function (d) { return d.status !== 'inactive'; });
    const services = DB.getServices();

    const body = `
      <form id="appModalForm">
        <input type="hidden" name="id" value="${app ? app.id : ''}">
        <div class="field-grid">
          <div class="field full">
            <label style="display:flex; justify-content:space-between; align-items:center;">
              <span>Patient *</span>
              ${!app ? `<button type="button" class="btn btn-ghost btn-xs" id="toggleNewPatInApp">+ Quick Add New Patient</button>` : ''}
            </label>
            <div id="existingPatWrap">
              <select name="patient_id" class="select">
                <option value="">Select existing patient...</option>
                ${patients.map(function (p) {
                  return `<option value="${p.id}" ${app && Number(app.patient_id) === Number(p.id) ? 'selected' : ''}>${esc(p.name)} (${esc(p.phone || 'No phone')})</option>`;
                }).join('')}
              </select>
            </div>
            <div id="quickNewPatWrap" style="display:none; margin-top:8px; padding:12px; background:var(--bg-subtle); border:1px solid var(--border); border-radius:8px;">
              <div class="field-grid">
                <div class="field"><label>New Patient Name *</label><input name="new_pat_name" class="input" placeholder="Full name"></div>
                <div class="field"><label>Phone *</label><input name="new_pat_phone" type="tel" inputmode="numeric" maxlength="12" pattern="[0-9]{4}-[0-9]{7}" class="input tabular" placeholder="Phone number"></div>
              </div>
            </div>
          </div>
          <div class="field">
            <label>Doctor *</label>
            <select name="doctor_id" class="select" required>
              ${doctors.map(function (d) {
                return `<option value="${d.id}" ${app && Number(app.doctor_id) === Number(d.id) ? 'selected' : ''}>${esc(d.name)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field">
            <label>Treatment / Service</label>
            <select name="service_name" class="select">
              <option value="Dermatology Consultation">General Dermatology Consultation</option>
              ${services.map(function (s) {
                return `<option value="${esc(s.name)}" ${app && app.service_name === s.name ? 'selected' : ''}>${esc(s.name)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field"><label>Appointment Date *</label><input name="date" type="date" class="input tabular" value="${app ? app.date : DB.todayISO()}" required></div>
          <div class="field"><label>Time *</label><input name="time" type="time" class="input tabular" value="${app ? app.time : '12:00'}" required></div>
          <div class="field"><label>Reminder Date</label><input name="reminder_date" type="date" class="input tabular" value="${app ? (app.reminder_date || app.date) : DB.todayISO()}"></div>
          <div class="field"><label>Reminder Time</label><input name="reminder_time" type="time" class="input tabular" value="${app ? (app.reminder_time || '11:30') : '11:30'}"></div>
          <div class="field">
            <label>Status</label>
            <select name="status" class="select">
              ${['pending', 'confirmed', 'completed', 'cancelled'].map(function (st) {
                return `<option value="${st}" ${(app ? app.status : 'confirmed') === st ? 'selected' : ''}>${st}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field full"><label>Reason / Notes</label><textarea name="reason" class="textarea" placeholder="Notes for Dr. Maryum Qazi...">${esc(app ? app.reason : '')}</textarea></div>
        </div>
      </form>
    `;
    const foot = `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitAppointmentForm()">Save Appointment</button>
    `;
    openModal(app ? 'Edit Appointment' : 'New Appointment', body, foot);

    const toggleBtn = document.getElementById('toggleNewPatInApp');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        const w = document.getElementById('quickNewPatWrap');
        const ex = document.getElementById('existingPatWrap');
        const isAdding = w.style.display === 'none';
        w.style.display = isAdding ? 'block' : 'none';
        ex.style.display = isAdding ? 'none' : 'block';
        toggleBtn.textContent = isAdding ? 'Use Existing Patient' : '+ Quick Add New Patient';
      });
    }
  }

  function submitAppointmentForm() {
    const f = document.getElementById('appModalForm');
    if (!f) return;
    const fd = new FormData(f);
    const quickWrap = document.getElementById('quickNewPatWrap');
    const isCreatingPat = Boolean(quickWrap && quickWrap.style.display !== 'none');
    let patientId = fd.get('patient_id');
    const nName = String(fd.get('new_pat_name') || '').trim();
    const nPhone = String(fd.get('new_pat_phone') || '').trim();

    if (isCreatingPat) {
      if (!nName) { toast('Enter new patient name', 'error'); return; }
    } else if (!patientId) {
      toast('Please select or create a patient', 'error');
      return;
    }

    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const dateVal = fd.get('date');
    const timeVal = fd.get('time');
    const docId = Number(fd.get('doctor_id'));
    const serviceName = String(fd.get('service_name') || 'Consultation');
    const hasConflict = DB.hasSlotConflict(dateVal, timeVal, docId, id);
    const displayPat = isCreatingPat ? nName : patientName(patientId);

    confirmAction({
      title: id ? 'Confirm Appointment Update' : 'Confirm New Appointment',
      message: `${id ? 'Update' : 'Book'} appointment for ${displayPat} — ${serviceName} on ${fmtDate(dateVal)} at ${fmtTime(timeVal)}?`,
      detail: hasConflict ? 'Warning: Another appointment already exists in this time slot for the selected doctor.' : '',
      confirmText: id ? 'Save Changes' : 'Confirm Booking',
      danger: hasConflict,
    }, function () {
      const doSave = function () {
        let finalPatId = Number(patientId);
        if (isCreatingPat) {
          const p = DB.savePatient({ name: nName, phone: nPhone });
          finalPatId = p.id;
        }
        const payload = {
          id: id,
          patient_id: finalPatId,
          doctor_id: docId,
          service_name: fd.get('service_name'),
          date: dateVal,
          time: timeVal,
          reminder_date: fd.get('reminder_date'),
          reminder_time: fd.get('reminder_time'),
          status: fd.get('status'),
          reason: fd.get('reason') || fd.get('service_name'),
          source: id ? undefined : 'clinic',
        };
        if (!payload.source) delete payload.source;
        DB.saveAppointment(payload);
        closeModal();
        toast(id ? 'Appointment updated' : 'Appointment booked', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Appointment', doSave);
      else doSave();
    });
  }

  // =========================================================================
  // 3. PATIENTS & CUSTOMERS (UNIFIED CLINIC + ONLINE SHOP DIRECTORY)
  // =========================================================================
  function renderPatients() {
    if (state.selectedPatientId) return renderPatientDetails(state.selectedPatientId);

    const customers = DB.getUnifiedCustomers ? DB.getUnifiedCustomers() : DB.getPatients().map(function (p) {
      return Object.assign({}, p, { patient_id: p.id, is_patient: true, bought_services: true, bought_products: false, sessions_count: 0, orders_count: 0, bills_count: 0, total_spent: 0, purchased_items: [] });
    });
    const q = state.patSearch.trim().toLowerCase();

    const serviceOnlyCount = customers.filter(function (c) { return c.bought_services && !c.bought_products; }).length;
    const productOnlyCount = customers.filter(function (c) { return c.bought_products && !c.bought_services; }).length;
    const bothCount = customers.filter(function (c) { return c.bought_services && c.bought_products; }).length;
    const serviceTotalCount = serviceOnlyCount + bothCount;
    const productTotalCount = productOnlyCount + bothCount;

    const filtered = customers.filter(function (c) {
      if (state.patType === 'services' && !(c.bought_services && !c.bought_products)) return false;
      if (state.patType === 'products' && !(c.bought_products && !c.bought_services)) return false;
      if (state.patType === 'both' && !(c.bought_services && c.bought_products)) return false;
      if (state.patDate !== 'All' && !DB.matchesPeriod(c.created_at, state.patDate)) return false;
      if (q) {
        const hay = `${c.name || ''} ${c.phone || ''} ${c.email || ''} ${c.address || ''} ${(c.purchased_items || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (state.patSort === 'alpha') return (a.name || '').localeCompare(b.name || '');
      if (state.patSort === 'activity-desc') return (b.sessions_count + b.orders_count + b.bills_count) - (a.sessions_count + a.orders_count + a.bills_count);
      if (state.patSort === 'spent-desc') return Number(b.total_spent || 0) - Number(a.total_spent || 0);
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });

    return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total Customers</div><div class="kpi-value">${customers.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Services / Clinic</div><div class="kpi-value">${serviceTotalCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Products / Online</div><div class="kpi-value">${productTotalCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Both (VIP)</div><div class="kpi-value gold">${bothCount}</div></div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="segmented" role="group" aria-label="Filter customer purchase type">
            <button type="button" class="seg-btn ${state.patType === 'all' ? 'active' : ''}" onclick="AAAdmin.setPatFilter('patType','all')">All <span class="seg-count">${customers.length}</span></button>
            <button type="button" class="seg-btn ${state.patType === 'services' ? 'active' : ''}" onclick="AAAdmin.setPatFilter('patType','services')">Services Only <span class="seg-count">${serviceOnlyCount}</span></button>
            <button type="button" class="seg-btn ${state.patType === 'products' ? 'active' : ''}" onclick="AAAdmin.setPatFilter('patType','products')">Products Only <span class="seg-count">${productOnlyCount}</span></button>
            <button type="button" class="seg-btn ${state.patType === 'both' ? 'active' : ''}" onclick="AAAdmin.setPatFilter('patType','both')">Both (VIP) <span class="seg-count">${bothCount}</span></button>
          </div>
          <input type="search" class="input" placeholder="Search name, phone..." value="${esc(state.patSearch)}" oninput="AAAdmin.setPatFilter('patSearch', this.value)">
          <select class="select" onchange="AAAdmin.setPatFilter('patDate', this.value)">
            <option value="All" ${state.patDate === 'All' ? 'selected' : ''}>All Time</option>
            <option value="Today" ${state.patDate === 'Today' ? 'selected' : ''}>Today</option>
            <option value="Week" ${state.patDate === 'Week' ? 'selected' : ''}>Last 7 Days</option>
            <option value="Month" ${state.patDate === 'Month' ? 'selected' : ''}>This Month</option>
          </select>
          <select class="select" onchange="AAAdmin.setPatFilter('patSort', this.value)">
            <option value="latest" ${state.patSort === 'latest' ? 'selected' : ''}>Newest First</option>
            <option value="alpha" ${state.patSort === 'alpha' ? 'selected' : ''}>Name A–Z</option>
            <option value="activity-desc" ${state.patSort === 'activity-desc' ? 'selected' : ''}>Most Visits / Orders</option>
            <option value="spent-desc" ${state.patSort === 'spent-desc' ? 'selected' : ''}>Highest Spent</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary" onclick="AAAdmin.openPatientModal()">+ Add Patient</button>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Patient / Customer</th>
                  <th>Type</th>
                  <th>Contact / Address</th>
                  <th>Purchases &amp; Activity</th>
                  <th>Total Spent</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (c) {
                  let typeBadge = '<span class="badge badge-info">Service</span>';
                  if (c.bought_services && c.bought_products) typeBadge = '<span class="badge badge-gold">Both (VIP)</span>';
                  else if (c.bought_products && !c.bought_services) typeBadge = '<span class="badge badge-success">Product</span>';

                  const uniqueItems = Array.from(new Set((c.purchased_items || []).filter(Boolean)));
                  const itemsPreview = uniqueItems.length ? uniqueItems.slice(0, 2).join(', ') + (uniqueItems.length > 2 ? ` +${uniqueItems.length - 2}` : '') : '';
                  const metaLine = [
                    c.sessions_count ? `${c.sessions_count} sess.` : '',
                    c.apps_count ? `${c.apps_count} appt.` : '',
                    c.orders_count ? `${c.orders_count} online` : '',
                    c.bills_count ? `${c.bills_count} bill${c.bills_count > 1 ? 's' : ''}` : '',
                  ].filter(Boolean).join(' · ') || 'Registered record';

                  const safeName = esc(c.name || '').replace(/'/g, '');
                  const safePhone = esc(c.phone || '').replace(/'/g, '');
                  const safeEmail = esc(c.email || '').replace(/'/g, '');
                  const safeAddr = esc(c.address || '').replace(/'/g, '');

                  return `
                    <tr>
                      <td>
                        <div class="cell-primary">${esc(c.name)}</div>
                        <div class="cell-sub">${c.age ? c.age + ' yrs' : (c.is_patient ? 'Clinic Patient' : 'Online Customer')}${c.blood_group ? ' · ' + esc(c.blood_group) : ''}</div>
                      </td>
                      <td>${typeBadge}</td>
                      <td>
                        <div class="cell-primary tabular">${esc(c.phone || '—')}</div>
                        <div class="cell-sub">${esc(c.email || c.address || '—')}</div>
                      </td>
                      <td>
                        <div class="cell-primary" style="font-weight:600; font-size:12.5px;">${esc(metaLine)}</div>
                        <div class="cell-sub">${esc(itemsPreview || (c.laser ? 'Laser: ' + c.laser : '—'))}</div>
                      </td>
                      <td class="cell-primary tabular">${maskAmt(c.total_spent)}</td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          ${c.phone ? `<button type="button" class="wa-remind-btn" title="Message on WhatsApp" onclick="AAAdmin.sendCustomerWhatsApp('${safePhone}','${safeName}')">${WA_ICON_SVG}</button>` : ''}
                          ${c.is_patient && c.patient_id ? `
                            <button type="button" class="btn btn-primary btn-xs" onclick="AAAdmin.viewPatient(${c.patient_id})">Profile</button>
                            <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openPatientModal(${c.patient_id})">Edit</button>
                            <button type="button" class="btn-icon danger" title="Delete" onclick="AAAdmin.deletePatient(${c.patient_id})">${TRASH_ICON_SVG}</button>
                          ` : `
                            <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.promoteCustomerToPatient('${safeName}','${safePhone}','${safeEmail}','${safeAddr}')">Add Record</button>
                          `}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No matching customers found</h3><p>Adjust your Service / Product filter or add a new patient record.</p></div>`}
        </div>
      </div>
    `;
  }

  function renderPatientDetails(patientId) {
    const p = DB.getPatientById(patientId);
    if (!p) {
      state.selectedPatientId = null;
      return renderPatients();
    }
    const sessions = DB.getSessions().filter(function (s) { return Number(s.patient_id) === Number(p.id); });
    const invoices = DB.getInvoices().filter(function (i) { return Number(i.patient_id) === Number(p.id); });
    const appointments = DB.getAppointments().filter(function (a) { return Number(a.patient_id) === Number(p.id); });
    const totalSpent = invoices.reduce(function (s, i) { return s + Number(i.total || 0); }, 0);
    const energySummary = DB.getPatientEnergySummary ? DB.getPatientEnergySummary(p.id) : [];
    const tab = state.patientProfileTab;

    return `
      <div class="toolbar">
        <button type="button" class="btn btn-secondary" onclick="AAAdmin.viewPatient(null)">&larr; Back to Patients</button>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary" onclick="AAAdmin.openPatientModal(${p.id})">Edit Profile</button>
          <button type="button" class="btn btn-secondary" onclick="AAAdmin.openSessionModal(null, ${p.id})">+ Add Session</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openInvoiceModal(${p.id})">+ Create Bill</button>
        </div>
      </div>

      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-body">
          <div style="display:flex; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:16px;">
            <div>
              <h2 style="margin:0 0 4px; font-size:20px; color:var(--ink-primary);">${esc(p.name)}</h2>
              <div class="cell-sub tabular">${p.age ? p.age + ' yrs · ' : ''}${esc(p.phone || 'No phone')} · ${esc(p.address || 'No address')}</div>
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              ${p.blood_group ? `<span class="badge badge-info">Blood: ${esc(p.blood_group)}</span>` : ''}
              ${p.weight ? `<span class="badge badge-neutral">Weight: ${esc(p.weight)} kg</span>` : ''}
              <span class="badge badge-gold tabular">Total Spent: ${maskAmt(totalSpent)}</span>
            </div>
          </div>

          <div class="kpi-grid kpi-grid-3" style="margin-bottom:${energySummary.length ? '16px' : '0'};">
            <div style="padding:12px 14px; background:var(--bg-subtle); border:1px solid var(--border); border-radius:8px;">
              <div class="kpi-label">Allergies</div>
              <div>${esc(p.allergies || 'None noted')}</div>
            </div>
            <div style="padding:12px 14px; background:var(--bg-subtle); border:1px solid var(--border); border-radius:8px;">
              <div class="kpi-label">Health Conditions</div>
              <div>${esc(p.chronic_diseases || 'None noted')}</div>
            </div>
            <div style="padding:12px 14px; background:var(--bg-subtle); border:1px solid var(--border); border-radius:8px;">
              <div class="kpi-label">History &amp; Laser Notes</div>
              <div>${esc(p.medical_history || p.laser || 'None noted')}</div>
            </div>
          </div>

          ${energySummary.length ? `
            <div style="padding-top:14px; border-top:1px solid var(--border);">
              <div class="kpi-label" style="margin-bottom:10px;">Last Energy Levels by Treatment</div>
              <div class="energy-history-grid">
                ${energySummary.map(function (item) {
                  const safeSvc = esc(item.service_name || '').replace(/'/g, '');
                  const hasE = item.last_energy > 0;
                  return `
                    <div class="energy-history-card">
                      <strong>${esc(item.service_name)}</strong>
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        ${hasE
                          ? `<span class="energy-pill">Last: Level ${item.last_energy}</span>${item.prev_energy ? `<span class="cell-sub tabular">Prev: ${item.prev_energy}</span>` : ''}`
                          : `<span class="badge badge-neutral">No energy logged</span>`}
                      </div>
                      <div class="cell-sub tabular">${item.count} visit${item.count === 1 ? '' : 's'} · Last on ${fmtDate(item.last_date)}</div>
                      <button type="button" class="btn btn-secondary btn-xs" style="align-self:flex-start; margin-top:2px;" onclick="AAAdmin.openSessionModal(null, ${p.id}, '${safeSvc}', ${hasE ? item.suggested_next : "''"})">${hasE ? `+ Next Visit (${item.suggested_next})` : '+ Add Visit'}</button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="toolbar">
        <div class="segmented">
          <button type="button" class="seg-btn ${tab === 'sessions' ? 'active' : ''}" onclick="AAAdmin.setPatientTab('sessions')">Sessions (${sessions.length})</button>
          <button type="button" class="seg-btn ${tab === 'invoices' ? 'active' : ''}" onclick="AAAdmin.setPatientTab('invoices')">Bills (${invoices.length})</button>
          <button type="button" class="seg-btn ${tab === 'appointments' ? 'active' : ''}" onclick="AAAdmin.setPatientTab('appointments')">Appointments (${appointments.length})</button>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${tab === 'sessions' ? (sessions.length ? `
            <table class="data-table">
              <thead><tr><th>Date</th><th>Doctor</th><th>Treatment / Energy</th><th>Notes &amp; Aftercare</th><th style="text-align:right;">Actions</th></tr></thead>
              <tbody>
                ${sessions.map(function (s) {
                  return `<tr>
                    <td class="tabular">${fmtDate(s.date)}</td>
                    <td>${esc(doctorName(s.doctor_id))}</td>
                    <td>
                      <strong>${esc(s.service_name || s.laser || 'Treatment')}</strong>
                      <div class="cell-sub" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:3px;">
                        ${s.laser && s.laser !== s.service_name ? `<span>${esc(s.laser)}</span>` : ''}
                        ${s.session ? `<span>${esc(s.session)}</span>` : ''}
                        ${Number(s.energy || 0) > 0 ? `<span class="energy-pill">Level ${s.energy}</span>` : ''}
                      </div>
                    </td>
                    <td><div>${esc(s.description || '—')}</div><div class="cell-sub">${esc(s.advices || '')}</div></td>
                    <td style="text-align:right;"><div class="actions-cell"><button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openSessionModal(${s.id})">Edit</button><button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.viewSessionSheet(${s.id})">Print Slip</button></div></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No sessions saved yet</h3></div>`) : ''}

          ${tab === 'invoices' ? (invoices.length ? `
            <table class="data-table">
              <thead><tr><th>Invoice #</th><th>Date &amp; Time</th><th>Items</th><th>Method</th><th>Total</th><th style="text-align:right;">Receipt</th></tr></thead>
              <tbody>
                ${invoices.map(function (inv) {
                  return `<tr>
                    <td class="cell-primary tabular">${esc(inv.invoice_number)}</td>
                    <td class="tabular">${fmtDateTime(inv.date, inv.time, inv.created_at)}</td>
                    <td>${(inv.items || []).map(function (x) { return esc(x.name); }).join(', ')}</td>
                    <td>${esc(inv.payment_method)}</td>
                    <td class="cell-primary tabular">${maskAmt(inv.total)}</td>
                    <td style="text-align:right;"><button type="button" class="btn-icon" title="80mm Receipt" aria-label="View 80mm Receipt" onclick="AAAdmin.openThermalReceipt(${inv.id})"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg></button></td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No invoices for this patient</h3></div>`) : ''}

          ${tab === 'appointments' ? (appointments.length ? `
            <table class="data-table">
              <thead><tr><th>Ref</th><th>Date &amp; Time</th><th>Service</th><th>Status</th></tr></thead>
              <tbody>
                ${appointments.map(function (a) {
                  return `<tr>
                    <td class="tabular">${esc(a.booking_ref || 'AA-' + a.id)}</td>
                    <td class="tabular">${fmtDate(a.date)} · ${fmtTime(a.time)}</td>
                    <td>${esc(a.service_name || a.reason)}</td>
                    <td>${statusBadge(a.status)}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No appointments recorded</h3></div>`) : ''}
        </div>
      </div>
    `;
  }

  function openPatientModal(editId) {
    const p = editId ? DB.getPatientById(editId) : null;
    const body = `
      <form id="patientModalForm">
        <input type="hidden" name="id" value="${p ? p.id : ''}">
        <div class="field-grid">
          <div class="field"><label>Full Name *</label><input name="name" class="input" placeholder="e.g. Ayesha Khan" value="${esc(p ? p.name : '')}" required></div>
          <div class="field"><label>Phone Number *</label><input name="phone" type="tel" inputmode="numeric" maxlength="12" pattern="[0-9]{4}-[0-9]{7}" class="input tabular" placeholder="Phone number" value="${esc(p ? (DB.formatPhone ? DB.formatPhone(p.phone) : p.phone) : '')}" required></div>
          <div class="field"><label>Age</label><input name="age" type="number" class="input tabular" placeholder="0" value="${p && Number(p.age || 0) > 0 ? esc(p.age) : ''}"></div>
          <div class="field"><label>Blood Group</label><input name="blood_group" class="input" placeholder="e.g. B+" value="${esc(p ? p.blood_group : '')}"></div>
          <div class="field"><label>Weight (kg)</label><input name="weight" type="number" step="0.1" class="input tabular" placeholder="0" value="${p && Number(p.weight || 0) > 0 ? esc(p.weight) : ''}"></div>
          <div class="field"><label>Email (Optional)</label><input name="email" type="email" class="input" placeholder="patient@email.com" value="${esc(p ? p.email : '')}"></div>
          <div class="field full"><label>Address</label><input name="address" class="input" placeholder="House #, Street, Sector / Phase..." value="${esc(p ? p.address : '')}"></div>
          <div class="field"><label>Allergies</label><input name="allergies" class="input" placeholder="e.g. None or Penicillin" value="${esc(p ? p.allergies : '')}"></div>
          <div class="field"><label>Chronic Diseases</label><input name="chronic_diseases" class="input" placeholder="e.g. None, Diabetes, PCOS" value="${esc(p ? p.chronic_diseases : '')}"></div>
          <div class="field"><label>Laser Protocol</label><input name="laser" class="input" placeholder="e.g. Diode / Q-Switch" value="${esc(p ? p.laser : '')}"></div>
          <div class="field"><label>Session Progress</label><input name="session" class="input" placeholder="e.g. Session 2 of 6" value="${esc(p ? p.session : '')}"></div>
          <div class="field full"><label>Medical History / Skin Notes</label><textarea name="medical_history" class="textarea">${esc(p ? p.medical_history : '')}</textarea></div>
        </div>
      </form>
    `;
    openModal(p ? 'Edit Patient Record' : 'Add New Patient', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitPatientForm()">Save Patient</button>
    `);
  }

  function submitPatientForm() {
    const f = document.getElementById('patientModalForm');
    if (!f) return;
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) { toast('Patient name is required', 'error'); return; }
    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const payload = {
      id: id,
      name: name,
      phone: fd.get('phone'),
      email: fd.get('email') || '',
      age: fd.get('age'),
      blood_group: fd.get('blood_group'),
      weight: fd.get('weight'),
      address: fd.get('address'),
      allergies: fd.get('allergies'),
      chronic_diseases: fd.get('chronic_diseases'),
      laser: fd.get('laser'),
      session: fd.get('session'),
      medical_history: fd.get('medical_history'),
    };
    confirmAction({
      title: id ? 'Confirm Patient Update' : 'Confirm New Patient',
      message: `${id ? 'Save updates to' : 'Register new'} patient record for "${name}"?`,
      confirmText: id ? 'Save Changes' : 'Add Patient',
    }, function () {
      const doSave = function () {
        DB.savePatient(payload);
        closeModal();
        toast(id ? 'Patient updated' : 'Patient added', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Patient', doSave);
      else doSave();
    });
  }

  // =========================================================================
  // 4. CLINICAL & LASER SESSIONS VIEW
  // =========================================================================
  function renderSessions() {
    const allSess = DB.getSessions();
    const doctors = DB.getDoctors();
    const q = state.sessSearch.trim().toLowerCase();

    const filtered = allSess.filter(function (s) {
      if (!matchesSmartPeriod(s.date, 'sess')) return false;
      if (state.sessDoctor !== 'all' && String(s.doctor_id) !== String(state.sessDoctor)) return false;
      if (q) {
        const hay = `${patientName(s.patient_id)} ${s.laser || ''} ${s.description || ''} ${s.session || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (state.sessSort === 'oldest') return (a.date || '').localeCompare(b.date || '');
      if (state.sessSort === 'patient') return patientName(a.patient_id).localeCompare(patientName(b.patient_id));
      return `${b.date} ${b.id}`.localeCompare(`${a.date} ${a.id}`);
    });

    return `
      <div class="kpi-grid kpi-grid-3">
        <div class="kpi-card"><div class="kpi-label">Logged Sessions (${esc(getSmartPeriodLabel('sess'))})</div><div class="kpi-value">${filtered.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total All-Time Sessions</div><div class="kpi-value">${allSess.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Active Doctors</div><div class="kpi-value">${doctors.filter(function (d) { return d.status === 'active'; }).length}</div></div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;">
        <div class="toolbar-group">
          ${renderPeriodBar('sess')}
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary" onclick="AAAdmin.switchView('doctors')">Doctors (${doctors.length})</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openSessionModal()">+ Log Session</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <select class="select" onchange="AAAdmin.setSessFilter('sessDoctor', this.value)">
            <option value="all">All Doctors</option>
            ${doctors.map(function (d) { return `<option value="${d.id}" ${String(state.sessDoctor) === String(d.id) ? 'selected' : ''}>${esc(d.name)}</option>`; }).join('')}
          </select>
          <input type="search" class="input" placeholder="Search patient, laser, notes..." value="${esc(state.sessSearch)}" oninput="AAAdmin.setSessFilter('sessSearch', this.value)">
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Laser / Device &amp; Energy</th>
                  <th>Clinical Notes</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (s) {
                  return `
                    <tr>
                      <td class="tabular">${fmtDate(s.date)}</td>
                      <td class="cell-primary">${esc(patientName(s.patient_id))}</td>
                      <td>${esc(doctorName(s.doctor_id))}</td>
                      <td>
                        <div class="cell-primary">${esc(s.service_name || s.laser || 'Treatment')}</div>
                        <div class="cell-sub tabular" style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:3px;">
                          ${s.laser && s.laser !== s.service_name ? `<span>${esc(s.laser)}</span>` : ''}
                          ${s.session ? `<span>${esc(s.session)}</span>` : ''}
                          ${Number(s.energy || 0) > 0 ? `<span class="energy-pill">Level ${s.energy}</span>` : ''}
                        </div>
                      </td>
                      <td>
                        <div>${esc((s.description || '—').slice(0, 72))}</div>
                        ${s.advices ? `<div class="cell-sub">Aftercare: ${esc(s.advices.slice(0, 60))}</div>` : ''}
                      </td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.viewSessionSheet(${s.id})">Slip</button>
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openSessionModal(${s.id})">Edit</button>
                          <button type="button" class="btn-icon danger" title="Delete" onclick="AAAdmin.deleteSession(${s.id})">${TRASH_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No sessions yet</h3><p>Save laser energy levels, skin progress, and aftercare notes for every visit.</p></div>`}
        </div>
      </div>
    `;
  }

  function renderEnergyHintHtml(patientId, serviceName) {
    if (!patientId) {
      return `<div class="energy-prev-banner is-empty"><span>Select a patient to see their last energy level.</span></div>`;
    }
    const info = DB.getLastEnergyForPatient ? DB.getLastEnergyForPatient(patientId, serviceName) : null;
    if (!info || !info.found) {
      return `<div class="energy-prev-banner is-empty"><span>First time recording energy${serviceName ? ` for <strong>${esc(serviceName)}</strong>` : ''}.</span></div>`;
    }
    const prev = info.lastEnergy;
    return `
      <div class="energy-prev-banner">
        <span>Last used for <strong>${esc(info.lastService)}</strong>: <strong>Level ${prev}</strong> (${fmtDate(info.lastDate)}) &middot; Next suggested: <strong>${prev + 5}</strong></span>
        <div class="energy-quick-btns">
          <button type="button" class="energy-quick-btn" onclick="AAAdmin.applySuggestedEnergy(${prev})">Same (${prev})</button>
          <button type="button" class="energy-quick-btn" onclick="AAAdmin.applySuggestedEnergy(${prev + 2})">+2 (${prev + 2})</button>
          <button type="button" class="energy-quick-btn" onclick="AAAdmin.applySuggestedEnergy(${prev + 5})">+5 (${prev + 5})</button>
        </div>
      </div>
    `;
  }

  function refreshSessionEnergyHint() {
    const f = document.getElementById('sessionModalForm');
    const hintBox = document.getElementById('sessionEnergyHint');
    if (!f || !hintBox) return;
    const pid = (f.querySelector('[name="patient_id"]') || {}).value || '';
    const svc = (f.querySelector('[name="service_name"]') || {}).value || (f.querySelector('[name="laser"]') || {}).value || '';
    hintBox.innerHTML = renderEnergyHintHtml(pid, svc);
  }

  function applySuggestedEnergy(val) {
    const f = document.getElementById('sessionModalForm');
    if (!f) return;
    const inp = f.querySelector('[name="energy"]');
    if (inp) {
      inp.value = String(val);
      inp.focus();
    }
  }

  function openSessionModal(editId, preselectPatientId, preselectServiceName, preselectEnergy) {
    const s = editId ? DB.getSessions().find(function (x) { return Number(x.id) === Number(editId); }) : null;
    const patients = DB.getPatients();
    const doctors = DB.getDoctors();
    const services = DB.getServices();
    const selPat = s ? s.patient_id : (preselectPatientId || '');
    const selSvc = s ? (s.service_name || '') : (preselectServiceName || '');
    const initEnergy = s ? (Number(s.energy || 0) > 0 ? s.energy : '') : (preselectEnergy !== undefined && preselectEnergy !== '' ? preselectEnergy : '');

    const body = `
      <form id="sessionModalForm">
        <input type="hidden" name="id" value="${s ? s.id : ''}">
        <div class="field-grid">
          <div class="field">
            <label>Patient *</label>
            <select name="patient_id" class="select" required onchange="AAAdmin.refreshSessionEnergyHint()">
              <option value="">Select patient...</option>
              ${patients.map(function (p) {
                return `<option value="${p.id}" ${Number(selPat) === Number(p.id) ? 'selected' : ''}>${esc(p.name)} (${esc(p.phone || '')})</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field">
            <label>Doctor *</label>
            <select name="doctor_id" class="select" required>
              ${doctors.map(function (d) {
                return `<option value="${d.id}" ${s && Number(s.doctor_id) === Number(d.id) ? 'selected' : ''}>${esc(d.name)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field">
            <label>Treatment / Service *</label>
            <select name="service_name" class="select" onchange="AAAdmin.refreshSessionEnergyHint()">
              <option value="">Select treatment...</option>
              ${services.map(function (sv) {
                return `<option value="${esc(sv.name)}" ${selSvc && selSvc.toLowerCase() === sv.name.toLowerCase() ? 'selected' : ''}>${esc(sv.name)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field"><label>Session Date</label><input name="date" type="date" class="input tabular" value="${s ? s.date : DB.todayISO()}"></div>
          <div class="field"><label>Machine / Laser Used</label><input name="laser" class="input" placeholder="e.g. Q-Switch, Diode" value="${esc(s ? s.laser : '')}" oninput="AAAdmin.refreshSessionEnergyHint()"></div>
          <div class="field"><label>Session Number</label><input name="session" class="input" placeholder="e.g. Session 3 of 6" value="${esc(s ? s.session : '')}"></div>
          <div class="field full">
            <label>Energy Level</label>
            <input name="energy" type="number" step="0.5" min="0" class="input tabular" placeholder="e.g. 25" value="${esc(initEnergy)}">
            <div id="sessionEnergyHint">${renderEnergyHintHtml(selPat, selSvc)}</div>
          </div>
          <div class="field full"><label>Skin Concern</label><input name="diseases" class="input" placeholder="e.g. Acne scars, dark spots" value="${esc(s ? s.diseases : '')}"></div>
          <div class="field full"><label>Treatment Notes</label><textarea name="description" class="textarea" placeholder="Areas treated, how skin looked, notes...">${esc(s ? s.description : '')}</textarea></div>
          <div class="field full"><label>Products Suggested</label><input name="products" class="input" placeholder="e.g. Soleil De'fence SPF 50+, Ceramide Cream" value="${esc(s ? s.products : '')}"></div>
          <div class="field full"><label>Aftercare Tips</label><textarea name="advices" class="textarea" placeholder="Sun care, what to avoid, next visit date...">${esc(s ? s.advices : '')}</textarea></div>
        </div>
      </form>
    `;
    openModal(s ? 'Edit Session' : 'Add Session', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitSessionForm()">Save Session</button>
    `);
  }

  function submitSessionForm() {
    const f = document.getElementById('sessionModalForm');
    if (!f) return;
    const fd = new FormData(f);
    if (!fd.get('patient_id')) { toast('Please pick a patient', 'error'); return; }
    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const payload = {
      id: id,
      patient_id: Number(fd.get('patient_id')),
      doctor_id: Number(fd.get('doctor_id')),
      date: fd.get('date') || DB.todayISO(),
      service_name: fd.get('service_name') || '',
      laser: fd.get('laser'),
      session: fd.get('session'),
      energy: fd.get('energy'),
      diseases: fd.get('diseases'),
      description: fd.get('description'),
      products: fd.get('products'),
      advices: fd.get('advices'),
    };
    const svcLabel = payload.service_name || payload.laser || '';
    confirmAction({
      title: id ? 'Save Changes?' : 'Save Session?',
      message: `${id ? 'Update' : 'Save'} session for ${patientName(payload.patient_id)} on ${fmtDate(payload.date)}?`,
      detail: svcLabel ? `${svcLabel}${payload.energy ? ' · Energy Level ' + payload.energy : ''}` : '',
      confirmText: id ? 'Save Changes' : 'Save Session',
    }, function () {
      const doSave = function () {
        DB.saveSession(payload);
        closeModal();
        toast(id ? 'Session updated' : 'Session saved', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Session', doSave);
      else doSave();
    });
  }

  function viewSessionSheet(id) {
    const s = DB.getSessions().find(function (x) { return Number(x.id) === Number(id); });
    if (!s) return;
    const timeStr = s.created_at ? new Date(s.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';
    const html = `
      <div class="thermal-receipt">
        <div class="tr-header">
          <img class="tr-logo" src="../assets/images/logo.jpeg" alt="Aesthetic Aura">
          <h3 class="tr-brand-name">Aesthetic Aura</h3>
          <div class="tr-brand-sub">by Dr. Maryum Qazi</div>
          <div class="tr-brand-tag">Advance Skin &amp; Laser Clinic</div>
        </div>

        <div class="tr-meta">
          <div class="tr-row"><span class="tr-row-label">Session Date</span><span class="tr-row-val tabular">${fmtDate(s.date)}${timeStr ? ' · ' + esc(timeStr) : ''}</span></div>
          <div class="tr-row"><span class="tr-row-label">Patient</span><span class="tr-row-val" style="text-transform:uppercase;">${esc(patientName(s.patient_id))}</span></div>
          <div class="tr-row"><span class="tr-row-label">Doctor</span><span class="tr-row-val">${esc(doctorName(s.doctor_id))}</span></div>
        </div>

        <div class="tr-section-label">--- Session Info ---</div>
        <div class="tr-session-grid">
          <div>
            <div class="tr-session-label">Treatment / Laser</div>
            <div class="tr-session-val">${esc(s.service_name || s.laser || '-')}</div>
          </div>
          <div>
            <div class="tr-session-label">Energy</div>
            <div class="tr-session-val tabular">${Number(s.energy || 0) > 0 ? 'Level ' + s.energy : '-'}</div>
          </div>
          <div>
            <div class="tr-session-label">Session No.</div>
            <div class="tr-session-val">${esc(s.session || '-')}</div>
          </div>
          <div>
            <div class="tr-session-label">Machine</div>
            <div class="tr-session-val">${esc(s.laser || '-')}</div>
          </div>
        </div>

        <div class="tr-section-label">--- Description ---</div>
        <div class="tr-desc-box">${esc(s.description || 'No notes added')}${s.advices ? `\n\nAftercare:\n${esc(s.advices)}` : ''}${s.products ? `\n\nProducts:\n${esc(s.products)}` : ''}</div>

        <div class="tr-footer">
          <div class="tr-footer-contact">
            Contact: 0300-0140566<br>
            City Center Plaza, New City Phase 2, Wah
          </div>
          <strong>Care for Your Skin!</strong><br>
          <div class="tr-footer-soft">Software by PrimeSoft - 0309-5369472</div>
        </div>
      </div>
    `;
    openModal(`Session Slip · ${patientName(s.patient_id)}`, html, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Close</button>
      <button type="button" class="btn btn-primary" onclick="window.print()">Print Slip</button>
    `);
  }

  // =========================================================================
  // 5. BILLING & POS INVOICES VIEW
  // =========================================================================
  // =========================================================================
  // 5. UNIFIED SALES & BILLING HUB (Treatments + Clinic POS + Online Orders)
  // =========================================================================
  function renderSales() {
    const allInv = DB.getInvoices();
    const allOrders = DB.getOrders ? DB.getOrders() : [];
    const q = (state.salesSearch || '').trim().toLowerCase();

    const periodInv = allInv.filter(function (i) {
      return matchesSmartPeriod(i.date, 'sales');
    });
    const periodOrders = allOrders.filter(function (o) {
      return matchesSmartPeriod(o.date, 'sales');
    });

    // Helper: split invoice revenue into Treatment Charges vs POS Product Sales
    let treatmentRev = 0;
    let posProductRev = 0;
    const clinicBillCount = periodInv.length;
    periodInv.forEach(function (inv) {
      const items = Array.isArray(inv.items) ? inv.items : [];
      if (!items.length) {
        treatmentRev += Number(inv.total || 0);
        return;
      }
      const rawSum = items.reduce(function (s, it) {
        return s + Math.max(0, (Number(it.price || 0) * Number(it.quantity || 1)) - Number(it.discount || 0));
      }, 0);
      const scale = rawSum > 0 ? (Number(inv.total || 0) / rawSum) : 1;
      items.forEach(function (it) {
        const line = Math.max(0, (Number(it.price || 0) * Number(it.quantity || 1)) - Number(it.discount || 0)) * scale;
        if (it.type === 'product') posProductRev += line;
        else treatmentRev += line;
      });
    });

    const onlineProductRev = periodOrders
      .filter(function (o) { return o.status !== 'cancelled'; })
      .reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    const totalProductRev = posProductRev + onlineProductRev;
    const totalCombinedRev = treatmentRev + totalProductRev;
    const pendingOnlineCount = allOrders.filter(function (o) {
      return o.status === 'pending' || o.status === 'confirmed' || o.status === 'packed';
    }).length;

    // Normalize into unified rows
    const rows = [];
    periodInv.forEach(function (inv) {
      const items = Array.isArray(inv.items) ? inv.items : [];
      const hasTreatment = items.some(function (it) { return it.type !== 'product'; }) || !items.length;
      const hasProduct = items.some(function (it) { return it.type === 'product'; });
      const categoryLabel = hasTreatment && hasProduct ? 'Treatment + Product' : (hasProduct ? 'Product Sale (POS)' : 'Treatment Charge');
      const invTime = DB.extractTime24 ? DB.extractTime24(inv.time, inv.created_at) : (inv.time || '');
      rows.push({
        kind: 'invoice',
        id: inv.id,
        ref: inv.invoice_number,
        date: inv.date || '',
        time: inv.time || '',
        created_at: inv.created_at || '',
        sortKey: `${inv.date || ''} ${invTime || '00:00'} 1 ${String(inv.id).padStart(6, '0')}`,
        customer: inv.patient_name || 'Walk-in Patient',
        sub: inv.address || '',
        categoryLabel: categoryLabel,
        hasTreatment: hasTreatment,
        hasProduct: hasProduct,
        itemsSummary: items.map(function (it) { return `${it.name} ×${it.quantity || 1}`; }).join(', ') || 'Clinic charge',
        itemCount: items.reduce(function (s, i) { return s + Number(i.quantity || 1); }, 0) || 1,
        payment: inv.payment_method || 'Cash',
        paymentSub: inv.payment_method === 'Mixed' ? `Cash ${fmtRs(inv.cash_amount)} / Online ${fmtRs(inv.online_amount)}` : '',
        status: inv.status,
        total: Number(inv.total || 0),
        raw: inv,
      });
    });

    periodOrders.forEach(function (o) {
      const items = Array.isArray(o.items) ? o.items : [];
      const ordTime = DB.extractTime24 ? DB.extractTime24(o.time, o.created_at) : (o.time || '');
      rows.push({
        kind: 'order',
        id: o.id,
        ref: o.order_number,
        date: o.date || '',
        time: o.time || '',
        created_at: o.created_at || '',
        sortKey: `${o.date || ''} ${ordTime || '00:00'} 2 ${String(o.id).padStart(6, '0')}`,
        customer: o.customer_name || 'Online Customer',
        sub: `${o.customer_phone || ''} · ${o.city || ''}`,
        categoryLabel: 'Online Shop Order',
        hasTreatment: false,
        hasProduct: true,
        itemsSummary: items.map(function (it) { return `${it.name} ×${it.quantity || 1}`; }).join(', ') || 'Skincare order',
        itemCount: items.reduce(function (s, i) { return s + Number(i.quantity || 1); }, 0) || 1,
        payment: o.payment_method || 'COD',
        paymentSub: '',
        status: o.status || 'pending',
        total: Number(o.total || 0),
        raw: o,
      });
    });

    const isPendingOrder = function (r) {
      return r.kind === 'order' && r.status !== 'delivered' && r.status !== 'cancelled';
    };
    const isCompletedOrder = function (r) {
      return r.kind === 'order' && r.status === 'delivered';
    };

    const tabFiltered = rows.filter(function (r) {
      if (state.salesTab === 'invoices') return r.kind === 'invoice';
      if (state.salesTab === 'pending-orders') return isPendingOrder(r);
      if (state.salesTab === 'completed-orders') return isCompletedOrder(r);
      if (state.salesTab === 'orders') return r.kind === 'order';
      if (state.salesTab === 'products') return r.hasProduct;
      if (state.salesTab === 'treatments') return r.hasTreatment;
      return true;
    });

    const filtered = tabFiltered.filter(function (r) {
      if (state.salesPayFilter !== 'all' && r.payment !== state.salesPayFilter) return false;
      if (q) {
        const hay = `${r.ref} ${r.customer} ${r.sub} ${r.itemsSummary} ${r.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(function (a, b) {
      return b.sortKey.localeCompare(a.sortKey);
    });

    const typeTabs = [
      { id: 'all', label: 'All Sales', count: rows.length },
      { id: 'invoices', label: 'Clinic Bills', count: rows.filter(function (r) { return r.kind === 'invoice'; }).length },
      { id: 'pending-orders', label: 'Pending Orders', count: rows.filter(isPendingOrder).length },
      { id: 'completed-orders', label: 'Completed Orders', count: rows.filter(isCompletedOrder).length },
    ];

    return `
      <div class="kpi-grid">
        <div class="kpi-card is-clickable" onclick="AAAdmin.setSalesFilter('salesTab','all')"><div class="kpi-label">Total Collected (${esc(getSmartPeriodLabel('sales'))})</div><div class="kpi-value gold">${maskAmt(totalCombinedRev)}</div></div>
        <div class="kpi-card is-clickable" onclick="AAAdmin.setSalesFilter('salesTab','invoices')"><div class="kpi-label">Clinic Bills (Treatments + POS)</div><div class="kpi-value">${maskAmt(treatmentRev + posProductRev)}</div></div>
        <div class="kpi-card is-clickable" onclick="AAAdmin.setSalesFilter('salesTab','completed-orders')"><div class="kpi-label">Online Shop Sales</div><div class="kpi-value success">${maskAmt(onlineProductRev)}</div></div>
        <div class="kpi-card is-clickable" onclick="AAAdmin.setSalesFilter('salesTab','pending-orders')"><div class="kpi-label">Pending Online Orders</div><div class="kpi-value warning">${pendingOnlineCount}</div></div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;">
        <div class="toolbar-group">
          ${renderPeriodBar('sales')}
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.toggleFigures()">${state.showFigures ? 'Hide' : 'Show'}</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openInvoiceModal()">+ New Invoice</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="segmented">
            ${typeTabs.map(function (t) {
              return `<button type="button" class="seg-btn ${state.salesTab === t.id ? 'active' : ''}" onclick="AAAdmin.setSalesFilter('salesTab','${t.id}')">${t.label} <span class="seg-count">${t.count}</span></button>`;
            }).join('')}
          </div>
          <select class="select" onchange="AAAdmin.setSalesFilter('salesPayFilter', this.value)">
            <option value="all" ${state.salesPayFilter === 'all' ? 'selected' : ''}>All Payments</option>
            <option value="Cash" ${state.salesPayFilter === 'Cash' ? 'selected' : ''}>Cash</option>
            <option value="Online" ${state.salesPayFilter === 'Online' ? 'selected' : ''}>Online</option>
            <option value="COD" ${state.salesPayFilter === 'COD' ? 'selected' : ''}>COD</option>
            <option value="Mixed" ${state.salesPayFilter === 'Mixed' ? 'selected' : ''}>Mixed</option>
          </select>
          <input type="search" class="input" placeholder="Search ref #, patient, customer, item..." value="${esc(state.salesSearch)}" oninput="AAAdmin.setSalesFilter('salesSearch', this.value)">
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Ref # &amp; Date/Time</th>
                  <th>Type</th>
                  <th>Customer / Patient</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (r) {
                  if (r.kind === 'order') {
                    const o = r.raw;
                    return `
                      <tr>
                        <td class="tabular">
                          <div class="cell-primary">${esc(r.ref)}</div>
                          <div class="cell-sub">${fmtDateTime(r.date, r.time, r.created_at)}</div>
                        </td>
                        <td><span class="badge badge-gold">Online Shop</span></td>
                        <td>
                          <div class="cell-primary">${esc(r.customer)}</div>
                          <div class="cell-sub tabular">${esc(r.sub)}</div>
                        </td>
                        <td>
                          <div>${r.itemCount} item${r.itemCount === 1 ? '' : 's'}</div>
                          <div class="cell-sub" style="white-space:normal; line-height:1.45;">${esc(r.itemsSummary)}</div>
                        </td>
                        <td>
                          <div><strong>${esc(r.payment)}</strong></div>
                        </td>
                        <td class="cell-primary tabular">${maskAmt(r.total)}</td>
                        <td>
                          <select class="select" style="min-height:30px; font-size:12px;" onchange="AAAdmin.setOrderStatus(${o.id}, this.value)">
                            ${['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map(function (st) {
                              return `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st.charAt(0).toUpperCase() + st.slice(1)}</option>`;
                            }).join('')}
                          </select>
                        </td>
                        <td style="text-align:right;">
                          <div class="actions-cell">
                            <button type="button" class="wa-remind-btn" title="Send WhatsApp update" onclick="AAAdmin.sendOrderWhatsApp(${o.id})">${WA_ICON_SVG}</button>
                            <button type="button" class="btn-icon" title="View Receipt" aria-label="View Receipt" onclick="AAAdmin.viewOrderSlip(${o.id})"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg></button>
                            <button type="button" class="btn-icon danger" title="Delete Order" onclick="AAAdmin.deleteOrder(${o.id})">${TRASH_ICON_SVG}</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }
                  const inv = r.raw;
                  return `
                    <tr>
                      <td class="tabular">
                        <div class="cell-primary">${esc(r.ref)}</div>
                        <div class="cell-sub">${fmtDateTime(r.date, r.time, r.created_at)}</div>
                      </td>
                      <td><span class="badge ${r.hasProduct && !r.hasTreatment ? 'badge-success' : 'badge-info'}">${esc(r.categoryLabel)}</span></td>
                      <td>
                        <div class="cell-primary">${esc(r.customer)}</div>
                        <div class="cell-sub">${esc(r.sub)}</div>
                      </td>
                      <td>
                        <div>${r.itemCount} item${r.itemCount === 1 ? '' : 's'}</div>
                        <div class="cell-sub" style="white-space:normal; line-height:1.45;">${esc(r.itemsSummary)}</div>
                      </td>
                      <td>
                        <div><strong>${esc(r.payment)}</strong></div>
                        ${r.paymentSub ? `<div class="cell-sub tabular">${esc(r.paymentSub)}</div>` : ''}
                      </td>
                      <td class="cell-primary tabular">${maskAmt(r.total)}</td>
                      <td><span class="cell-sub">—</span></td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          <button type="button" class="btn-icon" title="View Receipt" aria-label="View Receipt" onclick="AAAdmin.openThermalReceipt(${inv.id})"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg></button>
                          <button type="button" class="btn-icon danger" title="Delete" onclick="AAAdmin.deleteInvoice(${inv.id})">${TRASH_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No sales records in this filter</h3><p>Create a clinic invoice or wait for online skincare shop orders to appear here automatically.</p></div>`}
        </div>
      </div>
    `;
  }

  function renderBilling() { return renderSales(); }

  function openInvoiceModal(preselectPatientId, preselectServiceName) {
    state.invoiceDraft = {
      mode: preselectPatientId ? 'existing' : 'existing',
      patient_id: preselectPatientId ? String(preselectPatientId) : '',
      newName: '',
      newPhone: '',
      newAddress: '',
      items: [],
      discount: 0,
      payment_method: 'Cash',
      cash_amount: 0,
      online_amount: 0,
      status: 'paid',
      date: DB.todayISO(),
      time: DB.nowTime24 ? DB.nowTime24() : '12:00',
    };

    if (preselectServiceName) {
      const match = DB.getServices().find(function (s) {
        return s.name.toLowerCase() === String(preselectServiceName).toLowerCase();
      });
      if (match) {
        state.invoiceDraft.items.push({
          type: 'service',
          ref_id: match.id,
          name: match.name,
          quantity: 1,
          price: Number(match.cost || 0),
          discount: 0,
        });
      }
    }

    renderInvoiceModal();
  }

  function renderInvoiceModal() {
    const d = state.invoiceDraft;
    const patients = DB.getPatients();
    const doctors = DB.getDoctors().filter(function (x) { return x.status !== 'inactive'; });
    const services = DB.getServices();
    const products = DB.getProducts();

    const subtotal = d.items.reduce(function (s, it) { return s + (it.price * it.quantity); }, 0);
    const itemDisc = d.items.reduce(function (s, it) { return s + Number(it.discount || 0); }, 0);
    const total = Math.max(0, subtotal - itemDisc - Number(d.discount || 0));

    const body = `
      <div class="field-grid" style="margin-bottom:16px;">
        <div class="field full">
          <label>Customer / Patient Type</label>
          <div class="segmented">
            <button type="button" class="seg-btn ${d.mode === 'existing' ? 'active' : ''}" onclick="AAAdmin.invSet('mode','existing')">Existing Patient</button>
            <button type="button" class="seg-btn ${d.mode === 'new' ? 'active' : ''}" onclick="AAAdmin.invSet('mode','new')">New Patient</button>
            <button type="button" class="seg-btn ${d.mode === 'walking' ? 'active' : ''}" onclick="AAAdmin.invSet('mode','walking')">Walk-in Customer</button>
          </div>
        </div>

        ${d.mode === 'existing' ? `
          <div class="field full">
            <label>Select Patient</label>
            <select class="select" onchange="AAAdmin.invSet('patient_id', this.value)">
              <option value="">Choose patient...</option>
              ${patients.map(function (p) {
                return `<option value="${p.id}" ${String(d.patient_id) === String(p.id) ? 'selected' : ''}>${esc(p.name)} (${esc(p.phone || '')})</option>`;
              }).join('')}
            </select>
          </div>
        ` : ''}

        ${d.mode === 'new' ? `
          <div class="field"><label>Patient Name *</label><input class="input" value="${esc(d.newName)}" oninput="AAAdmin.invSetSilent('newName', this.value)"></div>
          <div class="field"><label>Phone</label><input class="input tabular" value="${esc(d.newPhone)}" oninput="AAAdmin.invSetSilent('newPhone', this.value)"></div>
          <div class="field full"><label>Address</label><input class="input" value="${esc(d.newAddress)}" oninput="AAAdmin.invSetSilent('newAddress', this.value)"></div>
        ` : ''}
      </div>

      <div class="invoice-add-box">
        <div class="kpi-label" style="margin-bottom:10px;">Add Line Items</div>
        <div class="field-grid invoice-add-grid">
          <div class="field">
            <label>Add Doctor Consultation</label>
            <select class="select" onchange="if(this.value){AAAdmin.invAddItem('doctor', this.value); this.value='';}">
              <option value="">+ Select Doctor</option>
              ${doctors.map(function (doc) { return `<option value="${doc.id}">${esc(doc.name)} — ${fmtRs(doc.visit_fee)}</option>`; }).join('')}
            </select>
          </div>
          <div class="field">
            <label>Add Clinic Service</label>
            <select class="select" onchange="if(this.value){AAAdmin.invAddItem('service', this.value); this.value='';}">
              <option value="">+ Select Service</option>
              ${services.map(function (s) { return `<option value="${s.id}">${esc(s.name)} — ${fmtRs(s.cost)}</option>`; }).join('')}
            </select>
          </div>
          <div class="field">
            <label>Add Skincare Product</label>
            <select class="select" onchange="if(this.value){AAAdmin.invAddItem('product', this.value); this.value='';}">
              <option value="">+ Select Product</option>
              ${products.map(function (p) { return `<option value="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>${esc(p.name)} — ${fmtRs(p.price)} (${p.stock} left)</option>`; }).join('')}
            </select>
          </div>
        </div>
      </div>

      <div class="table-wrap" style="border:1px solid var(--border); border-radius:8px; margin-bottom:16px;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Item</th>
              <th style="width:90px;">Qty</th>
              <th style="width:110px;">Rate (Rs.)</th>
              <th style="width:110px;">Disc (Rs.)</th>
              <th style="text-align:right;">Line Total</th>
              <th style="width:44px;"></th>
            </tr>
          </thead>
          <tbody>
            ${d.items.length ? d.items.map(function (it, idx) {
              const lineNet = Math.max(0, (it.price * it.quantity) - Number(it.discount || 0));
              const prevEnergyInfo = (it.type === 'service' && d.mode === 'existing' && d.patient_id && DB.getLastEnergyForPatient)
                ? DB.getLastEnergyForPatient(d.patient_id, it.name)
                : null;
              return `
                <tr>
                  <td>
                    <div class="cell-primary">${esc(it.name)}</div>
                    <div class="cell-sub" style="text-transform:capitalize;">${esc(it.type)}</div>
                    ${it.type === 'service' && d.mode !== 'walking' ? `
                      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:6px;">
                        ${prevEnergyInfo && prevEnergyInfo.found
                          ? `<span class="energy-pill">Prev: ${prevEnergyInfo.lastEnergy}</span>`
                          : ''}
                        <input type="number" step="0.5" min="0" class="input tabular" style="width:108px; min-height:28px; padding:2px 8px; font-size:12px;" placeholder="${prevEnergyInfo && prevEnergyInfo.found ? 'New (' + prevEnergyInfo.suggestedNext + ')' : 'Energy lvl'}" value="${it.energy !== undefined && it.energy !== '' && Number(it.energy) > 0 ? it.energy : ''}" oninput="AAAdmin.invSetEnergy(${idx}, this.value)">
                      </div>
                    ` : ''}
                  </td>
                  <td><input type="number" min="1" class="input tabular" style="width:74px; min-height:32px;" placeholder="1" value="${it.quantity}" onchange="AAAdmin.invUpdateItem(${idx},'quantity',this.value)"></td>
                  <td class="tabular">${fmtRs(it.price)}</td>
                  <td><input type="number" min="0" class="input tabular" style="width:92px; min-height:32px;" placeholder="0" value="${Number(it.discount || 0) > 0 ? it.discount : ''}" onchange="AAAdmin.invUpdateItem(${idx},'discount',this.value)"></td>
                  <td style="text-align:right;" class="cell-primary tabular">${fmtRs(lineNet)}</td>
                  <td><button type="button" class="btn-icon danger" onclick="AAAdmin.invRemoveItem(${idx})">${TRASH_ICON_SVG}</button></td>
                </tr>
              `;
            }).join('') : `<tr><td colspan="6" style="text-align:center; color:var(--ink-muted); padding:20px;">Add a doctor visit, treatment, or product above.</td></tr>`}
          </tbody>
        </table>
      </div>

      <div class="field-grid">
        <div class="field">
          <label>Payment Method</label>
          <select class="select" onchange="AAAdmin.invSet('payment_method', this.value)">
            <option value="Cash" ${d.payment_method === 'Cash' ? 'selected' : ''}>Cash</option>
            <option value="Online" ${d.payment_method === 'Online' ? 'selected' : ''}>Online Transfer</option>
            <option value="Mixed" ${d.payment_method === 'Mixed' ? 'selected' : ''}>Mixed (Cash + Online)</option>
          </select>
        </div>
        <div class="field">
          <label>Extra Bill Discount (Rs.)</label>
          <input type="number" min="0" class="input tabular" placeholder="0" value="${Number(d.discount || 0) > 0 ? d.discount : ''}" onchange="AAAdmin.invSet('discount', Number(this.value)||0)">
        </div>
        ${d.payment_method === 'Mixed' ? `
          <div class="field"><label>Cash Portion (Rs.)</label><input type="number" min="0" class="input tabular" placeholder="0" value="${Number(d.cash_amount || 0) > 0 ? d.cash_amount : ''}" oninput="AAAdmin.invSetSilent('cash_amount', Number(this.value)||0)"></div>
          <div class="field"><label>Online Portion (Rs.)</label><input type="number" min="0" class="input tabular" placeholder="0" value="${Number(d.online_amount || 0) > 0 ? d.online_amount : ''}" oninput="AAAdmin.invSetSilent('online_amount', Number(this.value)||0)"></div>
        ` : ''}
        <div class="field">
          <label>Invoice Date</label>
          <input type="date" class="input tabular" value="${d.date}" onchange="AAAdmin.invSetSilent('date', this.value)">
        </div>
        <div class="field">
          <label>Invoice Time</label>
          <input type="time" class="input tabular" value="${esc(d.time || (DB.nowTime24 ? DB.nowTime24() : '12:00'))}" onchange="AAAdmin.invSetSilent('time', this.value)">
        </div>
      </div>

      <div class="invoice-total-bar">
        <div class="cell-sub tabular">Subtotal: ${fmtRs(subtotal)} · Discounts: ${fmtRs(itemDisc + Number(d.discount || 0))}</div>
        <div class="invoice-total-amount tabular">Net Payable: ${fmtRs(total)}</div>
      </div>
    `;

    openModal('Create Clinic Invoice', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitInvoice()">Save &amp; Print Receipt</button>
    `, 'modal-lg');
  }

  function submitInvoice() {
    const d = state.invoiceDraft;
    if (!d.items.length) { toast('Add at least one item to the invoice', 'error'); return; }

    if (d.mode === 'existing' && !d.patient_id) {
      toast('Select a patient or switch to Walk-in Customer', 'error');
      return;
    }
    if (d.mode === 'new' && !d.newName.trim()) {
      toast('Enter patient name', 'error');
      return;
    }

    const subtotal = d.items.reduce(function (s, i) { return s + (i.price * i.quantity); }, 0);
    const itemDisc = d.items.reduce(function (s, i) { return s + Number(i.discount || 0); }, 0);
    const total = Math.max(0, subtotal - itemDisc - Number(d.discount || 0));
    const displayPat = d.mode === 'existing' ? patientName(d.patient_id) : (d.mode === 'new' ? d.newName.trim() : 'Walk-in Customer');

    confirmAction({
      title: 'Create Bill?',
      message: `Save bill for ${displayPat} — ${fmtRs(total)} (${d.payment_method})?`,
      detail: `${d.items.length} item${d.items.length === 1 ? '' : 's'}. Any products on this bill will be taken out of stock automatically.`,
      confirmText: 'Save Bill',
    }, function () {
      let patientId = null;
      let patientNameVal = 'Walk-in Customer';
      let addressVal = '';

      if (d.mode === 'existing') {
        patientId = Number(d.patient_id);
      } else if (d.mode === 'new') {
        const p = DB.savePatient({ name: d.newName.trim(), phone: d.newPhone.trim(), address: d.newAddress.trim() });
        patientId = p.id;
        patientNameVal = p.name;
        addressVal = p.address;
      }

      const inv = DB.createInvoice({
        patient_id: patientId,
        patient_name: patientNameVal,
        address: addressVal,
        date: d.date,
        time: d.time || (DB.nowTime24 ? DB.nowTime24() : ''),
        items: d.items,
        discount: Number(d.discount || 0),
        payment_method: d.payment_method,
        cash_amount: Number(d.cash_amount || 0),
        online_amount: Number(d.online_amount || 0),
        status: d.status,
      });

      // Auto-save energy levels logged directly on billed service rows
      if (patientId) {
        const defaultDoc = (DB.getDoctors()[0] && DB.getDoctors()[0].id) || 1;
        d.items.forEach(function (it) {
          if (it.type === 'service' && it.energy !== undefined && it.energy !== '' && Number(it.energy) > 0) {
            DB.saveSession({
              patient_id: patientId,
              doctor_id: defaultDoc,
              date: d.date,
              service_name: it.name,
              laser: it.name,
              energy: Number(it.energy),
              description: `Logged with bill ${inv.invoice_number}`,
            });
          }
        });
      }

      toast(`Bill ${inv.invoice_number} saved`, 'success');
      render();
      openThermalReceipt(inv.id);
    });
  }

  // ── Exact Aesthetic Aura Electron App 80mm Thermal POS Receipt ──
  function renderHussnainReceiptHtml(opts) {
    const rowsHtml = (opts.items || []).map(function (it) {
      const qty = Number(it.quantity || 1);
      const price = Number(it.price || 0);
      const disc = Number(it.discount || 0);
      const net = Math.max(0, (price * qty) - disc);
      return `
        <tr>
          <td style="font-weight:600; line-height:1.18;">
            ${esc(it.name || 'Item')}
            ${it.size ? `<div style="font-size:8.5px; font-weight:500; color:#3F3F46;">${esc(it.size)}</div>` : ''}
          </td>
          <td style="text-align:right; font-weight:600;">${Math.round(price).toLocaleString('en-PK')}</td>
          <td style="text-align:center; font-weight:500;">${qty}</td>
          <td style="text-align:right; font-weight:700;">${Math.round(disc).toLocaleString('en-PK')}</td>
          <td style="text-align:right; font-weight:700;">${Math.round(net).toLocaleString('en-PK')}</td>
        </tr>
      `;
    }).join('');

    const totalDisc = Number(opts.discount || 0);
    const payMethod = String(opts.paymentMethod || opts.badgeText || 'Cash').toUpperCase();

    return `
      <div class="thermal-receipt">
        <div class="tr-header">
          <img class="tr-logo" src="../assets/images/logo.jpeg" alt="Aesthetic Aura">
          <h3 class="tr-brand-name">Aesthetic Aura</h3>
          <div class="tr-brand-sub">by Dr. Maryum Qazi</div>
          <div class="tr-brand-tag">Advance Skin &amp; Laser Clinic</div>
        </div>

        <div class="tr-meta">
          <div class="tr-row"><span class="tr-row-label">${esc(opts.refLabel || 'Invoice #')}</span><span class="tr-row-val tabular">${esc(String(opts.refValue || '').startsWith('#') ? opts.refValue : '#' + (opts.refValue || ''))}</span></div>
          <div class="tr-row"><span class="tr-row-label">Date</span><span class="tr-row-val tabular">${esc(opts.dateText || '')}</span></div>
          <div class="tr-row"><span class="tr-row-label">${esc(opts.customerLabel || 'Patient')}</span><span class="tr-row-val" style="text-transform:uppercase;">${esc(opts.customerName || 'Walk-in Customer')}</span></div>
          ${opts.phone ? `<div class="tr-row"><span class="tr-row-label">Phone</span><span class="tr-row-val tabular">${esc(opts.phone)}</span></div>` : ''}
          ${opts.address ? `<div class="tr-row"><span class="tr-row-label">Address</span><span class="tr-row-val" style="font-weight:500; font-size:10.5px;">${esc(opts.address)}</span></div>` : ''}
        </div>

        <div class="tr-section-label">--- Items ---</div>

        <table class="tr-table">
          <thead>
            <tr>
              <th style="width:34%; text-align:left;">Item</th>
              <th style="width:17%; text-align:right;">Price</th>
              <th style="width:9%; text-align:center;">Qty</th>
              <th style="width:20%; text-align:right;">Disc.</th>
              <th style="width:20%; text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="tr-summary-box">
          <div class="tr-sum-row"><span>Subtotal</span><span class="tabular">Rs. ${Math.round(opts.subtotal || 0).toLocaleString('en-PK')}</span></div>
          <div class="tr-sum-row with-border"><span>Discounts</span><span class="tabular">- Rs. ${Math.round(totalDisc).toLocaleString('en-PK')}</span></div>
          ${opts.showShipping ? `<div class="tr-sum-row with-border"><span>Delivery</span><span class="tabular">${Number(opts.shipping || 0) === 0 ? 'Free' : 'Rs. ' + Math.round(opts.shipping).toLocaleString('en-PK')}</span></div>` : ''}
          <div class="tr-total-line"><span>TOTAL</span><span class="tabular">Rs. ${Math.round(opts.total || 0).toLocaleString('en-PK')}</span></div>
          <div class="tr-pay-line"><span>Payment Method</span><span>${esc(payMethod)}</span></div>
          ${opts.mixedCash || opts.mixedOnline ? `
            <div class="tr-mixed-split">
              <div class="tr-row" style="margin-bottom:1px;"><span>Cash:</span><span class="tabular">Rs. ${Math.round(opts.mixedCash || 0).toLocaleString('en-PK')}</span></div>
              <div class="tr-row" style="margin-bottom:0;"><span>Online:</span><span class="tabular">Rs. ${Math.round(opts.mixedOnline || 0).toLocaleString('en-PK')}</span></div>
            </div>
          ` : ''}
          ${opts.paymentDetail && !(opts.mixedCash || opts.mixedOnline) ? `<div style="font-size:10px; font-weight:600; margin-top:4px; text-align:right;">${esc(opts.paymentDetail)}</div>` : ''}
        </div>

        <div class="tr-footer">
          <div class="tr-footer-contact">
            Contact: 0300-0140566<br>
            City Center Plaza, New City Phase 2, Wah
          </div>
          <strong>${esc(opts.thanks || 'Thank you for your visit!')}</strong>
          <div class="tr-footer-soft">Software by PrimeSoft - 0309-5369472</div>
        </div>
      </div>
    `;
  }

  function openThermalReceipt(invId) {
    const inv = DB.getInvoices().find(function (i) { return Number(i.id) === Number(invId); });
    if (!inv) return;
    const totalDisc = Number(inv.item_discount || 0) + Number(inv.discount || 0);
    const html = renderHussnainReceiptHtml({
      paymentMethod: inv.payment_method || 'Cash',
      refLabel: 'Invoice #',
      refValue: inv.invoice_number,
      dateText: fmtDateTime(inv.date, inv.time, inv.created_at),
      customerLabel: 'Patient',
      customerName: inv.patient_name || 'Walk-in Patient',
      address: inv.address || '',
      items: inv.items || [],
      subtotal: inv.subtotal,
      discount: totalDisc,
      showShipping: false,
      total: inv.total,
      mixedCash: inv.payment_method === 'Mixed' ? Number(inv.cash_amount || 0) : 0,
      mixedOnline: inv.payment_method === 'Mixed' ? Number(inv.online_amount || 0) : 0,
      thanks: 'Thank you for your visit!',
    });

    openModal(`Receipt · ${inv.invoice_number}`, html, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Close</button>
      <button type="button" class="btn btn-primary" onclick="window.print()">Print Receipt</button>
    `);
  }

  // =========================================================================
  // 6. SERVICES VIEW
  // =========================================================================
  function renderServices() {
    const services = DB.getServices();
    const invoices = DB.getInvoices();
    const q = state.servSearch.trim().toLowerCase();

    const usageMap = {};
    const revMap = {};
    invoices.forEach(function (inv) {
      (inv.items || []).forEach(function (it) {
        if (it.type === 'service') {
          usageMap[it.ref_id] = (usageMap[it.ref_id] || 0) + Number(it.quantity || 1);
          revMap[it.ref_id] = (revMap[it.ref_id] || 0) + Math.max(0, (it.price * it.quantity) - Number(it.discount || 0));
        }
      });
    });

    const filtered = services.filter(function (s) {
      if (state.servDept !== 'All' && (s.department || '') !== state.servDept) return false;
      if (q && !s.name.toLowerCase().includes(q) && !(s.department || '').toLowerCase().includes(q)) return false;
      if (state.servPrice === 'under-5000' && s.cost >= 5000) return false;
      if (state.servPrice === '5000-10000' && (s.cost < 5000 || s.cost > 10000)) return false;
      if (state.servPrice === 'above-10000' && s.cost <= 10000) return false;
      return true;
    }).sort(function (a, b) {
      if (state.servSort === 'price-asc') return a.cost - b.cost;
      if (state.servSort === 'price-desc') return b.cost - a.cost;
      if (state.servSort === 'alpha') return a.name.localeCompare(b.name);
      return Number(b.id) - Number(a.id);
    });

    const totalRev = Object.values(revMap).reduce(function (a, b) { return a + b; }, 0);
    const totalCount = Object.values(usageMap).reduce(function (a, b) { return a + b; }, 0);
    const servCatCounts = {};
    services.forEach(function (s) {
      const k = s.department || 'Clinical Dermatology';
      servCatCounts[k] = (servCatCounts[k] || 0) + 1;
    });
    const rawServCats = (DB.getCategories ? DB.getCategories('service') : []).slice();
    Object.keys(servCatCounts).forEach(function (k) { if (!rawServCats.includes(k)) rawServCats.push(k); });
    rawServCats.sort(function (a, b) { return (servCatCounts[b] || 0) - (servCatCounts[a] || 0) || a.localeCompare(b); });
    const servCats = ['All'].concat(rawServCats);

    return `
      <div class="kpi-grid kpi-grid-3">
        <div class="kpi-card"><div class="kpi-label">Clinic Treatments</div><div class="kpi-value">${services.length}</div><div class="kpi-sub">${services.filter(function (s) { return s.showOnWeb !== false; }).length} visible on website</div></div>
        <div class="kpi-card"><div class="kpi-label">Services Billed</div><div class="kpi-value">${totalCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Service Revenue</div><div class="kpi-value success">${maskAmt(totalRev)}</div></div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <input type="search" class="input" placeholder="Search services..." value="${esc(state.servSearch)}" oninput="AAAdmin.setSimpleFilter('servSearch', this.value)">
          <select class="select" onchange="AAAdmin.setSimpleFilter('servDept', this.value)">
            ${servCats.map(function (c) {
              const label = c === 'All' ? `All Categories (${services.length})` : `${c} (${servCatCounts[c] || 0})`;
              return `<option value="${esc(c)}" ${state.servDept === c ? 'selected' : ''}>${esc(label)}</option>`;
            }).join('')}
          </select>
          <select class="select" onchange="AAAdmin.setSimpleFilter('servPrice', this.value)">
            <option value="All" ${state.servPrice === 'All' ? 'selected' : ''}>All Prices</option>
            <option value="under-5000" ${state.servPrice === 'under-5000' ? 'selected' : ''}>Under Rs. 5,000</option>
            <option value="5000-10000" ${state.servPrice === '5000-10000' ? 'selected' : ''}>Rs. 5,000 – 10,000</option>
            <option value="above-10000" ${state.servPrice === 'above-10000' ? 'selected' : ''}>Above Rs. 10,000</option>
          </select>
          <select class="select" onchange="AAAdmin.setSimpleFilter('servSort', this.value)">
            <option value="latest" ${state.servSort === 'latest' ? 'selected' : ''}>Default</option>
            <option value="alpha" ${state.servSort === 'alpha' ? 'selected' : ''}>Name A–Z</option>
            <option value="price-asc" ${state.servSort === 'price-asc' ? 'selected' : ''}>Price Low–High</option>
            <option value="price-desc" ${state.servSort === 'price-desc' ? 'selected' : ''}>Price High–Low</option>
          </select>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary" onclick="AAAdmin.openCategoriesModal('service')">Categories</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openServiceModal()">+ Add Service</button>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Treatment Name</th>
                <th>Department</th>
                <th>Fee (Rs.)</th>
                <th>Billed</th>
                <th>Website</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(function (s) {
                return `
                  <tr>
                    <td>
                      <div class="cell-primary">${esc(s.name)}</div>
                      <div class="cell-sub">${esc(s.duration || '45 min')}</div>
                    </td>
                    <td>${esc(s.department || 'Dermatology')}</td>
                    <td class="cell-primary tabular">${fmtRs(s.cost)}</td>
                    <td class="tabular">${usageMap[s.id] || 0}</td>
                    <td><span class="badge ${s.showOnWeb !== false ? 'badge-success' : 'badge-neutral'}">${s.showOnWeb !== false ? 'Live' : 'Hidden'}</span></td>
                    <td style="text-align:right;">
                      <div class="actions-cell">
                        <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openServiceModal(${s.id})">Edit</button>
                        <button type="button" class="btn-icon danger" onclick="AAAdmin.deleteService(${s.id})">${TRASH_ICON_SVG}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function optimizeUploadImage(file, maxDim, onDone) {
    if (!file || typeof onDone !== 'function') return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const limit = maxDim || 1000;
        const maxSide = Math.max(img.width || 1, img.height || 1);
        const scale = maxSide > limit ? (limit / maxSide) : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let dataUrl = '';
        try {
          const webp = canvas.toDataURL('image/webp', 0.80);
          if (webp && webp.startsWith('data:image/webp')) dataUrl = webp;
        } catch (e) {}
        if (!dataUrl) dataUrl = canvas.toDataURL('image/jpeg', 0.80);
        const approxKb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
        onDone(dataUrl, approxKb);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function openServiceModal(editId) {
    const s = editId ? DB.getServices().find(function (x) { return Number(x.id) === Number(editId); }) : null;
    const curImg = (s && s.image) ? s.image : 'assets/images/clinic-care.jpg';
    state.servDraftImage = s ? (s.image || '') : '';
    const body = `
      <form id="serviceModalForm">
        <input type="hidden" name="id" value="${s ? s.id : ''}">
        <div class="field-grid">
          <div class="field full"><label>Service / Treatment Name *</label><input name="name" class="input" placeholder="e.g. Signature HydraFacial" value="${esc(s ? s.name : '')}" required></div>
          <div class="field"><label>Department / Category</label>
            <select name="department" class="select">
              ${(DB.getCategories ? DB.getCategories('service') : ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin Rejuvenation', 'Hair Restoration', 'Injectables']).map(function (dep) {
                return `<option value="${esc(dep)}" ${(s ? s.department : 'Clinical Dermatology') === dep ? 'selected' : ''}>${esc(dep)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field"><label>Clinic Fee (Rs.) *</label><input name="cost" type="number" min="0" class="input tabular" placeholder="0" value="${s && Number(s.cost || 0) > 0 ? s.cost : ''}" required></div>
          <div class="field"><label>Old Price (Rs.)</label><input name="old_cost" type="number" min="0" class="input tabular" placeholder="Optional" value="${s && Number(s.old_cost || 0) > 0 ? s.old_cost : ''}"></div>
          <div class="field"><label>Session Duration</label><input name="duration" class="input" placeholder="e.g. 45 min" value="${esc(s ? (s.duration || '') : '')}"></div>
          <div class="field full">
            <label>Treatment Photo (Auto-optimized WebP on upload)</label>
            <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
              <img id="servImgPreview" src="${esc(resolveImg(curImg))}" alt="" style="width:72px; height:54px; object-fit:cover; border-radius:6px; border:1px solid var(--border);">
              <label class="btn btn-secondary btn-xs" style="cursor:pointer;">
                Upload Photo
                <input type="file" accept="image/*" style="display:none;" onchange="AAAdmin.handleServiceImageUpload(this)">
              </label>
              <input id="servImageUrlInput" name="image" class="input" style="flex:1; min-width:180px;" placeholder="assets/images/treatments/..." value="${esc(s ? (s.image || '') : '')}">
            </div>
          </div>
          <div class="field" style="justify-content:flex-end;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; padding-top:8px;">
              <input type="checkbox" name="showOnWeb" ${(!s || s.showOnWeb !== false) ? 'checked' : ''}> Show on Public Website
            </label>
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; padding-top:4px;">
              <input type="checkbox" name="featured" ${(s && s.featured) ? 'checked' : ''}> Feature on Homepage
            </label>
          </div>
          <div class="field full"><label>Public Description</label><textarea name="description" class="textarea" placeholder="Short patient-friendly summary...">${esc(s ? s.description : '')}</textarea></div>
        </div>
      </form>
    `;
    openModal(s ? 'Edit Clinic Service' : 'Add Clinic Service', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitServiceForm()">Save Service</button>
    `);
  }

  function handleServiceImageUpload(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    optimizeUploadImage(file, 960, function (compressed, kb) {
      state.servDraftImage = compressed;
      const prev = document.getElementById('servImgPreview');
      const urlInp = document.getElementById('servImageUrlInput');
      if (prev) prev.src = compressed;
      if (urlInp) urlInp.value = compressed;
      toast(`Treatment photo optimized (${kb} KB)`, 'success');
    });
  }

  function submitServiceForm() {
    const f = document.getElementById('serviceModalForm');
    if (!f) return;
    const fd = new FormData(f);
    if (!String(fd.get('name') || '').trim()) { toast('Service name required', 'error'); return; }
    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const payload = {
      id: id,
      name: fd.get('name'),
      department: fd.get('department'),
      cost: Number(fd.get('cost') || 0),
      old_cost: Math.max(0, Number(fd.get('old_cost') || 0)),
      duration: fd.get('duration') || '45 min',
      image: String(fd.get('image') || state.servDraftImage || '').trim(),
      description: fd.get('description'),
      showOnWeb: f.querySelector('[name="showOnWeb"]').checked,
      featured: f.querySelector('[name="featured"]').checked,
    };
    confirmAction({
      title: id ? 'Confirm Service Update' : 'Confirm Add Service',
      message: `${id ? 'Save updates to' : 'Add'} clinic service "${payload.name}" (${fmtRs(payload.cost)})?`,
      confirmText: id ? 'Save Changes' : 'Add Service',
    }, function () {
      const doSave = function () {
        DB.saveService(payload);
        closeModal();
        toast('Service saved & synced with website', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Service', doSave);
      else doSave();
    });
  }

  // =========================================================================
  // 7. PRODUCTS & E-COMMERCE INVENTORY VIEW (Image Upload + Shop Controls)
  // =========================================================================
  function renderProducts() {
    const products = DB.getProducts(false);
    const sales = DB.getProductSalesSummary ? DB.getProductSalesSummary() : { byProduct: {}, posRevenue: 0, onlineRevenue: 0, totalRevenue: 0 };
    const q = state.prodSearch.trim().toLowerCase();

    const categories = ['All'].concat(DB.getCategories ? DB.getCategories('product') : []);
    products.forEach(function (p) {
      if (p.category && !categories.includes(p.category)) categories.push(p.category);
    });
    const prodCatCounts = {};
    products.forEach(function (p) {
      const k = p.category || 'Skincare';
      prodCatCounts[k] = (prodCatCounts[k] || 0) + 1;
    });
    const sortedProdCats = ['All'].concat(
      categories.filter(function (c) { return c !== 'All'; }).sort(function (a, b) {
        return (prodCatCounts[b] || 0) - (prodCatCounts[a] || 0) || a.localeCompare(b);
      })
    );

    const filtered = products.filter(function (p) {
      if (state.prodCat !== 'All' && (p.category || 'Skincare') !== state.prodCat) return false;
      if (q && !p.name.toLowerCase().includes(q) && !(p.category || '').toLowerCase().includes(q)) return false;
      if (state.prodStock === 'low' && (p.stock > 5 || p.stock === 0)) return false;
      if (state.prodStock === 'out' && p.stock > 0) return false;
      if (state.prodStock === 'in' && p.stock <= 5) return false;
      return true;
    }).sort(function (a, b) {
      if (state.prodSort === 'stock-low') return a.stock - b.stock;
      if (state.prodSort === 'price-asc') return a.price - b.price;
      if (state.prodSort === 'price-desc') return b.price - a.price;
      if (state.prodSort === 'sold-desc') return ((sales.byProduct[b.id] || {}).units || 0) - ((sales.byProduct[a.id] || {}).units || 0);
      return Number(b.id) - Number(a.id);
    });

    const lowCount = products.filter(function (p) { return Number(p.stock || 0) <= 5; }).length;
    const liveWebCount = products.filter(function (p) { return p.showOnWeb !== false; }).length;

    return `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Catalog Products</div>
          <div class="kpi-value">${products.length}</div>
          <div class="kpi-sub tabular">${liveWebCount} live in public shop</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Low / Out of Stock (&le;5)</div>
          <div class="kpi-value ${lowCount > 0 ? 'warning' : ''}">${lowCount}</div>
          <div class="kpi-sub">Quick restock available</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Online Shop Revenue</div>
          <div class="kpi-value gold">${maskAmt(sales.onlineRevenue)}</div>
          <div class="kpi-sub">Website e-commerce sales</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Product Sales</div>
          <div class="kpi-value success">${maskAmt(sales.totalRevenue)}</div>
          <div class="kpi-sub">Online Shop + Clinic POS</div>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <input type="search" class="input" placeholder="Search product, category..." value="${esc(state.prodSearch)}" oninput="AAAdmin.setSimpleFilter('prodSearch', this.value)">
          <select class="select" onchange="AAAdmin.setSimpleFilter('prodCat', this.value)">
            ${sortedProdCats.map(function (c) {
              const label = c === 'All' ? `All Categories (${products.length})` : `${c} (${prodCatCounts[c] || 0})`;
              return `<option value="${esc(c)}" ${state.prodCat === c ? 'selected' : ''}>${esc(label)}</option>`;
            }).join('')}
          </select>
          <select class="select" onchange="AAAdmin.setSimpleFilter('prodStock', this.value)">
            <option value="all" ${state.prodStock === 'all' ? 'selected' : ''}>All Stock</option>
            <option value="in" ${state.prodStock === 'in' ? 'selected' : ''}>In Stock (&gt;5)</option>
            <option value="low" ${state.prodStock === 'low' ? 'selected' : ''}>Low Stock (1–5)</option>
            <option value="out" ${state.prodStock === 'out' ? 'selected' : ''}>Out of Stock</option>
          </select>
          <select class="select" onchange="AAAdmin.setSimpleFilter('prodSort', this.value)">
            <option value="latest" ${state.prodSort === 'latest' ? 'selected' : ''}>Newest</option>
            <option value="sold-desc" ${state.prodSort === 'sold-desc' ? 'selected' : ''}>Best Sellers</option>
            <option value="stock-low" ${state.prodSort === 'stock-low' ? 'selected' : ''}>Lowest Stock First</option>
            <option value="price-asc" ${state.prodSort === 'price-asc' ? 'selected' : ''}>Price Low–High</option>
            <option value="price-desc" ${state.prodSort === 'price-desc' ? 'selected' : ''}>Price High–Low</option>
          </select>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary" onclick="AAAdmin.openCategoriesModal('product')">Categories</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openProductModal()">+ Add Product</button>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Sales (Units / Rev)</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (p) {
                  const isVar = p.product_type === 'variable' && Array.isArray(p.variants) && p.variants.length > 0;
                  const priceNums = isVar ? p.variants.map(function (v) { return Number(v.price || 0); }) : [];
                  const minP = isVar ? Math.min.apply(null, priceNums) : Number(p.price || 0);
                  const maxP = isVar ? Math.max.apply(null, priceNums) : Number(p.price || 0);
                  const priceDisplay = isVar && maxP > minP ? `${fmtRs(minP)} – ${fmtRs(maxP)}` : fmtRs(p.price);
                  const stBadge = p.stock === 0 ? '<span class="badge badge-danger">Out of Stock</span>' : (p.stock <= 5 ? `<span class="badge badge-warning">Low (${p.stock})</span>` : `<span class="badge badge-success">${p.stock} in stock</span>`);
                  const stat = sales.byProduct[p.id] || { units: 0, revenue: 0 };
                  return `
                    <tr>
                      <td>
                        <div style="display:flex; align-items:center; gap:12px;">
                          <img src="${esc(resolveAdminImg(p.image))}" alt="" class="blog-list-thumb" style="width:52px; height:52px;">
                          <div>
                            <div class="cell-primary">${esc(p.name)}</div>
                            <div class="cell-sub tabular">${esc(p.size || (isVar ? `${p.variants.length} sizes` : ''))}${isVar && p.size ? ` · ${p.variants.length} sizes` : ''}${p.featured ? ' · Featured' : ''}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span class="badge badge-gold">${esc(p.category || 'Skincare')}</span>
                        ${p.badge ? `<div class="cell-sub" style="margin-top:4px; font-weight:600; color:#0F203C;">${esc(p.badge)}</div>` : ''}
                      </td>
                      <td class="tabular">
                        <div class="cell-primary">${priceDisplay}</div>
                        ${!isVar && Number(p.compare_price || 0) > Number(p.price || 0) ? `<div class="cell-sub" style="text-decoration:line-through;">${fmtRs(p.compare_price)}</div>` : ''}
                      </td>
                      <td class="tabular">${stBadge}</td>
                      <td class="tabular">
                        <div class="cell-primary">${stat.units} sold</div>
                        <div class="cell-sub">${maskAmt(stat.revenue)}</div>
                      </td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openProductModal(${p.id})">Edit</button>
                          <button type="button" class="btn-icon danger" onclick="AAAdmin.deleteProduct(${p.id})">${TRASH_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No products match</h3><p>Click + Add Product to upload a new skincare or beauty item to the shop.</p></div>`}
        </div>
      </div>
    `;
  }

  function renderVariantRowHtml(v) {
    return `
      <div class="prod-variant-row">
        <input class="input var-size" placeholder="e.g. 30 ml" value="${esc(v && v.size ? v.size : '')}">
        <input class="input tabular var-price" type="number" min="0" placeholder="0" value="${v && Number(v.price || 0) > 0 ? v.price : ''}">
        <input class="input tabular var-compare" type="number" min="0" placeholder="0" value="${v && Number(v.compare_price || 0) > 0 ? v.compare_price : ''}">
        <input class="input tabular var-stock" type="number" min="0" placeholder="0" value="${v && Number(v.stock || 0) > 0 ? v.stock : ''}">
        <button type="button" class="btn-icon danger" title="Remove size" onclick="AAAdmin.removeVariantRow(this)">${TRASH_ICON_SVG}</button>
      </div>
    `;
  }

  function setProductTypeMode(mode) {
    const f = document.getElementById('productModalForm');
    if (!f) return;
    const isVar = mode === 'variable';
    f.querySelector('[name="product_type"]').value = isVar ? 'variable' : 'simple';
    f.querySelectorAll('.prod-type-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-type') === (isVar ? 'variable' : 'simple'));
    });
    const simpleBox = document.getElementById('prodSimplePricing');
    const varBox = document.getElementById('prodVariablePricing');
    if (simpleBox) simpleBox.style.display = isVar ? 'none' : 'contents';
    if (varBox) varBox.style.display = isVar ? 'flex' : 'none';
    if (isVar) {
      const list = document.getElementById('prodVariantRows');
      if (list && !list.querySelector('.prod-variant-row')) {
        const curPrice = f.querySelector('[name="price"]').value || '';
        const curCompare = f.querySelector('[name="compare_price"]').value || '';
        const curStock = f.querySelector('[name="stock"]').value || '15';
        const curSize = f.querySelector('[name="size"]').value || '30 ml';
        list.innerHTML =
          renderVariantRowHtml({ size: curSize, price: curPrice, compare_price: curCompare, stock: curStock }) +
          renderVariantRowHtml({ size: '50 ml', price: curPrice ? Math.round(Number(curPrice) * 1.35) : '', compare_price: '', stock: 10 });
      }
    }
  }

  function addVariantRow() {
    const list = document.getElementById('prodVariantRows');
    if (!list) return;
    list.insertAdjacentHTML('beforeend', renderVariantRowHtml({ size: '', price: '', compare_price: '', stock: 15 }));
  }

  function removeVariantRow(btn) {
    const row = btn && btn.closest('.prod-variant-row');
    const list = document.getElementById('prodVariantRows');
    if (!row || !list) return;
    if (list.querySelectorAll('.prod-variant-row').length <= 1) {
      toast('Keep at least one size or switch to Simple Product', 'error');
      return;
    }
    row.remove();
  }

  function setProdBadge(label) {
    const f = document.getElementById('productModalForm');
    const inp = f && f.querySelector('[name="badge"]');
    if (inp) inp.value = label;
  }

  function openProductModal(editId) {
    const p = editId ? DB.getProducts(false).find(function (x) { return Number(x.id) === Number(editId); }) : null;
    state.prodDraftImage = p ? (p.image || 'assets/images/shop/prod-serum-amber.jpg') : 'assets/images/shop/prod-serum-amber.jpg';
    const categories = DB.getCategories ? DB.getCategories('product') : ['Serums', 'Sunscreen', 'Moisturizer', 'Cleansers', 'Aftercare', 'Anti-Aging', 'Treatments', 'Beauty & Care'];
    const curCat = p ? (p.category || categories[0] || 'Serums') : (categories[0] || 'Serums');
    if (!categories.includes(curCat)) categories.unshift(curCat);
    const isVar = Boolean(p && p.product_type === 'variable' && Array.isArray(p.variants) && p.variants.length > 0);
    const badgePresets = ['Top Selling', 'Best Seller', 'Clinic Choice', 'Laser Safe', 'New Arrival', 'Oil Control'];

    const body = `
      <form id="productModalForm">
        <input type="hidden" name="id" value="${p ? p.id : ''}">
        <input type="hidden" name="product_type" value="${isVar ? 'variable' : 'simple'}">
        <div class="field-grid">
          <div class="field full">
            <label>Product Name *</label>
            <input name="name" class="input" placeholder="e.g. Post-Laser Centella Soothing Gel" value="${esc(p ? p.name : '')}" required>
          </div>
          <div class="field full">
            <label>Category</label>
            <select name="category" class="select">
              ${categories.map(function (c) {
                return `<option value="${esc(c)}" ${c === curCat ? 'selected' : ''}>${esc(c)}</option>`;
              }).join('')}
            </select>
          </div>

          <div class="field full">
            <label>Card Badge / Tag (Shown on Top-Left of Product Photo)</label>
            <input name="badge" class="input" placeholder="e.g. Top Selling, Best Seller, Laser Safe (leave blank for none)" value="${esc(p ? p.badge : '')}">
            <div class="prod-badge-chips">
              ${badgePresets.map(function (lbl) {
                return `<button type="button" class="prod-badge-chip" onclick="AAAdmin.setProdBadge('${lbl}')">${lbl}</button>`;
              }).join('')}
              <button type="button" class="prod-badge-chip" onclick="AAAdmin.setProdBadge('')">None</button>
            </div>
          </div>

          <div class="field full">
            <div class="prod-section-label">Product Type &amp; Pricing</div>
            <div class="prod-type-switch" role="tablist" aria-label="Product Type">
              <button type="button" class="prod-type-btn ${!isVar ? 'active' : ''}" data-type="simple" onclick="AAAdmin.setProductTypeMode('simple')">Simple Product</button>
              <button type="button" class="prod-type-btn ${isVar ? 'active' : ''}" data-type="variable" onclick="AAAdmin.setProductTypeMode('variable')">Variable Product (Sizes)</button>
            </div>
          </div>

          <div id="prodSimplePricing" style="display:${isVar ? 'none' : 'contents'};">
            <div class="field">
              <label>Volume / Size</label>
              <input name="size" class="input" placeholder="e.g. 30 ml, 50 ml, 100 ml" value="${esc(p && !isVar ? (p.size || '') : '')}">
            </div>
            <div class="field">
              <label>Stock Quantity *</label>
              <input name="stock" type="number" min="0" class="input tabular" placeholder="0" value="${p && Number(p.stock || 0) > 0 ? p.stock : ''}">
            </div>
            <div class="field">
              <label>Price (Rs.) *</label>
              <input name="price" type="number" min="0" class="input tabular" placeholder="0" value="${p && Number(p.price || 0) > 0 ? p.price : ''}">
            </div>
            <div class="field">
              <label>Old / Compare Price (Rs., Optional)</label>
              <input name="compare_price" type="number" min="0" class="input tabular" placeholder="0" value="${p && Number(p.compare_price || 0) > 0 ? p.compare_price : ''}">
            </div>
          </div>

          <div id="prodVariablePricing" class="field full prod-variant-box" style="display:${isVar ? 'flex' : 'none'};">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
              <span style="font-size:12.5px; color:#526074;">Enter each size with its own price, optional old price &amp; stock.</span>
              <button type="button" class="btn btn-primary btn-xs" onclick="AAAdmin.addVariantRow()">+ Add Size</button>
            </div>
            <div class="prod-variant-head">
              <span>Size (e.g. 30 ml)</span>
              <span>Price (Rs.)</span>
              <span>Old Price</span>
              <span>Stock</span>
              <span></span>
            </div>
            <div id="prodVariantRows" style="display:flex; flex-direction:column; gap:8px;">
              ${isVar ? p.variants.map(renderVariantRowHtml).join('') : ''}
            </div>
          </div>

          <div class="field full">
            <div class="prod-section-label">Product Photos &amp; Details</div>
          </div>

          <div class="field full">
            <label>Primary Product Photo (Upload Image File or Choose Studio Preset)</label>
            <div class="blog-upload-box">
              <img id="prodImgPreview" src="${esc(resolveAdminImg(state.prodDraftImage))}" alt="Product preview" class="blog-upload-thumb">
              <div class="upload-controls-col">
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <label class="btn btn-primary btn-xs" style="cursor:pointer;">
                    Upload Product Photo
                    <input type="file" accept="image/*" style="display:none;" onchange="AAAdmin.handleProductImageUpload(this)">
                  </label>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setProdPresetImg('assets/images/shop/prod-serum-amber.jpg')">Amber Serum</button>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setProdPresetImg('assets/images/shop/prod-cream-gold.jpg')">Cream Jar</button>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setProdPresetImg('assets/images/shop/prod-bottle-set.jpg')">Sunscreen</button>
                </div>
                <input id="prodImageUrlInput" name="image" class="input" style="font-size:12.5px;" placeholder="Or paste image URL / path" value="${esc(state.prodDraftImage)}" oninput="AAAdmin.previewProdUrl(this.value)">
              </div>
            </div>
          </div>

          <div class="field full">
            <label>Additional Gallery Photos (One path/URL per line)</label>
            <textarea name="gallery_images" class="textarea" style="min-height:60px; font-size:12.5px;" placeholder="assets/images/shop/prod-flatlay.jpg&#10;assets/images/clinic-care.jpg">${esc(p && Array.isArray(p.images) ? p.images.filter(function (u) { return u && u !== p.image; }).join('\n') : 'assets/images/shop/prod-flatlay.jpg\nassets/images/clinic-care.jpg')}</textarea>
          </div>

          <div class="field full">
            <label>Short Card Description (Shown on Shop Cards)</label>
            <textarea name="short_desc" class="textarea" style="min-height:60px;" placeholder="1–2 lines displayed on shop catalog cards...">${esc(p ? p.short_desc : '')}</textarea>
          </div>
          <div class="field full">
            <label>Full Clinical Description (Shown on Product Page)</label>
            <textarea name="description" class="textarea" style="min-height:78px;" placeholder="Detailed benefits displayed on the product page...">${esc(p ? p.description : '')}</textarea>
          </div>
          <div class="field">
            <label>Recommended Skin Type</label>
            <input name="skin_type" class="input" placeholder="e.g. All Skin Types · Acne-Prone Safe" value="${esc(p ? (p.skin_type || '') : '')}">
          </div>
          <div class="field">
            <label>Key Ingredients</label>
            <input name="ingredients" class="input" placeholder="e.g. Niacinamide 10%, Zinc PCA..." value="${esc(p ? p.ingredients : '')}">
          </div>
          <div class="field full">
            <label>How to Use</label>
            <input name="how_to_use" class="input" placeholder="e.g. Apply 3 drops morning &amp; night..." value="${esc(p ? p.how_to_use : '')}">
          </div>
          <div class="field full" style="flex-direction:row; gap:20px; flex-wrap:wrap;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input type="checkbox" name="showOnWeb" ${(!p || p.showOnWeb !== false) ? 'checked' : ''}> Show Live in Public Shop
            </label>
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input type="checkbox" name="featured" ${(p && p.featured) ? 'checked' : ''}> Featured / Top Selling Priority
            </label>
          </div>
        </div>
      </form>
    `;
    openModal(p ? 'Edit Skincare Product' : 'Upload New Skincare Product', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitProductForm()">Save Product</button>
    `, 'modal-lg');
  }

  function handleProductImageUpload(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    optimizeUploadImage(file, 900, function (compressed, kb) {
      state.prodDraftImage = compressed;
      const prev = document.getElementById('prodImgPreview');
      const urlInp = document.getElementById('prodImageUrlInput');
      if (prev) prev.src = compressed;
      if (urlInp) urlInp.value = compressed;
      toast(`Product photo optimized (${kb} KB)`, 'success');
    });
  }

  function submitProductForm() {
    const f = document.getElementById('productModalForm');
    if (!f) return;
    const fd = new FormData(f);
    if (!String(fd.get('name') || '').trim()) { toast('Product name required', 'error'); return; }
    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const primaryImg = String(fd.get('image') || state.prodDraftImage || 'assets/images/shop/prod-flatlay.jpg').trim();
    const extraImgs = String(fd.get('gallery_images') || '')
      .split(/\r?\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    const productType = String(fd.get('product_type') || 'simple') === 'variable' ? 'variable' : 'simple';
    let variants = [];
    if (productType === 'variable') {
      f.querySelectorAll('#prodVariantRows .prod-variant-row').forEach(function (row) {
        const size = String(row.querySelector('.var-size').value || '').trim();
        const price = Number(row.querySelector('.var-price').value || 0);
        const compare_price = Number(row.querySelector('.var-compare').value || 0);
        const stock = Math.max(0, Number(row.querySelector('.var-stock').value || 0));
        if (size && price > 0) variants.push({ size: size, price: price, compare_price: compare_price, stock: stock });
      });
      if (!variants.length) {
        toast('Add at least one size with a valid price', 'error');
        return;
      }
    } else if (!Number(fd.get('price') || 0)) {
      toast('Enter a valid product price', 'error');
      return;
    }

    const totalStock = productType === 'variable'
      ? variants.reduce(function (s, v) { return s + v.stock; }, 0)
      : Number(fd.get('stock') || 0);
    const displayPrice = productType === 'variable'
      ? Math.min.apply(null, variants.map(function (v) { return v.price; }))
      : Number(fd.get('price') || 0);

    const payload = {
      id: id,
      name: String(fd.get('name') || '').trim(),
      category: String(fd.get('category') || 'Skincare').trim(),
      product_type: productType,
      variants: variants,
      size: productType === 'variable' ? variants.map(function (v) { return v.size; }).join(' / ') : String(fd.get('size') || '').trim(),
      price: displayPrice,
      compare_price: productType === 'variable' ? 0 : Number(fd.get('compare_price') || 0),
      stock: totalStock,
      badge: String(fd.get('badge') || '').trim(),
      skin_type: String(fd.get('skin_type') || '').trim(),
      image: primaryImg,
      images: [primaryImg].concat(extraImgs),
      short_desc: String(fd.get('short_desc') || '').trim(),
      description: String(fd.get('description') || '').trim(),
      ingredients: String(fd.get('ingredients') || '').trim(),
      how_to_use: String(fd.get('how_to_use') || '').trim(),
      showOnWeb: f.querySelector('[name="showOnWeb"]').checked,
      featured: f.querySelector('[name="featured"]').checked,
    };
    const summaryLabel = productType === 'variable'
      ? `${variants.length} sizes, from ${fmtRs(displayPrice)}, total stock ${totalStock}`
      : `${fmtRs(displayPrice)}, Stock: ${totalStock}`;
    confirmAction({
      title: id ? 'Confirm Product Update' : 'Confirm Publish Product',
      message: `${id ? 'Save changes to' : 'Publish'} "${payload.name}" (${summaryLabel})?`,
      detail: payload.showOnWeb ? 'This product will be visible on the public Skincare Shop.' : 'This product will be saved as hidden from the public shop.',
      confirmText: id ? 'Save Product' : 'Publish Product',
    }, function () {
      const doSave = function () {
        DB.saveProduct(payload);
        closeModal();
        toast(id ? 'Product updated & synced with shop' : 'Product published to skincare shop', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Product', doSave);
      else doSave();
    });
  }

  // =========================================================================
  // 7B. ONLINE SHOP ORDERS & E-COMMERCE FULFILLMENT VIEW
  // =========================================================================
  function renderOrders() {
    const allOrders = DB.getOrders ? DB.getOrders() : [];
    const q = state.ordSearch.trim().toLowerCase();

    const todayCount = allOrders.filter(function (o) { return DB.matchesPeriod(o.date, 'Today') && o.status !== 'cancelled'; }).length;
    const weekCount = allOrders.filter(function (o) { return DB.matchesPeriod(o.date, 'ThisWeek') && o.status !== 'cancelled'; }).length;
    const monthCount = allOrders.filter(function (o) { return DB.matchesPeriod(o.date, 'ThisMonth') && o.status !== 'cancelled'; }).length;

    const pendingFulfill = allOrders.filter(function (o) { return o.status === 'pending' || o.status === 'confirmed' || o.status === 'packed'; }).length;
    const deliveredCount = allOrders.filter(function (o) { return o.status === 'delivered'; }).length;
    const paidRev = allOrders
      .filter(function (o) { return o.status !== 'cancelled'; })
      .reduce(function (s, o) { return s + Number(o.total || 0); }, 0);

    const filtered = allOrders.filter(function (o) {
      if (state.ordPeriod !== 'All' && !DB.matchesPeriod(o.date, state.ordPeriod)) return false;
      if (state.ordStatus !== 'all' && o.status !== state.ordStatus) return false;
      if (q) {
        const hay = `${o.order_number} ${o.customer_name} ${o.customer_phone} ${o.city} ${o.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort(function (a, b) {
      return `${b.date} ${b.id}`.localeCompare(`${a.date} ${a.id}`);
    });

    const periodTabs = [
      { id: 'Today', label: 'Today', count: todayCount },
      { id: 'ThisWeek', label: 'This Week', count: weekCount },
      { id: 'ThisMonth', label: 'This Month', count: monthCount },
      { id: 'All', label: 'All Orders', count: allOrders.length },
    ];

    return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Today's Shop Orders</div><div class="kpi-value">${todayCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Orders to Send</div><div class="kpi-value warning">${pendingFulfill}</div></div>
        <div class="kpi-card"><div class="kpi-label">Delivered Orders</div><div class="kpi-value success">${deliveredCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Collected Shop Revenue</div><div class="kpi-value gold">${maskAmt(paidRev)}</div></div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="segmented">
            ${periodTabs.map(function (t) {
              return `<button type="button" class="seg-btn ${state.ordPeriod === t.id ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('ordPeriod','${t.id}')">${t.label} <span class="seg-count">${t.count}</span></button>`;
            }).join('')}
          </div>
          <select class="select" onchange="AAAdmin.setSimpleFilter('ordStatus', this.value)">
            <option value="all" ${state.ordStatus === 'all' ? 'selected' : ''}>All Statuses</option>
            ${['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map(function (st) {
              return `<option value="${st}" ${state.ordStatus === st ? 'selected' : ''}>${st.charAt(0).toUpperCase() + st.slice(1)}</option>`;
            }).join('')}
          </select>
          <input type="search" class="input" placeholder="Search order #, customer, city..." value="${esc(state.ordSearch)}" oninput="AAAdmin.setSimpleFilter('ordSearch', this.value)">
        </div>
        <a href="../shop.html" target="_blank" rel="noopener" class="btn btn-secondary btn-xs">Open Public Shop &nearr;</a>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Order # &amp; Date/Time</th>
                  <th>Customer &amp; Delivery</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Order Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (o) {
                  return `
                    <tr>
                      <td class="tabular">
                        <div class="cell-primary">${esc(o.order_number)}</div>
                        <div class="cell-sub">${fmtDateTime(o.date, o.time, o.created_at)}</div>
                      </td>
                      <td>
                        <div class="cell-primary">${esc(o.customer_name)}</div>
                        <div class="cell-sub tabular">${esc(o.customer_phone)} &middot; ${esc(o.city)}</div>
                      </td>
                      <td>
                        <div>${(o.items || []).reduce(function (s, i) { return s + Number(i.quantity || 1); }, 0)} item${(o.items || []).length === 1 ? '' : 's'}</div>
                        <div class="cell-sub" style="white-space:normal; line-height:1.45;">${(o.items || []).map(function (i) { return `${esc(i.name)} ×${i.quantity}`; }).join(', ')}</div>
                      </td>
                      <td>
                        <div><strong>${esc(o.payment_method)}</strong></div>
                      </td>
                      <td class="cell-primary tabular">${maskAmt(o.total)}</td>
                      <td>
                        <select class="select" style="min-height:32px; font-size:12.5px;" onchange="AAAdmin.setOrderStatus(${o.id}, this.value)">
                          ${['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map(function (st) {
                            return `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st.charAt(0).toUpperCase() + st.slice(1)}</option>`;
                          }).join('')}
                        </select>
                      </td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          <button type="button" class="wa-remind-btn" title="Send WhatsApp status update to customer" onclick="AAAdmin.sendOrderWhatsApp(${o.id})">${WA_ICON_SVG}<span>WhatsApp</span></button>
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.viewOrderSlip(${o.id})">Slip</button>
                          <button type="button" class="btn-icon danger" title="Delete Order" onclick="AAAdmin.deleteOrder(${o.id})">${TRASH_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No shop orders in this view</h3><p>Customer orders placed on your Skincare Shop checkout appear here automatically with live stock deduction.</p></div>`}
        </div>
      </div>
    `;
  }

  function viewOrderSlip(id) {
    const o = DB.getOrderById(id);
    if (!o) return;
    const html = renderHussnainReceiptHtml({
      paymentMethod: o.payment_method === 'COD' ? 'COD' : 'Online',
      refLabel: 'Order #',
      refValue: o.order_number,
      dateText: fmtDateTime(o.date, o.time, o.created_at),
      customerLabel: 'Customer',
      customerName: o.customer_name,
      phone: o.customer_phone,
      address: `${o.address || ''}${o.city ? ', ' + o.city : ''}`,
      items: o.items || [],
      subtotal: o.subtotal,
      discount: 0,
      showShipping: true,
      shipping: o.shipping,
      total: o.total,
      thanks: 'Thank you for ordering!',
    });
    openModal(`Order Receipt · ${o.order_number}`, html, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Close</button>
      <button type="button" class="btn btn-primary" onclick="window.print()">Print Receipt</button>
    `);
  }

  // =========================================================================
  // 8. DOCTORS VIEW
  // =========================================================================
  function renderDoctors() {
    const doctors = DB.getDoctors();
    const sessions = DB.getSessions();
    const invoices = DB.getInvoices();
    const q = state.docSearch.trim().toLowerCase();

    const filtered = doctors.filter(function (d) {
      if (!q) return true;
      return `${d.name} ${d.department || ''} ${d.specialization || ''}`.toLowerCase().includes(q);
    });

    return `
      <div class="kpi-grid kpi-grid-3">
        <div class="kpi-card"><div class="kpi-label">Total Doctors</div><div class="kpi-value">${doctors.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Active Doctors</div><div class="kpi-value success">${doctors.filter(function (d) { return d.status === 'active'; }).length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Logged Sessions</div><div class="kpi-value">${sessions.length}</div></div>
      </div>

      <div class="toolbar">
        <input type="search" class="input" placeholder="Search doctor or specialization..." value="${esc(state.docSearch)}" oninput="AAAdmin.setSimpleFilter('docSearch', this.value)">
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary" onclick="AAAdmin.switchView('sessions')">&larr; Back to Sessions</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openDoctorModal()">+ Add Doctor</button>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Department &amp; Specialization</th>
                <th>Mobile</th>
                <th>Consultation Fee</th>
                <th>Sessions / Visits</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(function (d) {
                const sCount = sessions.filter(function (s) { return Number(s.doctor_id) === Number(d.id); }).length;
                let vCount = 0;
                invoices.forEach(function (inv) {
                  (inv.items || []).forEach(function (it) { if (it.type === 'doctor' && Number(it.ref_id) === Number(d.id)) vCount++; });
                });
                return `
                  <tr>
                    <td class="cell-primary">${esc(d.name)}</td>
                    <td>
                      <div>${esc(d.department || 'Dermatology')}</div>
                      <div class="cell-sub">${esc(d.specialization || '—')}</div>
                    </td>
                    <td class="tabular">${esc(d.mobile || '—')}</td>
                    <td class="cell-primary tabular">${fmtRs(d.visit_fee)}</td>
                    <td class="tabular">${sCount} sessions · ${vCount} billed</td>
                    <td>${statusBadge(d.status || 'active')}</td>
                    <td style="text-align:right;">
                      <div class="actions-cell">
                        <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openDoctorModal(${d.id})">Edit</button>
                        <button type="button" class="btn-icon danger" onclick="AAAdmin.deleteDoctor(${d.id})">${TRASH_ICON_SVG}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openDoctorModal(editId) {
    const d = editId ? DB.getDoctors().find(function (x) { return Number(x.id) === Number(editId); }) : null;
    const body = `
      <form id="doctorModalForm">
        <input type="hidden" name="id" value="${d ? d.id : ''}">
        <div class="field-grid">
          <div class="field full"><label>Doctor Name *</label><input name="name" class="input" placeholder="e.g. Dr. Maryum Qazi" value="${esc(d ? d.name : '')}" required></div>
          <div class="field"><label>Department</label><input name="department" class="input" placeholder="e.g. Dermatology &amp; Aesthetics" value="${esc(d ? (d.department || '') : '')}"></div>
          <div class="field"><label>Consultation Fee (Rs.)</label><input name="visit_fee" type="number" min="0" class="input tabular" placeholder="0" value="${d && Number(d.visit_fee || 0) > 0 ? d.visit_fee : ''}"></div>
          <div class="field full"><label>Specialization / Credentials</label><input name="specialization" class="input" placeholder="e.g. MBBS, PGDIP Clinical Dermatology" value="${esc(d ? d.specialization : '')}"></div>
          <div class="field"><label>Mobile</label><input name="mobile" type="tel" inputmode="numeric" maxlength="12" pattern="[0-9]{4}-[0-9]{7}" class="input tabular" placeholder="Mobile number" value="${esc(d ? (DB.formatPhone ? DB.formatPhone(d.mobile) : d.mobile) : '')}"></div>
          <div class="field"><label>Status</label>
            <select name="status" class="select">
              <option value="active" ${(!d || d.status === 'active') ? 'selected' : ''}>Active</option>
              <option value="inactive" ${(d && d.status === 'inactive') ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
        </div>
      </form>
    `;
    openModal(d ? 'Edit Doctor' : 'Add Doctor', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitDoctorForm()">Save Doctor</button>
    `);
  }

  function submitDoctorForm() {
    const f = document.getElementById('doctorModalForm');
    if (!f) return;
    const fd = new FormData(f);
    if (!String(fd.get('name') || '').trim()) { toast('Doctor name required', 'error'); return; }
    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const payload = {
      id: id,
      name: fd.get('name'),
      department: fd.get('department'),
      specialization: fd.get('specialization'),
      mobile: fd.get('mobile'),
      visit_fee: Number(fd.get('visit_fee') || 0),
      status: fd.get('status'),
    };
    confirmAction({
      title: id ? 'Confirm Doctor Update' : 'Confirm Add Doctor',
      message: `${id ? 'Update' : 'Add'} doctor profile for "${payload.name}" (Consultation: ${fmtRs(payload.visit_fee)})?`,
      confirmText: id ? 'Save Changes' : 'Add Doctor',
    }, function () {
      const doSave = function () {
        DB.saveDoctor(payload);
        closeModal();
        toast('Doctor saved', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Doctor', doSave);
      else doSave();
    });
  }

  // =========================================================================
  // 10. EXPENSES VIEW
  // =========================================================================
  function renderExpenses() {
    const allExp = DB.getExpenses();
    const cats = DB.getExpenseCategories();
    const q = state.expSearch.trim().toLowerCase();

    const periodExp = allExp.filter(function (e) { return matchesSmartPeriod(e.date, 'exp'); });
    const filtered = periodExp.filter(function (e) {
      if (state.expCat !== 'All' && e.category !== state.expCat) return false;
      if (q && !e.title.toLowerCase().includes(q) && !(e.category || '').toLowerCase().includes(q)) return false;
      return true;
    }).sort(function (a, b) {
      const ta = DB.extractTime24 ? DB.extractTime24(a.time, a.created_at) : (a.time || '');
      const tb = DB.extractTime24 ? DB.extractTime24(b.time, b.created_at) : (b.time || '');
      return `${b.date} ${tb || '00:00'} ${String(b.id).padStart(6, '0')}`.localeCompare(`${a.date} ${ta || '00:00'} ${String(a.id).padStart(6, '0')}`);
    });

    const total = periodExp.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    const salaries = periodExp.filter(function (e) { return e.category === 'Salary'; }).reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    const other = total - salaries;

    return `
      <div class="kpi-grid kpi-grid-3">
        <div class="kpi-card"><div class="kpi-label">Total Expenses (${esc(getSmartPeriodLabel('exp'))})</div><div class="kpi-value danger">${maskAmt(total)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Salaries</div><div class="kpi-value">${maskAmt(salaries)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Clinic Operations &amp; Supplies</div><div class="kpi-value">${maskAmt(other)}</div></div>
      </div>

      <div class="toolbar" style="margin-bottom:10px;">
        <div class="toolbar-group">
          ${renderPeriodBar('exp')}
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openExpCatsModal()">Categories</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openExpenseModal()">+ Add Expense</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <select class="select" onchange="AAAdmin.setSimpleFilter('expCat', this.value)">
            <option value="All">All Categories</option>
            ${cats.map(function (c) { return `<option value="${esc(c)}" ${state.expCat === c ? 'selected' : ''}>${esc(c)}</option>`; }).join('')}
          </select>
          <input type="search" class="input" placeholder="Search expenses..." value="${esc(state.expSearch)}" oninput="AAAdmin.setSimpleFilter('expSearch', this.value)">
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead><tr><th>Date &amp; Time</th><th>Title</th><th>Category</th><th>Amount</th><th style="text-align:right;">Actions</th></tr></thead>
              <tbody>
                ${filtered.map(function (e) {
                  return `<tr>
                    <td class="tabular">${fmtDateTime(e.date, e.time, e.created_at)}</td>
                    <td class="cell-primary">${esc(e.title)}</td>
                    <td><span class="badge badge-neutral">${esc(e.category)}</span></td>
                    <td class="cell-primary tabular">${maskAmt(e.amount)}</td>
                    <td style="text-align:right;">
                      <div class="actions-cell">
                        <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openExpenseModal(${e.id})">Edit</button>
                        <button type="button" class="btn-icon danger" onclick="AAAdmin.deleteExpense(${e.id})">${TRASH_ICON_SVG}</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No expenses recorded</h3></div>`}
        </div>
      </div>
    `;
  }

  function openExpenseModal(editId) {
    const e = editId ? DB.getExpenses().find(function (x) { return Number(x.id) === Number(editId); }) : null;
    const cats = DB.getExpenseCategories();
    const body = `
      <form id="expenseModalForm">
        <input type="hidden" name="id" value="${e ? e.id : ''}">
        <div class="field-grid">
          <div class="field full"><label>Expense Title *</label><input name="title" class="input" placeholder="e.g. Electricity Bill, Laser Consumables" value="${esc(e ? e.title : '')}" required></div>
          <div class="field"><label>Amount (Rs.) *</label><input name="amount" type="number" min="0" class="input tabular" placeholder="0" value="${e && Number(e.amount || 0) > 0 ? e.amount : ''}" required></div>
          <div class="field"><label>Category</label>
            <select name="category" class="select">
              ${cats.map(function (c) { return `<option value="${esc(c)}" ${(e && e.category === c) ? 'selected' : ''}>${esc(c)}</option>`; }).join('')}
            </select>
          </div>
          <div class="field"><label>Date</label><input name="date" type="date" class="input tabular" value="${e ? e.date : DB.todayISO()}"></div>
          <div class="field"><label>Time</label><input name="time" type="time" class="input tabular" value="${esc(e ? (e.time || (DB.extractTime24 ? DB.extractTime24('', e.created_at) : '') || (DB.nowTime24 ? DB.nowTime24() : '12:00')) : (DB.nowTime24 ? DB.nowTime24() : '12:00'))}"></div>
        </div>
      </form>
    `;
    openModal(e ? 'Edit Expense' : 'Record Clinic Expense', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitExpenseForm()">Save Expense</button>
    `);
  }

  function submitExpenseForm() {
    const f = document.getElementById('expenseModalForm');
    if (!f) return;
    const fd = new FormData(f);
    if (!String(fd.get('title') || '').trim()) { toast('Title is required', 'error'); return; }
    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const payload = {
      id: id,
      title: fd.get('title'),
      amount: Number(fd.get('amount') || 0),
      category: fd.get('category'),
      date: fd.get('date') || DB.todayISO(),
      time: fd.get('time') || (DB.nowTime24 ? DB.nowTime24() : ''),
    };
    confirmAction({
      title: id ? 'Confirm Expense Update' : 'Confirm Record Expense',
      message: `${id ? 'Update' : 'Record'} expense "${payload.title}" for ${fmtRs(payload.amount)} (${payload.category})?`,
      confirmText: id ? 'Save Changes' : 'Save Expense',
    }, function () {
      const doSave = function () {
        DB.saveExpense(payload);
        closeModal();
        toast('Expense saved', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Expense', doSave);
      else doSave();
    });
  }

  function openExpCatsModal() {
    const cats = DB.getExpenseCategories();
    openModal('Expense Categories', `
      <div class="cat-add-row">
        <input id="newCatInput" class="input" style="flex:1; min-width:0;" placeholder="Add category (e.g. Equipment)">
        <button type="button" class="btn btn-primary" onclick="AAAdmin.addExpCat()">Add</button>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        ${cats.map(function (c) {
          return `<span class="badge badge-neutral" style="padding:6px 10px; gap:8px;">${esc(c)} <button type="button" style="border:none; background:none; cursor:pointer; font-weight:700;" onclick="AAAdmin.removeExpCat('${esc(c)}')">&times;</button></span>`;
        }).join('')}
      </div>
    `, `<button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Done</button>`, 'modal-sm');
  }

  function openCategoriesModal(kind) {
    const cfg = kind === 'service'
      ? { title: 'Treatment / Service Categories', placeholder: 'Add category (e.g. Body Contouring)', hint: 'Used across Services & Treatments filters and the public menu.' }
      : kind === 'blog'
        ? { title: 'Blog Categories', placeholder: 'Add category (e.g. Acne Guides)', hint: 'Used across Blog filters and the article editor.' }
        : { title: 'Product Categories', placeholder: 'Add category (e.g. Eye Care)', hint: 'Used across Products & Shop filters, editor dropdown, and storefront.' };
    const cats = DB.getCategories ? DB.getCategories(kind) : [];

    const rowsHtml = cats.length ? cats.map(function (c, idx) {
      const count = DB.countCategoryUsage ? DB.countCategoryUsage(kind, c) : 0;
      const safeC = String(c).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
      return `
        <div class="cat-mgr-row">
          <input id="catRenameInp_${idx}" class="input cat-mgr-input" value="${esc(c)}" aria-label="Rename ${esc(c)}">
          <div class="cat-mgr-actions">
            <span class="badge badge-neutral tabular" style="white-space:nowrap;">${count} ${count === 1 ? 'item' : 'items'}</span>
            <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.renameManagedCat('${kind}', '${safeC}', 'catRenameInp_${idx}')">Save</button>
            <button type="button" class="btn-icon danger" title="Delete ${esc(c)}" onclick="AAAdmin.deleteManagedCat('${kind}', '${safeC}', ${count})">${TRASH_ICON_SVG}</button>
          </div>
        </div>
      `;
    }).join('') : `<div class="cell-sub" style="padding:12px 0;">No categories yet. Add one above.</div>`;

    openModal(cfg.title, `
      <p style="margin:0 0 12px; font-size:12.5px; color:var(--ink-muted);">${cfg.hint}</p>
      <div class="cat-add-row">
        <input id="newManagedCatInput" class="input" style="flex:1; min-width:0;" placeholder="${esc(cfg.placeholder)}">
        <button type="button" class="btn btn-primary" onclick="AAAdmin.addManagedCat('${kind}')">Add</button>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px; max-height:340px; overflow-y:auto;">
        ${rowsHtml}
      </div>
    `, `<button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Done</button>`);
    const newInp = document.getElementById('newManagedCatInput');
    if (newInp) {
      newInp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); window.AAAdmin.addManagedCat(kind); }
      });
    }
  }

  function openThermalReport() {
    const invoices = DB.getInvoices().filter(function (i) {
      return matchesSmartPeriod(i.date, 'rep');
    });
    const paidOrders = (DB.getOrders ? DB.getOrders() : []).filter(function (o) {
      return o.status !== 'cancelled' && matchesSmartPeriod(o.date, 'rep');
    });
    const expenses = DB.getExpenses().filter(function (e) {
      return matchesSmartPeriod(e.date, 'rep');
    });

    const shopNet = paidOrders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    const grossSales = invoices.reduce(function (s, i) { return s + Number(i.subtotal || i.total || 0); }, 0) + shopNet;
    const totalDiscounts = invoices.reduce(function (s, i) { return s + Number(i.item_discount || 0) + Number(i.discount || 0); }, 0);
    const netSales = invoices.reduce(function (s, i) { return s + Number(i.total || 0); }, 0) + shopNet;
    const totalExpenses = expenses.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    const netProfit = netSales - totalExpenses;

    const cashTotal = invoices.reduce(function (s, i) { return s + Number(i.cash_amount || 0); }, 0) +
      paidOrders.filter(function (o) { return o.payment_method !== 'Online'; }).reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    const onlineTotal = invoices.reduce(function (s, i) { return s + Number(i.online_amount || 0); }, 0) +
      paidOrders.filter(function (o) { return o.payment_method === 'Online'; }).reduce(function (s, o) { return s + Number(o.total || 0); }, 0);

    const servAgg = {};
    const prodAgg = {};
    let docCount = 0, docNet = 0, servNet = 0, prodNet = 0;

    invoices.forEach(function (inv) {
      (inv.items || []).forEach(function (it) {
        const net = Math.max(0, (it.price * it.quantity) - Number(it.discount || 0));
        if (it.type === 'service') {
          servNet += net;
          if (!servAgg[it.name]) servAgg[it.name] = { qty: 0, net: 0 };
          servAgg[it.name].qty += Number(it.quantity || 1);
          servAgg[it.name].net += net;
        } else if (it.type === 'product') {
          prodNet += net;
          if (!prodAgg[it.name]) prodAgg[it.name] = { qty: 0, net: 0 };
          prodAgg[it.name].qty += Number(it.quantity || 1);
          prodAgg[it.name].net += net;
        } else if (it.type === 'doctor') {
          docCount += Number(it.quantity || 1);
          docNet += net;
        }
      });
    });

    paidOrders.forEach(function (ord) {
      (ord.items || []).forEach(function (it) {
        const net = Number(it.price || 0) * Number(it.quantity || 1);
        prodNet += net;
        if (!prodAgg[it.name]) prodAgg[it.name] = { qty: 0, net: 0 };
        prodAgg[it.name].qty += Number(it.quantity || 1);
        prodAgg[it.name].net += net;
      });
    });

    const servRows = Object.entries(servAgg).sort(function (a, b) { return b[1].net - a[1].net; });
    const prodRows = Object.entries(prodAgg).sort(function (a, b) { return b[1].net - a[1].net; });
    const periodLabel = getSmartPeriodLabel('rep');
    const printedAt = fmtDateTime(DB.todayISO(), '', new Date().toISOString());
    const rs = function (n) { return 'Rs. ' + Math.round(Number(n || 0)).toLocaleString('en-PK'); };

    const html = `
      <div class="thermal-receipt">
        <div class="tr-brand">
          <div class="tr-brand-name">AESTHETIC AURA</div>
          <div class="tr-brand-sub">by Dr. Maryum Qazi</div>
          <div class="tr-brand-tag">Advance Skin &amp; Laser Clinic</div>
        </div>

        <div class="tr-meta">
          <div class="tr-row"><span class="tr-row-label">Report</span><span class="tr-row-val" style="text-transform:uppercase;">${esc(periodLabel)}</span></div>
          <div class="tr-row"><span class="tr-row-label">Printed</span><span class="tr-row-val tabular">${esc(printedAt)}</span></div>
          <div class="tr-row"><span class="tr-row-label">Bills / Orders</span><span class="tr-row-val tabular">${invoices.length} / ${paidOrders.length}</span></div>
        </div>

        <div class="tr-section-label">--- Revenue Summary ---</div>
        <div class="tr-summary-box" style="margin-top:0; border-top:none; padding-top:2px;">
          <div class="tr-sum-row"><span>Gross Sales</span><span class="tabular">${rs(grossSales)}</span></div>
          <div class="tr-sum-row with-border"><span>Discounts</span><span class="tabular">- ${rs(totalDiscounts)}</span></div>
          <div class="tr-sum-row with-border"><span><strong>Net Revenue</strong></span><span class="tabular"><strong>${rs(netSales)}</strong></span></div>
          <div class="tr-sum-row with-border"><span>Treatments Rev.</span><span class="tabular">${rs(servNet)}</span></div>
          <div class="tr-sum-row"><span>Products Rev.</span><span class="tabular">${rs(prodNet)}</span></div>
          <div class="tr-sum-row"><span>Doctor Visits (${docCount})</span><span class="tabular">${rs(docNet)}</span></div>
          <div class="tr-mixed-split" style="margin-top:6px;">
            <div class="tr-row" style="margin-bottom:1px;"><span>Cash Collected:</span><span class="tabular">${rs(cashTotal)}</span></div>
            <div class="tr-row" style="margin-bottom:0;"><span>Online Collected:</span><span class="tabular">${rs(onlineTotal)}</span></div>
          </div>
        </div>

        ${servRows.length ? `
          <div class="tr-section-label">--- Treatments Breakdown ---</div>
          <table class="tr-table">
            <thead>
              <tr>
                <th style="width:58%; text-align:left;">Treatment</th>
                <th style="width:14%; text-align:center;">Qty</th>
                <th style="width:28%; text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${servRows.map(function (entry) {
                return `<tr><td style="text-align:left;">${esc(entry[0])}</td><td class="tabular" style="text-align:center;">${entry[1].qty}</td><td class="tabular" style="text-align:right;">${rs(entry[1].net)}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        ` : ''}

        ${prodRows.length ? `
          <div class="tr-section-label">--- Products Breakdown ---</div>
          <table class="tr-table">
            <thead>
              <tr>
                <th style="width:58%; text-align:left;">Product</th>
                <th style="width:14%; text-align:center;">Qty</th>
                <th style="width:28%; text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${prodRows.map(function (entry) {
                return `<tr><td style="text-align:left;">${esc(entry[0])}</td><td class="tabular" style="text-align:center;">${entry[1].qty}</td><td class="tabular" style="text-align:right;">${rs(entry[1].net)}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        ` : ''}

        <div class="tr-summary-box">
          <div class="tr-sum-row"><span>Total Expenses (${expenses.length})</span><span class="tabular">- ${rs(totalExpenses)}</span></div>
          <div class="tr-total-line"><span>NET PROFIT</span><span class="tabular">${rs(netProfit)}</span></div>
        </div>

        <div class="tr-footer">
          <div class="tr-footer-contact">
            Contact: 0300-0140566<br>
            City Center Plaza, New City Phase 2, Wah
          </div>
          <strong>Clinic Financial Summary</strong>
          <div class="tr-footer-soft">Software by PrimeSoft - 0309-5369472</div>
        </div>
      </div>
    `;

    openModal(`80mm Report · ${periodLabel}`, html, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Close</button>
      <button type="button" class="btn btn-primary" onclick="window.print()">Print 80mm Report</button>
    `);
  }

  // =========================================================================
  // 11. FINANCIAL REPORTS VIEW
  // =========================================================================
  function renderReports() {
    const invoices = DB.getInvoices().filter(function (i) {
      return matchesSmartPeriod(i.date, 'rep');
    });
    const paidOrders = (DB.getOrders ? DB.getOrders() : []).filter(function (o) {
      return o.status !== 'cancelled' && matchesSmartPeriod(o.date, 'rep');
    });
    const expenses = DB.getExpenses().filter(function (e) {
      return matchesSmartPeriod(e.date, 'rep');
    });

    const shopNet = paidOrders.reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    const grossSales = invoices.reduce(function (s, i) { return s + Number(i.subtotal || i.total || 0); }, 0) + shopNet;
    const totalDiscounts = invoices.reduce(function (s, i) { return s + Number(i.item_discount || 0) + Number(i.discount || 0); }, 0);
    const netSales = invoices.reduce(function (s, i) { return s + Number(i.total || 0); }, 0) + shopNet;
    const totalExpenses = expenses.reduce(function (s, e) { return s + Number(e.amount || 0); }, 0);
    const netProfit = netSales - totalExpenses;

    const cashTotal = invoices.reduce(function (s, i) { return s + Number(i.cash_amount || 0); }, 0) +
      paidOrders.filter(function (o) { return o.payment_method !== 'Online'; }).reduce(function (s, o) { return s + Number(o.total || 0); }, 0);
    const onlineTotal = invoices.reduce(function (s, i) { return s + Number(i.online_amount || 0); }, 0) +
      paidOrders.filter(function (o) { return o.payment_method === 'Online'; }).reduce(function (s, o) { return s + Number(o.total || 0); }, 0);

    const servAgg = {};
    const prodAgg = {};
    let docCount = 0, docNet = 0, servNet = 0, prodNet = 0;

    invoices.forEach(function (inv) {
      (inv.items || []).forEach(function (it) {
        const net = Math.max(0, (it.price * it.quantity) - Number(it.discount || 0));
        if (it.type === 'service') {
          servNet += net;
          if (!servAgg[it.name]) servAgg[it.name] = { qty: 0, net: 0 };
          servAgg[it.name].qty += Number(it.quantity || 1);
          servAgg[it.name].net += net;
        } else if (it.type === 'product') {
          prodNet += net;
          if (!prodAgg[it.name]) prodAgg[it.name] = { qty: 0, net: 0 };
          prodAgg[it.name].qty += Number(it.quantity || 1);
          prodAgg[it.name].net += net;
        } else if (it.type === 'doctor') {
          docCount += Number(it.quantity || 1);
          docNet += net;
        }
      });
    });

    paidOrders.forEach(function (ord) {
      (ord.items || []).forEach(function (it) {
        const net = Number(it.price || 0) * Number(it.quantity || 1);
        prodNet += net;
        if (!prodAgg[it.name]) prodAgg[it.name] = { qty: 0, net: 0 };
        prodAgg[it.name].qty += Number(it.quantity || 1);
        prodAgg[it.name].net += net;
      });
    });

    const servRows = Object.entries(servAgg).sort(function (a, b) { return b[1].net - a[1].net; });
    const prodRows = Object.entries(prodAgg).sort(function (a, b) { return b[1].net - a[1].net; });

    return `
      <div class="toolbar no-print">
        <div class="toolbar-group">
          ${renderPeriodBar('rep')}
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.toggleFigures()">${state.showFigures ? 'Hide Figures' : 'Show Figures'}</button>
          <button type="button" class="btn btn-primary btn-xs" onclick="AAAdmin.openThermalReport()">Print 80mm Report</button>
        </div>
      </div>

      <div class="kpi-grid kpi-grid-5">
        <div class="kpi-card"><div class="kpi-label">Gross Sales</div><div class="kpi-value">${maskAmt(grossSales)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Discounts</div><div class="kpi-value warning">${maskAmt(totalDiscounts)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Net Revenue</div><div class="kpi-value">${maskAmt(netSales)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Expenses</div><div class="kpi-value danger">${maskAmt(totalExpenses)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Net Profit</div><div class="kpi-value ${netProfit >= 0 ? 'success' : 'danger'}">${maskAmt(netProfit)}</div></div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Services Revenue</div><div class="kpi-value">${maskAmt(servNet)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Products Revenue</div><div class="kpi-value">${maskAmt(prodNet)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Doctor Visits (${docCount})</div><div class="kpi-value">${maskAmt(docNet)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Cash vs Online</div><div class="kpi-value" style="font-size:15px;">${maskAmt(cashTotal)} / ${maskAmt(onlineTotal)}</div></div>
      </div>

      <div class="split-2">
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Services Breakdown</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Service</th><th>Qty</th><th style="text-align:right;">Net Total</th></tr></thead>
              <tbody>
                ${servRows.length ? servRows.map(function (r) {
                  return `<tr><td class="cell-primary">${esc(r[0])}</td><td class="tabular">${r[1].qty}</td><td style="text-align:right;" class="tabular">${maskAmt(r[1].net)}</td></tr>`;
                }).join('') : '<tr><td colspan="3" style="text-align:center; color:var(--ink-muted);">No service sales in this period</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Products Breakdown</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Product</th><th>Qty</th><th style="text-align:right;">Net Total</th></tr></thead>
              <tbody>
                ${prodRows.length ? prodRows.map(function (r) {
                  return `<tr><td class="cell-primary">${esc(r[0])}</td><td class="tabular">${r[1].qty}</td><td style="text-align:right;" class="tabular">${maskAmt(r[1].net)}</td></tr>`;
                }).join('') : '<tr><td colspan="3" style="text-align:center; color:var(--ink-muted);">No product sales in this period</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 11B. BLOG POSTS CMS VIEW (Upload Image, Title, Excerpt & Full Article)
  // =========================================================================
  function resolveAdminImg(imgPath) {
    if (!imgPath) return '../assets/images/clinic-care.jpg';
    if (/^(data:|https?:|\/|\.\.)/i.test(imgPath)) return imgPath;
    return '../' + imgPath;
  }

  function renderBlogs() {
    const posts = DB.getBlogs(false);
    const q = state.blogSearch.trim().toLowerCase();
    const publishedCount = posts.filter(function (p) { return p.status !== 'draft'; }).length;
    const draftCount = posts.length - publishedCount;

    const blogCatCounts = {};
    posts.forEach(function (p) {
      const k = p.category || 'Clinical Dermatology';
      blogCatCounts[k] = (blogCatCounts[k] || 0) + 1;
    });
    const rawBlogCats = (DB.getCategories ? DB.getCategories('blog') : []).slice();
    Object.keys(blogCatCounts).forEach(function (k) { if (!rawBlogCats.includes(k)) rawBlogCats.push(k); });
    rawBlogCats.sort(function (a, b) { return (blogCatCounts[b] || 0) - (blogCatCounts[a] || 0) || a.localeCompare(b); });
    const blogCats = ['All'].concat(rawBlogCats);

    const filtered = posts.filter(function (p) {
      if (state.blogStatus !== 'all' && (p.status || 'published') !== state.blogStatus) return false;
      if (state.blogCat !== 'All' && (p.category || '') !== state.blogCat) return false;
      if (q && !p.title.toLowerCase().includes(q) && !(p.category || '').toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <div class="kpi-grid kpi-grid-3">
        <div class="kpi-card"><div class="kpi-label">Total Blog Articles</div><div class="kpi-value">${posts.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Published on Website</div><div class="kpi-value success">${publishedCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Drafts</div><div class="kpi-value warning">${draftCount}</div></div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="segmented">
            <button type="button" class="seg-btn ${state.blogStatus === 'all' ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('blogStatus','all')">All (${posts.length})</button>
            <button type="button" class="seg-btn ${state.blogStatus === 'published' ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('blogStatus','published')">Published (${publishedCount})</button>
            <button type="button" class="seg-btn ${state.blogStatus === 'draft' ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('blogStatus','draft')">Drafts (${draftCount})</button>
          </div>
          <select class="select" onchange="AAAdmin.setSimpleFilter('blogCat', this.value)">
            ${blogCats.map(function (c) {
              const label = c === 'All' ? `All Categories (${posts.length})` : `${c} (${blogCatCounts[c] || 0})`;
              return `<option value="${esc(c)}" ${state.blogCat === c ? 'selected' : ''}>${esc(label)}</option>`;
            }).join('')}
          </select>
          <input type="search" class="input" placeholder="Search title or category..." value="${esc(state.blogSearch)}" oninput="AAAdmin.setSimpleFilter('blogSearch', this.value)">
        </div>
        <div class="toolbar-group">
          <a href="../blog.html" target="_blank" rel="noopener" class="btn btn-secondary btn-xs">View Public Blog &nearr;</a>
          <button type="button" class="btn btn-secondary" onclick="AAAdmin.openCategoriesModal('blog')">Categories</button>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openBlogModal()">+ Add Blog Post</button>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Category</th>
                  <th>Date &amp; Length</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (p) {
                  const words = String(p.content || '').trim().split(/\s+/).filter(Boolean).length;
                  const isPub = p.status !== 'draft';
                  return `
                    <tr>
                      <td>
                        <div style="display:flex; align-items:center; gap:12px;">
                          <img src="${esc(resolveAdminImg(p.image))}" alt="" class="blog-list-thumb">
                          <div>
                            <div class="cell-primary">${esc(p.title)}</div>
                            <div class="cell-sub">${esc((p.excerpt || '').slice(0, 86))}${(p.excerpt || '').length > 86 ? '…' : ''}</div>
                          </div>
                        </div>
                      </td>
                      <td><span class="badge badge-gold">${esc(p.category || 'Dermatology')}</span></td>
                      <td class="tabular">
                        <div class="cell-primary">${fmtDate(p.date)}</div>
                        <div class="cell-sub">${words} words · ${esc(p.readTime || '3 min read')}</div>
                      </td>
                      <td><span class="badge ${isPub ? 'badge-success' : 'badge-warning'}">${isPub ? 'Published' : 'Draft'}</span></td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          <a href="../blog-post.html?slug=${encodeURIComponent(p.slug)}" target="_blank" rel="noopener" class="btn btn-secondary btn-xs">View</a>
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.toggleBlogStatus(${p.id})">${isPub ? 'Unpublish' : 'Publish'}</button>
                          <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.openBlogModal(${p.id})">Edit</button>
                          <button type="button" class="btn-icon danger" title="Delete" onclick="AAAdmin.deleteBlog(${p.id})">${TRASH_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No blog posts found</h3><p>Click + Add Blog Post to publish an article to the clinic website.</p></div>`}
        </div>
      </div>
    `;
  }

  function openBlogModal(editId) {
    const p = editId ? DB.getBlogs(false).find(function (x) { return Number(x.id) === Number(editId); }) : null;
    state.blogDraftImage = p ? (p.image || 'assets/images/clinic-care.jpg') : 'assets/images/clinic-care.jpg';
    const wordCount = p ? String(p.content || '').trim().split(/\s+/).filter(Boolean).length : 0;

    const body = `
      <form id="blogModalForm">
        <input type="hidden" name="id" value="${p ? p.id : ''}">
        <div class="field-grid">
          <div class="field full">
            <label>Blog Post Title *</label>
            <input name="title" class="input" placeholder="e.g. How to Prepare Your Skin for Q-Switch Laser Toning" value="${esc(p ? p.title : '')}" required>
          </div>
          <div class="field">
            <label>Category</label>
            <select name="category" class="select">
              ${(DB.getCategories ? DB.getCategories('blog') : ['Clinical Dermatology', 'Laser Treatments', 'Facials & Glow', 'Skin & Hair Restoration', 'Barrier & Skincare', 'Injectables']).map(function (c) {
                return `<option value="${esc(c)}" ${(p ? p.category : 'Clinical Dermatology') === c ? 'selected' : ''}>${esc(c)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field">
            <label>Author</label>
            <input name="author" class="input" placeholder="e.g. Dr. Maryum Qazi" value="${esc(p ? (p.author || '') : '')}">
          </div>
          <div class="field">
            <label>Publish Date</label>
            <input name="date" type="date" class="input tabular" value="${p ? p.date : DB.todayISO()}">
          </div>
          <div class="field">
            <label>Status</label>
            <select name="status" class="select">
              <option value="published" ${(!p || p.status !== 'draft') ? 'selected' : ''}>Published (Live on Website)</option>
              <option value="draft" ${(p && p.status === 'draft') ? 'selected' : ''}>Draft (Hidden)</option>
            </select>
          </div>

          <div class="field full">
            <label>Cover Image (Upload Photo or Choose Clinic Image)</label>
            <div class="blog-upload-box">
              <img id="blogImgPreview" src="${esc(resolveAdminImg(state.blogDraftImage))}" alt="Cover preview" class="blog-upload-thumb">
              <div class="upload-controls-col">
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <label class="btn btn-primary btn-xs" style="cursor:pointer;">
                    Upload Image File
                    <input type="file" accept="image/*" style="display:none;" onchange="AAAdmin.handleBlogImageUpload(this)">
                  </label>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setBlogPresetImg('assets/images/clinic-hero.jpg')">Reception</button>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setBlogPresetImg('assets/images/clinic-suite.jpg')">Laser Suite</button>
                  <button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setBlogPresetImg('assets/images/clinic-care.jpg')">Skincare Desk</button>
                </div>
                <input id="blogImageUrlInput" name="image" class="input" style="font-size:12.5px;" placeholder="Or paste image URL / path" value="${esc(state.blogDraftImage)}" oninput="AAAdmin.previewBlogUrl(this.value)">
              </div>
            </div>
          </div>

          <div class="field full">
            <label>Short Description / Excerpt *</label>
            <textarea name="excerpt" class="textarea" style="min-height:68px;" placeholder="2-sentence summary shown on the Blog listing page...">${esc(p ? p.excerpt : '')}</textarea>
          </div>

          <div class="field full">
            <label style="display:flex; justify-content:space-between; align-items:center;">
              <span>Full Article Content * <span class="cell-sub">(Tip: start a line with ## for section headings)</span></span>
              <span id="blogWordCounter" class="cell-sub tabular">${wordCount} words</span>
            </label>
            <textarea name="content" class="textarea" style="min-height:220px;" placeholder="Write your full dermatology article here..." oninput="AAAdmin.updateBlogWordCount(this.value)">${esc(p ? p.content : '')}</textarea>
          </div>
        </div>
      </form>
    `;

    openModal(p ? 'Edit Blog Post' : 'Publish New Blog Post', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitBlogForm()">Save &amp; Publish</button>
    `, 'modal-lg');
  }

  function handleBlogImageUpload(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    optimizeUploadImage(file, 1100, function (compressed, kb) {
      state.blogDraftImage = compressed;
      const prev = document.getElementById('blogImgPreview');
      const urlInp = document.getElementById('blogImageUrlInput');
      if (prev) prev.src = compressed;
      if (urlInp) urlInp.value = compressed;
      toast(`Cover image optimized (${kb} KB)`, 'success');
    });
  }

  function submitBlogForm() {
    const f = document.getElementById('blogModalForm');
    if (!f) return;
    const fd = new FormData(f);
    const title = String(fd.get('title') || '').trim();
    const content = String(fd.get('content') || '').trim();
    if (!title) { toast('Blog title is required', 'error'); return; }
    if (!content) { toast('Article content is required', 'error'); return; }

    const id = fd.get('id') ? Number(fd.get('id')) : null;
    const payload = {
      id: id,
      title: title,
      category: fd.get('category'),
      author: fd.get('author') || 'Dr. Maryum Qazi',
      date: fd.get('date') || DB.todayISO(),
      status: fd.get('status') || 'published',
      image: String(fd.get('image') || state.blogDraftImage || 'assets/images/clinic-care.jpg').trim(),
      excerpt: String(fd.get('excerpt') || '').trim(),
      content: content,
    };

    confirmAction({
      title: id ? 'Confirm Blog Update' : 'Confirm Publish Blog Post',
      message: `${id ? 'Save changes to' : 'Publish'} blog article "${payload.title}" (${payload.status})?`,
      confirmText: id ? 'Save Article' : 'Publish Article',
    }, function () {
      const doSave = function () {
        DB.saveBlog(payload);
        closeModal();
        toast(id ? 'Blog post updated' : 'Blog post published to website', 'success');
        render();
      };
      if (id) requireActionPassword('Edit Blog Post', doSave);
      else doSave();
    });
  }

  // =========================================================================
  // 11B. PATIENT & CUSTOMER REVIEWS MANAGEMENT
  // =========================================================================
  function renderReviews() {
    const reviews = DB.getReviews ? DB.getReviews(false) : [];
    const approvedCount = reviews.filter(function (r) { return r.status === 'approved'; }).length;
    const pendingCount = reviews.filter(function (r) { return r.status === 'pending'; }).length;
    const avgRating = reviews.length
      ? (reviews.reduce(function (s, r) { return s + Number(r.rating || 5); }, 0) / reviews.length).toFixed(1)
      : '—';
    const q = state.revSearch.trim().toLowerCase();

    const filtered = reviews.filter(function (r) {
      if (state.revStatus !== 'all' && (r.status || 'approved') !== state.revStatus) return false;
      if (state.revType !== 'all' && (r.type || 'service') !== state.revType) return false;
      if (q) {
        const hay = `${r.name || ''} ${r.target || ''} ${r.comment || ''} ${r.email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Total Reviews</div><div class="kpi-value">${reviews.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Average Rating</div><div class="kpi-value gold">${avgRating} ★</div></div>
        <div class="kpi-card"><div class="kpi-label">Approved (Live)</div><div class="kpi-value success">${approvedCount}</div></div>
        <div class="kpi-card"><div class="kpi-label">Pending Approval</div><div class="kpi-value warning">${pendingCount}</div></div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <div class="segmented">
            <button type="button" class="seg-btn ${state.revStatus === 'all' ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('revStatus','all')">All (${reviews.length})</button>
            <button type="button" class="seg-btn ${state.revStatus === 'approved' ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('revStatus','approved')">Approved (${approvedCount})</button>
            <button type="button" class="seg-btn ${state.revStatus === 'pending' ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('revStatus','pending')">Pending (${pendingCount})</button>
            <button type="button" class="seg-btn ${state.revStatus === 'hidden' ? 'active' : ''}" onclick="AAAdmin.setSimpleFilter('revStatus','hidden')">Hidden</button>
          </div>
          <select class="select" onchange="AAAdmin.setSimpleFilter('revType', this.value)">
            <option value="all" ${state.revType === 'all' ? 'selected' : ''}>All Types</option>
            <option value="service" ${state.revType === 'service' ? 'selected' : ''}>Clinic Treatments</option>
            <option value="product" ${state.revType === 'product' ? 'selected' : ''}>Skincare Products</option>
          </select>
          <input type="search" class="input" placeholder="Search reviews..." value="${esc(state.revSearch)}" oninput="AAAdmin.setSimpleFilter('revSearch', this.value)">
        </div>
        <div class="toolbar-group">
          <span class="cell-sub" style="margin-right:4px;">Private — Admin Only</span>
          <button type="button" class="btn btn-primary" onclick="AAAdmin.openReviewModal()">+ Add Review</button>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          ${filtered.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Reviewer</th>
                  <th>Type / Target</th>
                  <th>Rating</th>
                  <th>Review Comment</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map(function (r) {
                  const stars = '★'.repeat(Math.max(1, Math.min(5, Number(r.rating || 5)))) + '☆'.repeat(5 - Math.max(1, Math.min(5, Number(r.rating || 5))));
                  const st = r.status || 'approved';
                  const stBadge = st === 'approved' ? 'badge-success' : (st === 'pending' ? 'badge-warning' : 'badge-neutral');
                  return `
                    <tr>
                      <td>
                        <div class="cell-primary">${esc(r.name)}</div>
                        <div class="cell-sub">${esc(r.email || 'Verified patient')}</div>
                      </td>
                      <td>
                        <span class="badge ${r.type === 'product' ? 'badge-success' : 'badge-info'}">${r.type === 'product' ? 'Product' : 'Service'}</span>
                        <div class="cell-sub" style="margin-top:4px;">${esc(r.target || '—')}</div>
                      </td>
                      <td style="color:#B89242; font-weight:700; letter-spacing:1px; white-space:nowrap;">${stars}</td>
                      <td style="max-width:340px;">${esc(r.comment || '—')}</td>
                      <td class="tabular">${fmtDate(r.date)}</td>
                      <td><span class="badge ${stBadge}">${esc(st.charAt(0).toUpperCase() + st.slice(1))}</span></td>
                      <td style="text-align:right;">
                        <div class="actions-cell">
                          ${st !== 'approved' ? `<button type="button" class="btn btn-success btn-xs" onclick="AAAdmin.setReviewStatus(${r.id}, 'approved')">Approve</button>` : ''}
                          ${st === 'approved' ? `<button type="button" class="btn btn-secondary btn-xs" onclick="AAAdmin.setReviewStatus(${r.id}, 'hidden')">Hide</button>` : ''}
                          <button type="button" class="btn-icon danger" title="Delete" onclick="AAAdmin.deleteReview(${r.id})">${TRASH_ICON_SVG}</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          ` : `<div class="empty-state"><h3>No reviews match these filters</h3><p>Customer reviews submitted from the website appear here instantly.</p></div>`}
        </div>
      </div>
    `;
  }

  function openReviewModal() {
    const services = DB.getServices();
    const products = DB.getProducts(false);
    const body = `
      <form id="reviewModalForm">
        <div class="field-grid">
          <div class="field">
            <label>Reviewer Name *</label>
            <input name="name" class="input" placeholder="e.g. Sana Tariq" required>
          </div>
          <div class="field">
            <label>Email (Optional)</label>
            <input name="email" type="email" class="input" placeholder="name@email.com">
          </div>
          <div class="field">
            <label>Review Type</label>
            <select name="type" class="select">
              <option value="service">Clinic Treatment / Visit</option>
              <option value="product">Skincare Product</option>
            </select>
          </div>
          <div class="field">
            <label>Rating</label>
            <select name="rating" class="select">
              <option value="5" selected>5 Stars — Excellent</option>
              <option value="4">4 Stars — Very Good</option>
              <option value="3">3 Stars — Good</option>
              <option value="2">2 Stars — Fair</option>
              <option value="1">1 Star — Poor</option>
            </select>
          </div>
          <div class="field full">
            <label>Treatment or Product Name *</label>
            <select name="target" class="select" required>
              <option value="">Select treatment or product...</option>
              <optgroup label="Clinic Treatments">
                ${services.map(function (s) { return `<option value="${esc(s.name)}">${esc(s.name)}</option>`; }).join('')}
              </optgroup>
              <optgroup label="Skincare Products">
                ${products.map(function (p) { return `<option value="${esc(p.name)}">${esc(p.name)}</option>`; }).join('')}
              </optgroup>
            </select>
          </div>
          <div class="field">
            <label>Status</label>
            <select name="status" class="select">
              <option value="approved" selected>Approved (Show on Website)</option>
              <option value="pending">Pending</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
          <div class="field full">
            <label>Review Comment *</label>
            <textarea name="comment" class="textarea" placeholder="Write the verified patient/customer feedback..." required></textarea>
          </div>
        </div>
      </form>
    `;
    openModal('Add Verified Review', body, `
      <button type="button" class="btn btn-secondary" onclick="AAAdmin.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="AAAdmin.submitReviewForm()">Save Review</button>
    `);
  }

  function submitReviewForm() {
    const f = document.getElementById('reviewModalForm');
    if (!f) return;
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    const target = String(fd.get('target') || '').trim();
    const comment = String(fd.get('comment') || '').trim();
    if (!name || !target || !comment) {
      toast('Reviewer name, item, and comment are required', 'error');
      return;
    }
    confirmAction({
      title: 'Confirm Add Review',
      message: `Add ${fd.get('rating')}-star review from "${name}" for "${target}"?`,
      confirmText: 'Save Review',
    }, function () {
      DB.addReview({
        name: name,
        email: String(fd.get('email') || '').trim(),
        type: fd.get('type') === 'product' ? 'product' : 'service',
        target: target,
        rating: Number(fd.get('rating') || 5),
        comment: comment,
        status: fd.get('status') || 'approved',
      });
      closeModal();
      toast('Review added successfully', 'success');
      render();
    });
  }

  // =========================================================================
  // 12. SIMPLIFIED STORE, DELIVERY & SECURITY SETTINGS VIEW
  // =========================================================================
  function renderSettings() {
    const s = DB.getSettings();
    const hasActionPass = Boolean((s.action_password || '').trim());
    const heroStyle = s.hero_style === 'classic' ? 'classic' : 'exploded';
    const rawBg = s.hero_bg_image;
    const heroBgMode = (rawBg === 'desktop' || rawBg === 'mobile' || rawBg === 'none' || rawBg === 'all')
      ? rawBg
      : (rawBg === false ? 'none' : 'all');
    const heroBgDesc = {
      all: 'Studio portrait is visible behind the hero gradient on both desktop and mobile.',
      desktop: 'Studio portrait is shown on desktop only (mobile shows pure gradient).',
      mobile: 'Studio portrait is shown on mobile only (desktop shows pure gradient).',
      none: 'Portrait is hidden everywhere — showing pure gradient background only.',
    }[heroBgMode];

    return `
      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-header" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <h2 class="panel-title">Homepage Hero Style</h2>
            <span class="badge ${heroStyle === 'exploded' ? 'badge-gold' : 'badge-info'}">${heroStyle === 'exploded' ? 'Animated Exploded Hero (Default)' : 'Classic Panel Hero'}</span>
          </div>
          <a href="../index.html?hero=${heroStyle}&herobg=${heroBgMode}" target="_blank" rel="noopener" class="btn btn-secondary btn-xs">Preview Homepage &#8599;</a>
        </div>
        <div class="panel-body">
          <p class="cell-sub" style="margin:0 0 14px;">Choose which hero banner visitors see on desktop, tablet, and mobile. Animated Exploded Hero is now the default for all new devices. Note: changes made here currently save in this browser only — connect Supabase cloud sync below to push admin toggles to other devices automatically.</p>
          <div class="hero-style-grid" role="radiogroup" aria-label="Homepage hero style">
            <button type="button" class="hero-style-card ${heroStyle === 'exploded' ? 'active' : ''}" role="radio" aria-checked="${heroStyle === 'exploded' ? 'true' : 'false'}" onclick="AAAdmin.setHeroStyle('exploded')">
              <div class="hero-style-card-top">
                <strong>Animated Exploded Hero (Default)</strong>
                <span class="hero-style-pill">${heroStyle === 'exploded' ? 'Active' : 'Select'}</span>
              </div>
              <p>Scroll-driven Spotless Glow Serum breakdown with floating ingredient notes and quick order bar.</p>
            </button>
            <button type="button" class="hero-style-card ${heroStyle === 'classic' ? 'active' : ''}" role="radio" aria-checked="${heroStyle === 'classic' ? 'true' : 'false'}" onclick="AAAdmin.setHeroStyle('classic')">
              <div class="hero-style-card-top">
                <strong>Classic Panel Hero</strong>
                <span class="hero-style-pill">${heroStyle === 'classic' ? 'Active' : 'Select'}</span>
              </div>
              <p>Products &amp; Treatments panel-wipe showcase with quick slide navigation.</p>
            </button>
          </div>
          <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border); display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
            <div>
              <strong style="display:block; font-size:13.5px; color:var(--ink-navy);">Hero Background Image</strong>
              <span class="cell-sub">${heroBgDesc}</span>
            </div>
            <div class="segmented" role="radiogroup" aria-label="Hero background image visibility">
              <button type="button" class="seg-btn ${heroBgMode === 'all' ? 'active' : ''}" onclick="AAAdmin.setHeroBgMode('all')">Show All</button>
              <button type="button" class="seg-btn ${heroBgMode === 'desktop' ? 'active' : ''}" onclick="AAAdmin.setHeroBgMode('desktop')">Desktop Only</button>
              <button type="button" class="seg-btn ${heroBgMode === 'mobile' ? 'active' : ''}" onclick="AAAdmin.setHeroBgMode('mobile')">Mobile Only</button>
              <button type="button" class="seg-btn ${heroBgMode === 'none' ? 'active' : ''}" onclick="AAAdmin.setHeroBgMode('none')">Hide All</button>
            </div>
          </div>
        </div>
      </div>

      <div class="split-2">
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Delivery, Checkout &amp; Booking Settings</h2></div>
          <div class="panel-body">
            <form id="clinicProfileForm" onsubmit="AAAdmin.saveClinicProfile(event)">
              <div class="field-grid">
                <div class="field">
                  <label>Standard Delivery Fee (Rs.)</label>
                  <input name="shipping_fee" type="number" min="0" class="input tabular" placeholder="0" value="${Number(s.shipping_fee || 0) > 0 ? Number(s.shipping_fee) : ''}">
                </div>
                <div class="field">
                  <label>Free Delivery Above (Rs.)</label>
                  <input name="free_shipping_threshold" type="number" min="0" class="input tabular" placeholder="0" value="${Number(s.free_shipping_threshold || 0) > 0 ? Number(s.free_shipping_threshold) : ''}">
                </div>
                <div class="field full">
                  <label>Bank / Transfer Account Title</label>
                  <input name="bank_account_title" class="input" value="${esc(s.bank_account_title || 'Aesthetic Aura Clinic — Dr. Maryum Qazi')}">
                </div>
                <div class="field full">
                  <label>JazzCash / Easypaisa / IBFT / Raast Details</label>
                  <input name="bank_wallet" class="input" value="${esc(s.bank_wallet || '')}" placeholder="e.g. 0300 0140566 (JazzCash / Easypaisa / Raast)">
                </div>
                <div class="field full">
                  <label>Online Booking Banner Notice (Optional)</label>
                  <input name="booking_notice" class="input" value="${esc(s.booking_notice || '')}" placeholder="e.g. Friday timings 2 PM – 8 PM">
                </div>
                <div class="field full">
                  <label>WhatsApp Visit Reminder Template <span class="cell-sub">({patient}, {service}, {date}, {time}, {address})</span></label>
                  <textarea name="reminder_template" class="textarea" style="min-height:80px;">${esc(s.reminder_template || '')}</textarea>
                </div>
                <div class="field full">
                  <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                    <input type="checkbox" name="booking_enabled" ${s.booking_enabled !== false ? 'checked' : ''}> Accept Online Patient Bookings on Public Website
                  </label>
                </div>
              </div>
              <div style="margin-top:16px;">
                <button type="submit" class="btn btn-primary">Save Settings</button>
              </div>
            </form>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Security &amp; Password Reset</h2></div>
          <div class="panel-body">
            <form onsubmit="AAAdmin.updateAdminPassword(event)" style="margin-bottom:22px; padding-bottom:18px; border-bottom:1px solid var(--border);">
              <strong style="display:block; font-size:13.5px; color:var(--ink-primary); margin-bottom:10px;">Change Admin Login Password</strong>
              <div class="field" style="margin-bottom:10px;">
                <label>Current Password *</label>
                <input id="curAdminLoginPass" type="password" class="input" placeholder="Enter current password" autocomplete="current-password" required>
              </div>
              <div class="field-grid" style="margin-bottom:12px;">
                <div class="field">
                  <label>New Password *</label>
                  <input id="newAdminLoginPass" type="password" class="input" placeholder="Min. 6 characters" autocomplete="new-password" required>
                </div>
                <div class="field">
                  <label>Confirm New Password *</label>
                  <input id="confirmAdminLoginPass" type="password" class="input" placeholder="Repeat new password" autocomplete="new-password" required>
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-xs">Update Login Password</button>
            </form>

            <form onsubmit="AAAdmin.updateActionPassword(event)">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <strong style="font-size:13.5px; color:var(--ink-primary);">Sensitive Action Password</strong>
                <span class="badge ${hasActionPass ? 'badge-success' : 'badge-neutral'}">${hasActionPass ? 'Enabled' : 'Not Set'}</span>
              </div>
              <p class="cell-sub" style="margin:0 0 10px;">Optional extra PIN required before deleting or editing sensitive records. Enter your current login password to verify changes.</p>
              <div class="field" style="margin-bottom:10px;">
                <label>Current Login Password *</label>
                <input id="actCurLoginPass" type="password" class="input" placeholder="Verify current admin password" required>
              </div>
              <div class="field-grid" style="margin-bottom:12px;">
                <div class="field"><label>New Action Password</label><input id="actPass1" type="password" class="input" placeholder="PIN or password"></div>
                <div class="field"><label>Confirm Password</label><input id="actPass2" type="password" class="input" placeholder="Repeat password"></div>
              </div>
              <div class="toolbar-group">
                <button type="submit" class="btn btn-primary btn-xs">${hasActionPass ? 'Update Action Password' : 'Enable Action Password'}</button>
                ${hasActionPass ? `<button type="button" class="btn btn-danger btn-xs" onclick="AAAdmin.removeActionPassword()">Remove</button>` : ''}
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // MAIN RENDER DISPATCHER
  // =========================================================================
  function render() {
    updateSidebarBadges();
    const ws = document.getElementById('adminWorkspace');
    if (!ws) return;

    const views = {
      dashboard: renderDashboard,
      appointments: renderAppointments,
      patients: renderPatients,
      sessions: renderSessions,
      sales: renderSales,
      billing: renderSales,
      orders: renderSales,
      services: renderServices,
      products: renderProducts,
      doctors: renderDoctors,
      blogs: renderBlogs,
      reviews: renderReviews,
      expenses: renderExpenses,
      reports: renderReports,
      settings: renderSettings,
    };

    const fn = views[state.view] || renderDashboard;

    // Preserve active search/input focus & caret across full workspace re-renders
    const activeEl = document.activeElement;
    let focusSnap = null;
    if (activeEl && ws.contains(activeEl) && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
      const selector = activeEl.id
        ? '#' + CSS.escape(activeEl.id)
        : (activeEl.name
          ? `${activeEl.tagName.toLowerCase()}[name="${activeEl.name.replace(/"/g, '\\"')}"]`
          : (activeEl.placeholder
            ? `${activeEl.tagName.toLowerCase()}[placeholder="${activeEl.placeholder.replace(/"/g, '\\"')}"]`
            : null));
      focusSnap = {
        selector: selector,
        index: selector ? Array.from(ws.querySelectorAll(selector)).indexOf(activeEl) : -1,
        start: typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null,
        end: typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null,
      };
    }

    ws.innerHTML = fn();
    injectTableRowNumbers(ws);
    enhanceSearchableSelects(ws);

    if (focusSnap && focusSnap.selector) {
      const candidates = ws.querySelectorAll(focusSnap.selector);
      const restored = candidates[focusSnap.index >= 0 ? focusSnap.index : 0];
      if (restored && typeof restored.focus === 'function') {
        restored.focus({ preventScroll: true });
        if (focusSnap.start !== null && typeof restored.setSelectionRange === 'function') {
          try { restored.setSelectionRange(focusSnap.start, focusSnap.end); } catch (e) {}
        }
      }
    }
  }

  // Automatically add a crisp "#" numbering column to every data table in Admin
  function injectTableRowNumbers(root) {
    if (!root) return;
    root.querySelectorAll('table.data-table').forEach(function (table) {
      const headRow = table.querySelector('thead tr');
      if (!headRow) return;
      const firstTh = headRow.querySelector('th');
      if (firstTh && firstTh.textContent.trim() === '#') return;

      const th = document.createElement('th');
      th.className = 'col-row-num';
      th.textContent = '#';
      headRow.insertBefore(th, headRow.firstChild);

      const rows = table.querySelectorAll('tbody tr');
      let num = 0;
      rows.forEach(function (tr) {
        const onlyCell = tr.children.length === 1 ? tr.children[0] : null;
        if (onlyCell && onlyCell.hasAttribute('colspan')) {
          onlyCell.setAttribute('colspan', String(Number(onlyCell.getAttribute('colspan') || 1) + 1));
          return;
        }
        num += 1;
        const td = document.createElement('td');
        td.className = 'col-row-num tabular';
        td.textContent = String(num);
        tr.insertBefore(td, tr.firstChild);
      });
    });
  }

  // =========================================================================
  // PUBLIC CONTROLLER ACTIONS
  // =========================================================================
  window.AAAdmin = {
    switchView: switchView,
    closeModal: closeModal,
    toggleFigures: function () { state.showFigures = !state.showFigures; render(); },
    setDashPeriod: function (p) { state.dashPeriod = p; render(); },
    setSmartMode: function (key, mode) {
      const slot = getPeriodSlot(key);
      slot.mode = mode;
      render();
    },
    setSmartField: function (key, field, val) {
      const slot = getPeriodSlot(key);
      slot[field] = val;
      render();
    },
    stepSmartPeriod: function (key, delta) {
      const slot = getPeriodSlot(key);
      if (slot.mode === 'Daily') {
        const parts = String(slot.date || _todayStr).split('-').map(Number);
        const d = new Date(parts[0], (parts[1] || 1) - 1, (parts[2] || 1) + delta);
        slot.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      } else if (slot.mode === 'Monthly') {
        let m = Number(slot.month) + delta;
        let y = Number(slot.year);
        if (m < 1) { m = 12; y -= 1; }
        if (m > 12) { m = 1; y += 1; }
        slot.month = m;
        slot.year = y;
      } else if (slot.mode === 'Annual') {
        slot.year = Number(slot.year) + delta;
      }
      render();
    },
    resetSmartToday: function (key) {
      const slot = getPeriodSlot(key);
      slot.date = _todayStr;
      slot.month = _curMonth;
      slot.year = _curYear;
      render();
    },
    setDashCustom: function (k, v) {
      if (!v) return;
      state.dashCustom[k] = v;
      if (state.dashCustom.start && state.dashCustom.end && state.dashCustom.start > state.dashCustom.end) {
        if (k === 'start') state.dashCustom.end = v;
        else state.dashCustom.start = v;
      }
      render();
    },
    setAppFilter: function (k, v) { state[k] = v; render(); },
    setPatFilter: function (k, v) { state[k] = v; render(); },
    setSessFilter: function (k, v) { state[k] = v; render(); },
    setBillFilter: function (k, v) { state[k] = v; render(); },
    setSalesFilter: function (k, v) { state[k] = v; render(); },
    setSalesCustom: function (k, v) { state.salesCustom[k] = v; render(); },
    toggleSoundAlerts: toggleSoundAlerts,
    setBillCustom: function (k, v) { state.billCustom[k] = v; render(); },
    setRepCustom: function (k, v) { state.repCustom[k] = v; render(); },
    setSimpleFilter: function (k, v) { state[k] = v; render(); },

    openAppointmentModal: openAppointmentModal,
    submitAppointmentForm: submitAppointmentForm,
    sendWhatsAppReminder: function (id) {
      const app = DB.getAppointments().find(function (a) { return Number(a.id) === Number(id); });
      if (!app) return;
      confirmAction({
        title: 'Confirm WhatsApp Reminder',
        message: `Send visit reminder via WhatsApp to ${app.patient_name} (${app.patient_phone})?`,
        detail: `${app.service_name || app.reason || 'Consultation'} on ${fmtDate(app.date)} at ${fmtTime(app.time)}`,
        confirmText: 'Open WhatsApp',
      }, function () {
        const url = DB.buildReminderWhatsAppUrl(app);
        DB.markAppointmentReminded(id);
        window.open(url, '_blank', 'noopener');
        toast(`WhatsApp visit reminder opened for ${app.patient_name}`, 'success');
        render();
      });
    },
    setAppStatus: function (id, status) {
      const app = DB.getAppointments().find(function (a) { return Number(a.id) === Number(id); });
      const label = app ? `${app.patient_name}'s appointment` : `Appointment #${id}`;
      confirmAction({
        title: 'Confirm Status Change',
        message: `Change ${label} status to "${status}"?`,
        confirmText: 'Update Status',
        danger: status === 'cancelled',
      }, function () {
        DB.updateAppointmentStatus(id, status);
        toast(`Appointment marked ${status}`, 'success');
        render();
      }, function () { render(); });
    },
    deleteAppointment: function (id) {
      const app = DB.getAppointments().find(function (a) { return Number(a.id) === Number(id); });
      confirmAction({
        title: 'Confirm Delete Appointment',
        message: `Permanently delete ${app ? app.patient_name + "'s" : 'this'} appointment?`,
        detail: 'This record cannot be recovered once deleted.',
        confirmText: 'Delete Permanently',
        danger: true,
      }, function () {
        requireActionPassword('Delete Appointment', function () {
          DB.deleteAppointment(id);
          toast('Appointment deleted');
          render();
        });
      });
    },
    billFromAppointment: function (id) {
      const a = DB.getAppointments().find(function (x) { return Number(x.id) === Number(id); });
      if (!a) return;
      switchView('billing');
      openInvoiceModal(a.patient_id, a.service_name);
    },

    viewPatient: function (id) {
      state.selectedPatientId = id;
      state.patientProfileTab = 'sessions';
      render();
    },
    setPatientTab: function (tab) { state.patientProfileTab = tab; render(); },
    openPatientModal: openPatientModal,
    submitPatientForm: submitPatientForm,
    sendCustomerWhatsApp: function (phone, name) {
      const waNum = DB.toWhatsAppPhone(phone);
      const msg = `Assalam-o-Alaikum ${name || ''}, this is Aesthetic Aura Skin & Laser Clinic (Wah Cantt). How may we assist you today?`;
      confirmAction({
        title: 'Confirm WhatsApp Message',
        message: `Open WhatsApp chat with ${name || 'customer'} (${phone})?`,
        confirmText: 'Open WhatsApp',
      }, function () {
        window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      });
    },
    promoteCustomerToPatient: function (name, phone, email, address) {
      confirmAction({
        title: 'Create Patient Record',
        message: `Add online customer "${name}" to the clinic patient records?`,
        detail: 'This lets you log clinical sessions, laser settings, and appointments for them.',
        confirmText: 'Create Record',
      }, function () {
        const p = DB.savePatient({ name: name, phone: phone, email: email, address: address });
        toast(`${p.name} added to patient records`, 'success');
        render();
      });
    },
    deletePatient: function (id) {
      const p = DB.getPatientById(id);
      confirmAction({
        title: 'Confirm Delete Patient',
        message: `Permanently delete patient record for "${p ? p.name : 'Patient #' + id}"?`,
        detail: 'This removes the patient from the clinic directory.',
        confirmText: 'Delete Patient',
        danger: true,
      }, function () {
        requireActionPassword('Delete Patient', function () {
          DB.deletePatient(id);
          toast('Patient deleted');
          render();
        });
      });
    },

    openSessionModal: openSessionModal,
    refreshSessionEnergyHint: refreshSessionEnergyHint,
    applySuggestedEnergy: applySuggestedEnergy,
    submitSessionForm: submitSessionForm,
    viewSessionSheet: viewSessionSheet,
    deleteSession: function (id) {
      confirmAction({
        title: 'Confirm Delete Session',
        message: 'Permanently delete this clinical / laser session log?',
        detail: 'Logged energy settings and procedure notes will be removed.',
        confirmText: 'Delete Session',
        danger: true,
      }, function () {
        requireActionPassword('Delete Session', function () {
          DB.deleteSession(id);
          toast('Session deleted');
          render();
        });
      });
    },

    openInvoiceModal: openInvoiceModal,
    invSet: function (k, v) {
      state.invoiceDraft[k] = v;
      if (k === 'payment_method' && v === 'Mixed') {
        const sub = state.invoiceDraft.items.reduce(function (s, i) { return s + (i.price * i.quantity) - Number(i.discount || 0); }, 0);
        const net = Math.max(0, sub - Number(state.invoiceDraft.discount || 0));
        state.invoiceDraft.cash_amount = net;
        state.invoiceDraft.online_amount = 0;
      }
      renderInvoiceModal();
    },
    invSetSilent: function (k, v) { state.invoiceDraft[k] = v; },
    invAddItem: function (type, refId) {
      const id = Number(refId);
      const existing = state.invoiceDraft.items.find(function (it) {
        return it.type === type && Number(it.ref_id) === id;
      });
      if (existing) {
        if (type === 'product') {
          const p = DB.getProducts().find(function (x) { return Number(x.id) === id; });
          if (p && Number(existing.quantity || 1) >= Number(p.stock || 0)) {
            toast(`Only ${p.stock} in stock for ${p.name}`, 'warning');
            return;
          }
        }
        existing.quantity = Number(existing.quantity || 1) + 1;
        renderInvoiceModal();
        return;
      }
      if (type === 'doctor') {
        const d = DB.getDoctors().find(function (x) { return Number(x.id) === id; });
        if (d) state.invoiceDraft.items.push({ type: 'doctor', ref_id: d.id, name: `${d.name} (Consultation)`, quantity: 1, price: Number(d.visit_fee || 0), discount: 0 });
      } else if (type === 'service') {
        const s = DB.getServices().find(function (x) { return Number(x.id) === id; });
        if (s) state.invoiceDraft.items.push({ type: 'service', ref_id: s.id, name: s.name, quantity: 1, price: Number(s.cost || 0), discount: 0 });
      } else if (type === 'product') {
        const p = DB.getProducts().find(function (x) { return Number(x.id) === id; });
        if (p) state.invoiceDraft.items.push({ type: 'product', ref_id: p.id, name: p.name, quantity: 1, price: Number(p.price || 0), discount: 0 });
      }
      renderInvoiceModal();
    },
    invUpdateItem: function (idx, field, val) {
      if (!state.invoiceDraft.items[idx]) return;
      state.invoiceDraft.items[idx][field] = Math.max(field === 'quantity' ? 1 : 0, Number(val) || 0);
      renderInvoiceModal();
    },
    invSetEnergy: function (idx, val) {
      if (!state.invoiceDraft.items[idx]) return;
      state.invoiceDraft.items[idx].energy = val;
    },
    invRemoveItem: function (idx) {
      state.invoiceDraft.items.splice(idx, 1);
      renderInvoiceModal();
    },
    submitInvoice: submitInvoice,
    openThermalReceipt: openThermalReceipt,
    openThermalReport: openThermalReport,
    deleteInvoice: function (id) {
      const inv = DB.getInvoices().find(function (i) { return Number(i.id) === Number(id); });
      confirmAction({
        title: 'Confirm Delete Invoice',
        message: `Permanently delete invoice ${inv ? inv.invoice_number : '#' + id}?`,
        detail: 'Any skincare products billed on this invoice will be restored to stock.',
        confirmText: 'Delete Invoice',
        danger: true,
      }, function () {
        requireActionPassword('Delete Invoice', function () {
          DB.deleteInvoice(id);
          toast('Invoice deleted');
          render();
        });
      });
    },

    openServiceModal: openServiceModal,
    handleServiceImageUpload: handleServiceImageUpload,
    submitServiceForm: submitServiceForm,
    deleteService: function (id) {
      const s = DB.getServices(false).find(function (x) { return Number(x.id) === Number(id); });
      confirmAction({
        title: 'Confirm Remove Service',
        message: `Remove "${s ? s.name : 'this clinic service'}" from the services catalog?`,
        confirmText: 'Remove Service',
        danger: true,
      }, function () {
        requireActionPassword('Delete Service', function () {
          DB.deleteService(id);
          toast('Service removed');
          render();
        });
      });
    },

    openProductModal: openProductModal,
    setProductTypeMode: setProductTypeMode,
    addVariantRow: addVariantRow,
    removeVariantRow: removeVariantRow,
    setProdBadge: setProdBadge,
    handleProductImageUpload: handleProductImageUpload,
    setProdPresetImg: function (path) {
      state.prodDraftImage = path;
      const prev = document.getElementById('prodImgPreview');
      const inp = document.getElementById('prodImageUrlInput');
      if (prev) prev.src = resolveAdminImg(path);
      if (inp) inp.value = path;
    },
    previewProdUrl: function (val) {
      state.prodDraftImage = val;
      const prev = document.getElementById('prodImgPreview');
      if (prev && val.trim()) prev.src = resolveAdminImg(val.trim());
    },
    submitProductForm: submitProductForm,
    toggleProductWeb: function (id) {
      const p = DB.getProducts(false).find(function (x) { return Number(x.id) === Number(id); });
      if (!p) return;
      const next = p.showOnWeb === false ? true : false;
      confirmAction({
        title: next ? 'Confirm Publish to Shop' : 'Confirm Hide from Shop',
        message: next
          ? `Make "${p.name}" live on the public Skincare Shop?`
          : `Hide "${p.name}" from the public Skincare Shop?`,
        confirmText: next ? 'Make Live' : 'Hide Product',
        danger: !next,
      }, function () {
        DB.saveProduct(Object.assign({}, p, { showOnWeb: next }));
        toast(next ? `${p.name} is now live in shop` : `${p.name} hidden from public shop`, 'success');
        render();
      });
    },
    quickRestock: function (id) {
      const p = DB.getProducts(false).find(function (x) { return Number(x.id) === Number(id); });
      if (!p) return;
      const newStock = Number(p.stock || 0) + 10;
      confirmAction({
        title: 'Confirm Inventory Restock',
        message: `Add +10 units to "${p.name}"?`,
        detail: `Stock will increase from ${p.stock} to ${newStock} units.`,
        confirmText: 'Add +10 Stock',
      }, function () {
        DB.saveProduct(Object.assign({}, p, { stock: newStock }));
        toast(`Added +10 stock to ${p.name}`, 'success');
        render();
      });
    },
    deleteProduct: function (id) {
      const p = DB.getProducts(false).find(function (x) { return Number(x.id) === Number(id); });
      confirmAction({
        title: 'Confirm Delete Product',
        message: `Permanently delete "${p ? p.name : 'this product'}" from inventory and public shop?`,
        confirmText: 'Delete Product',
        danger: true,
      }, function () {
        requireActionPassword('Delete Product', function () {
          DB.deleteProduct(id);
          toast('Product deleted');
          render();
        });
      });
    },

    setOrderStatus: function (id, status) {
      const ord = DB.getOrderById(id);
      if (!ord) return;
      confirmAction({
        title: 'Confirm Order Status Change',
        message: `Change order ${ord.order_number} (${ord.customer_name}) from "${ord.status}" to "${status}"?`,
        detail: status === 'cancelled'
          ? 'Cancelling this order will automatically restore its items back into product stock.'
          : '',
        confirmText: 'Update Order',
        danger: status === 'cancelled',
      }, function () {
        const updated = DB.updateOrderStatus(id, status);
        if (updated) toast(`Order ${updated.order_number} marked ${status}`, 'success');
        render();
      }, function () { render(); });
    },
    sendOrderWhatsApp: function (id) {
      const ord = DB.getOrderById(id);
      if (!ord) return;
      confirmAction({
        title: 'Confirm Customer WhatsApp Update',
        message: `Open WhatsApp to send order ${ord.order_number} (${ord.status}) update to ${ord.customer_name} (${ord.customer_phone})?`,
        confirmText: 'Open WhatsApp',
      }, function () {
        window.open(DB.buildOrderWhatsAppUrl(ord, true), '_blank', 'noopener');
        toast(`WhatsApp order update opened for ${ord.customer_name}`, 'success');
      });
    },
    viewOrderSlip: viewOrderSlip,
    deleteOrder: function (id) {
      const ord = DB.getOrderById(id);
      confirmAction({
        title: 'Confirm Delete Shop Order',
        message: `Permanently delete order ${ord ? ord.order_number : '#' + id}?`,
        detail: 'Product stock deducted by this order will be restored automatically.',
        confirmText: 'Delete Order',
        danger: true,
      }, function () {
        requireActionPassword('Delete Shop Order', function () {
          DB.deleteOrder(id);
          toast('Shop order deleted');
          render();
        });
      });
    },

    openDoctorModal: openDoctorModal,
    submitDoctorForm: submitDoctorForm,
    deleteDoctor: function (id) {
      const d = DB.getDoctors().find(function (x) { return Number(x.id) === Number(id); });
      confirmAction({
        title: 'Confirm Remove Doctor',
        message: `Remove "${d ? d.name : 'this doctor'}" from the clinic staff list?`,
        confirmText: 'Remove Doctor',
        danger: true,
      }, function () {
        requireActionPassword('Delete Doctor', function () {
          DB.deleteDoctor(id);
          toast('Doctor removed');
          render();
        });
      });
    },

    openExpenseModal: openExpenseModal,
    submitExpenseForm: submitExpenseForm,
    deleteExpense: function (id) {
      const ex = DB.getExpenses().find(function (x) { return Number(x.id) === Number(id); });
      confirmAction({
        title: 'Confirm Delete Expense',
        message: `Delete expense "${ex ? ex.title : 'this record'}" (${ex ? fmtRs(ex.amount) : ''})?`,
        confirmText: 'Delete Expense',
        danger: true,
      }, function () {
        requireActionPassword('Delete Expense', function () {
          DB.deleteExpense(id);
          toast('Expense deleted');
          render();
        });
      });
    },
    openExpCatsModal: openExpCatsModal,
    openCategoriesModal: openCategoriesModal,
    addManagedCat: function (kind) {
      const inp = document.getElementById('newManagedCatInput');
      const name = inp ? inp.value.trim() : '';
      if (!name) { toast('Enter a category name', 'error'); return; }
      confirmAction({
        title: 'Confirm Add Category',
        message: `Add "${name}" to ${kind === 'service' ? 'treatment' : kind} categories?`,
        confirmText: 'Add Category',
      }, function () {
        if (DB.addCategory(kind, name)) {
          toast(`Category "${name}" added`, 'success');
        } else {
          toast('Category already exists', 'error');
        }
        openCategoriesModal(kind);
        render();
      });
    },
    renameManagedCat: function (kind, oldName, inputId) {
      const inp = document.getElementById(inputId);
      const newName = inp ? inp.value.trim() : '';
      if (!newName) { toast('Category name cannot be empty', 'error'); return; }
      if (newName === oldName) { toast('No changes made'); return; }
      const count = DB.countCategoryUsage ? DB.countCategoryUsage(kind, oldName) : 0;
      confirmAction({
        title: 'Confirm Rename Category',
        message: `Rename "${oldName}" to "${newName}"?`,
        detail: count > 0 ? `${count} existing ${count === 1 ? 'item' : 'items'} will automatically move to "${newName}".` : '',
        confirmText: 'Rename Category',
      }, function () {
        DB.renameCategory(kind, oldName, newName);
        if (kind === 'product' && state.prodCat === oldName) state.prodCat = newName;
        if (kind === 'service' && state.servDept === oldName) state.servDept = newName;
        if (kind === 'blog' && state.blogCat === oldName) state.blogCat = newName;
        toast(`Renamed "${oldName}" → "${newName}"`, 'success');
        openCategoriesModal(kind);
        render();
      });
    },
    deleteManagedCat: function (kind, name, count) {
      confirmAction({
        title: 'Confirm Delete Category',
        message: `Remove category "${name}" from the dropdown list?`,
        detail: count > 0 ? `${count} existing ${count === 1 ? 'item keeps' : 'items keep'} their label until edited, so no records are deleted.` : 'No items are currently using this category.',
        confirmText: 'Remove Category',
        danger: true,
      }, function () {
        DB.deleteCategory(kind, name);
        if (kind === 'product' && state.prodCat === name) state.prodCat = 'All';
        if (kind === 'service' && state.servDept === name) state.servDept = 'All';
        if (kind === 'blog' && state.blogCat === name) state.blogCat = 'All';
        toast(`Category "${name}" removed`);
        openCategoriesModal(kind);
        render();
      });
    },
    addExpCat: function () {
      const inp = document.getElementById('newCatInput');
      if (!inp || !inp.value.trim()) return;
      const catName = inp.value.trim();
      confirmAction({
        title: 'Confirm Add Expense Category',
        message: `Add "${catName}" to expense categories?`,
        confirmText: 'Add Category',
      }, function () {
        DB.addExpenseCategory(catName);
        openExpCatsModal();
        render();
      });
    },
    removeExpCat: function (name) {
      confirmAction({
        title: 'Confirm Remove Category',
        message: `Remove expense category "${name}"?`,
        confirmText: 'Remove Category',
        danger: true,
      }, function () {
        DB.deleteExpenseCategory(name);
        openExpCatsModal();
        render();
      });
    },

    openBlogModal: openBlogModal,
    handleBlogImageUpload: handleBlogImageUpload,
    setBlogPresetImg: function (path) {
      state.blogDraftImage = path;
      const prev = document.getElementById('blogImgPreview');
      const inp = document.getElementById('blogImageUrlInput');
      if (prev) prev.src = resolveAdminImg(path);
      if (inp) inp.value = path;
    },
    previewBlogUrl: function (val) {
      state.blogDraftImage = val;
      const prev = document.getElementById('blogImgPreview');
      if (prev && val.trim()) prev.src = resolveAdminImg(val.trim());
    },
    updateBlogWordCount: function (val) {
      const el = document.getElementById('blogWordCounter');
      if (!el) return;
      const words = String(val || '').trim().split(/\s+/).filter(Boolean).length;
      el.textContent = `${words} words · ${DB.estimateReadTime(val)}`;
    },
    submitBlogForm: submitBlogForm,
    toggleBlogStatus: function (id) {
      const p = DB.getBlogs(false).find(function (x) { return Number(x.id) === Number(id); });
      if (!p) return;
      const next = p.status === 'draft' ? 'published' : 'draft';
      confirmAction({
        title: next === 'published' ? 'Confirm Publish Article' : 'Confirm Move to Drafts',
        message: next === 'published'
          ? `Publish "${p.title}" live on the clinic blog?`
          : `Unpublish "${p.title}" and hide it from the public blog?`,
        confirmText: next === 'published' ? 'Publish' : 'Unpublish',
        danger: next === 'draft',
      }, function () {
        DB.saveBlog(Object.assign({}, p, { status: next }));
        toast(next === 'published' ? 'Article published to website' : 'Article moved to drafts', 'success');
        render();
      });
    },
    deleteBlog: function (id) {
      const p = DB.getBlogs(false).find(function (x) { return Number(x.id) === Number(id); });
      confirmAction({
        title: 'Confirm Delete Blog Post',
        message: `Permanently delete blog article "${p ? p.title : 'this post'}"?`,
        confirmText: 'Delete Post',
        danger: true,
      }, function () {
        requireActionPassword('Delete Blog Post', function () {
          DB.deleteBlog(id);
          toast('Blog post deleted');
          render();
        });
      });
    },

    openReviewModal: openReviewModal,
    submitReviewForm: submitReviewForm,
    setReviewStatus: function (id, status) {
      const rev = (DB.getReviews ? DB.getReviews(false) : []).find(function (r) { return Number(r.id) === Number(id); });
      if (!rev) return;
      confirmAction({
        title: status === 'approved' ? 'Confirm Approve Review' : 'Confirm Hide Review',
        message: status === 'approved'
          ? `Publish ${rev.name}'s review live on the website?`
          : `Hide ${rev.name}'s review from the public website?`,
        confirmText: status === 'approved' ? 'Approve' : 'Hide',
        danger: status === 'hidden',
      }, function () {
        DB.updateReviewStatus(id, status);
        toast(`Review marked ${status}`, 'success');
        render();
      });
    },
    deleteReview: function (id) {
      const rev = (DB.getReviews ? DB.getReviews(false) : []).find(function (r) { return Number(r.id) === Number(id); });
      confirmAction({
        title: 'Confirm Delete Review',
        message: `Permanently delete review by "${rev ? rev.name : 'reviewer'}"?`,
        confirmText: 'Delete Review',
        danger: true,
      }, function () {
        requireActionPassword('Delete Review', function () {
          DB.deleteReview(id);
          toast('Review deleted');
          render();
        });
      });
    },

    setHeroStyle: function (style) {
      const next = style === 'classic' ? 'classic' : 'exploded';
      const cur = (DB.getSettings().hero_style === 'classic') ? 'classic' : 'exploded';
      if (next === cur) return;
      DB.updateSettings({ hero_style: next });
      toast(
        next === 'exploded'
          ? 'Homepage hero switched to Animated Exploded Hero (Default)'
          : 'Homepage hero switched to Classic Panel Hero',
        'success'
      );
      render();
    },

    setHeroBgMode: function (mode) {
      const next = (mode === 'desktop' || mode === 'mobile' || mode === 'none') ? mode : 'all';
      DB.updateSettings({ hero_bg_image: next });
      const labels = {
        all: 'Hero image visible everywhere',
        desktop: 'Hero image set to Desktop Only (hidden on mobile)',
        mobile: 'Hero image set to Mobile Only (hidden on desktop)',
        none: 'Hero image hidden everywhere (gradient only)',
      };
      toast(labels[next], 'success');
      render();
    },

    saveClinicProfile: function (ev) {
      ev.preventDefault();
      const f = ev.target;
      const fd = new FormData(f);
      const settingsPayload = {
        shipping_fee: Math.max(0, Number(fd.get('shipping_fee') || 0)),
        free_shipping_threshold: Math.max(0, Number(fd.get('free_shipping_threshold') || 0)),
        bank_account_title: String(fd.get('bank_account_title') || '').trim(),
        bank_wallet: String(fd.get('bank_wallet') || '').trim(),
        booking_notice: String(fd.get('booking_notice') || '').trim(),
        reminder_template: String(fd.get('reminder_template') || '').trim(),
        booking_enabled: f.querySelector('[name="booking_enabled"]').checked,
      };
      confirmAction({
        title: 'Confirm Save Settings',
        message: 'Save updated delivery fee, transfer account, booking, and reminder settings?',
        detail: 'Changes immediately apply across the Skincare Shop checkout and patient booking forms.',
        confirmText: 'Save Settings',
      }, function () {
        DB.updateSettings(settingsPayload);
        toast('Settings saved successfully', 'success');
        render();
      });
    },
    updateAdminPassword: function (ev) {
      ev.preventDefault();
      const curVal = (document.getElementById('curAdminLoginPass') || {}).value || '';
      const newVal = (document.getElementById('newAdminLoginPass') || {}).value || '';
      const confVal = (document.getElementById('confirmAdminLoginPass') || {}).value || '';
      const expected = DB.getSettings().admin_password || 'admin12345';

      if (curVal !== expected) {
        toast('Current password is incorrect', 'error');
        return;
      }
      if (newVal.trim().length < 6) {
        toast('New password must be at least 6 characters', 'error');
        return;
      }
      if (newVal !== confVal) {
        toast('New password and confirmation do not match', 'error');
        return;
      }
      confirmAction({
        title: 'Confirm Admin Password Change',
        message: 'Update the Admin Portal login password?',
        detail: 'Your previous password will be replaced immediately. Remember the new password before signing out.',
        confirmText: 'Update Password',
        danger: true,
      }, function () {
        DB.updateSettings({ admin_password: newVal.trim() });
        document.getElementById('curAdminLoginPass').value = '';
        document.getElementById('newAdminLoginPass').value = '';
        document.getElementById('confirmAdminLoginPass').value = '';
        toast('Admin login password updated', 'success');
      });
    },
    updateActionPassword: function (ev) {
      ev.preventDefault();
      const curLogin = (document.getElementById('actCurLoginPass') || {}).value || '';
      const expectedLogin = DB.getSettings().admin_password || 'admin12345';
      if (curLogin !== expectedLogin) {
        toast('Current login password is incorrect', 'error');
        return;
      }
      const p1 = (document.getElementById('actPass1') || {}).value || '';
      const p2 = (document.getElementById('actPass2') || {}).value || '';
      if (!p1.trim()) { toast('Enter a security password', 'error'); return; }
      if (p1 !== p2) { toast('Action passwords do not match', 'error'); return; }
      confirmAction({
        title: 'Confirm Action Password',
        message: 'Save the secondary Action Security Password for sensitive edits and deletes?',
        confirmText: 'Save Action Password',
      }, function () {
        DB.updateSettings({ action_password: p1.trim() });
        toast('Action security password saved', 'success');
        render();
      });
    },
    removeActionPassword: function () {
      confirmAction({
        title: 'Confirm Remove Action Password',
        message: 'Disable the secondary Action Security Password?',
        confirmText: 'Disable Password',
        danger: true,
      }, function () {
        requireActionPassword('Remove Action Password', function () {
          DB.updateSettings({ action_password: '' });
          toast('Action security password removed');
          render();
        });
      });
    },
  };

  // =========================================================================
  // BOOTSTRAP & AUTH
  // =========================================================================
  function unlockPortal() {
    document.getElementById('authOverlay').style.display = 'none';
    document.getElementById('appShell').style.display = 'flex';
    render();
    checkReminders();
  }

  function lockPortal() {
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    document.getElementById('appShell').style.display = 'none';
    document.getElementById('authOverlay').style.display = 'flex';
    const inp = document.getElementById('adminPasswordInput');
    if (inp) { inp.value = ''; inp.focus(); }
  }

  function updateClock() {
    const el = document.getElementById('topbarClock');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' · ' +
      now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Seed known orders so initial page load doesn't chime for existing history
    seedKnownOrders();

    // Sound toggle button
    const soundBtn = document.getElementById('soundToggleBtn');
    if (soundBtn) {
      soundBtn.textContent = state.soundEnabled ? 'Sound: On' : 'Sound: Muted';
      soundBtn.addEventListener('click', toggleSoundAlerts);
    }

    // Auth Login Form
    const loginForm = document.getElementById('adminLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        const entered = (document.getElementById('adminPasswordInput') || {}).value || '';
        const expected = DB.getSettings().admin_password || 'admin12345';
        const err = document.getElementById('adminLoginError');
        if (entered === expected) {
          sessionStorage.setItem(SESSION_AUTH_KEY, '1');
          err.textContent = '';
          seedKnownOrders();
          unlockPortal();
        } else {
          err.textContent = 'Incorrect password. Please try again.';
        }
      });
    }

    // Sidebar navigation
    const nav = document.getElementById('sidebarNav');
    if (nav) {
      nav.addEventListener('click', function (ev) {
        const btn = ev.target.closest('.nav-item');
        if (!btn) return;
        switchView(btn.dataset.view);
      });
    }

    // Mobile sidebar toggle
    const toggleBtn = document.getElementById('sidebarToggleBtn');
    const sbBackdrop = document.getElementById('sidebarBackdrop');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        document.getElementById('adminSidebar').classList.toggle('open');
        sbBackdrop.classList.toggle('open');
      });
    }
    if (sbBackdrop) sbBackdrop.addEventListener('click', closeMobileSidebar);

    // Quick topbar buttons
    const quickBook = document.getElementById('quickNewBookingBtn');
    if (quickBook) quickBook.addEventListener('click', function () { openAppointmentModal(); });

    const quickInv = document.getElementById('quickNewInvoiceBtn');
    if (quickInv) quickInv.addEventListener('click', function () { openInvoiceModal(); });

    const lockBtn = document.getElementById('lockAdminBtn');
    if (lockBtn) {
      lockBtn.addEventListener('click', function () {
        confirmAction({
          title: 'Confirm Sign Out',
          message: 'Lock and sign out of the Aesthetic Aura Admin Portal?',
          confirmText: 'Sign Out',
        }, lockPortal);
      });
    }

    // Confirmation modal bindings
    const confirmBackdrop = document.getElementById('confirmActionModal');
    const closeConfirmBtn = document.getElementById('closeConfirmModalBtn');
    const cancelConfirmBtn = document.getElementById('cancelConfirmActionBtn');
    const proceedConfirmBtn = document.getElementById('proceedConfirmActionBtn');
    if (closeConfirmBtn) closeConfirmBtn.addEventListener('click', function () { closeConfirmModal(true); });
    if (cancelConfirmBtn) cancelConfirmBtn.addEventListener('click', function () { closeConfirmModal(true); });
    if (confirmBackdrop) {
      confirmBackdrop.addEventListener('click', function (ev) {
        if (ev.target === confirmBackdrop) closeConfirmModal(true);
      });
    }
    if (proceedConfirmBtn) {
      proceedConfirmBtn.addEventListener('click', function () {
        const cb = state.confirmState && state.confirmState.onConfirm;
        closeConfirmModal(false);
        if (typeof cb === 'function') cb();
      });
    }

    // Modal close bindings
    const closeBtn = document.getElementById('closeAdminModalBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    const modalBackdrop = document.getElementById('adminModal');
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === modalBackdrop) closeModal();
      });
    }

    // Action password modal bindings
    const actForm = document.getElementById('actionPassForm');
    if (actForm) {
      actForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        const entered = (document.getElementById('actionPassInput') || {}).value || '';
        const expected = DB.getSettings().action_password || '';
        const err = document.getElementById('actionPassError');
        if (entered === expected) {
          const cb = state.pendingActionCb;
          closeActionPassModal();
          if (typeof cb === 'function') cb();
        } else {
          err.textContent = 'Incorrect security password.';
        }
      });
    }
    document.getElementById('closeActionPassBtn').addEventListener('click', closeActionPassModal);
    document.getElementById('cancelActionPassBtn').addEventListener('click', closeActionPassModal);

    // Reminder banner actions (Send WhatsApp Reminder + Dismiss)
    const bannerWaBtn = document.getElementById('bannerWhatsAppBtn');
    if (bannerWaBtn) {
      bannerWaBtn.addEventListener('click', function () {
        const banner = document.getElementById('reminderBanner');
        const appId = Number(banner.dataset.appId);
        if (appId) {
          window.AAAdmin.sendWhatsAppReminder(appId);
          banner.classList.remove('show');
        }
      });
    }
    document.getElementById('dismissReminderBtn').addEventListener('click', function () {
      const banner = document.getElementById('reminderBanner');
      const appId = Number(banner.dataset.appId);
      if (appId) DB.markAppointmentReminded(appId);
      banner.classList.remove('show');
    });

    // Escape closes topmost modal first
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      const actModal = document.getElementById('actionPassModal');
      const confModal = document.getElementById('confirmActionModal');
      if (actModal && actModal.classList.contains('open')) {
        closeActionPassModal();
      } else if (confModal && confModal.classList.contains('open')) {
        closeConfirmModal(true);
      } else {
        closeModal();
      }
    });

    // Live instant order & DB sync across tabs (BroadcastChannel + storage event + 5s poll)
    window.addEventListener('aa-db-update', function () {
      if (sessionStorage.getItem(SESSION_AUTH_KEY) === '1') {
        checkNewIncomingOrders();
        render();
      }
    });
    window.addEventListener('aa-new-order', function (ev) {
      checkNewIncomingOrders(ev && ev.detail);
    });
    window.addEventListener('storage', function (ev) {
      if (ev.key === DB.STORAGE_KEY && sessionStorage.getItem(SESSION_AUTH_KEY) === '1') {
        checkNewIncomingOrders();
        render();
      }
    });
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ordChannel = new BroadcastChannel('aa_clinic_orders');
        ordChannel.addEventListener('message', function (ev) {
          if (ev && ev.data && ev.data.type === 'new_order') {
            checkNewIncomingOrders(ev.data.order);
          }
        });
      }
    } catch (e) {}

    updateClock();
    setInterval(updateClock, 15000);
    setInterval(checkReminders, 30000);
    setInterval(function () { checkNewIncomingOrders(); }, 5000);

    if (sessionStorage.getItem(SESSION_AUTH_KEY) === '1') {
      unlockPortal();
    }
  });
})();
