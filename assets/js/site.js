/**
 * Aesthetic Aura Clinic — Shared Public Navigation, Footer & Booking Helpers
 */

(function () {
  'use strict';

  function getActivePage() {
    const path = window.location.pathname;
    if (path.endsWith('treatments.html')) return 'treatments.html';
    if (path.endsWith('book.html')) return 'book.html';
    if (path.endsWith('about.html')) return 'about.html';
    if (path.endsWith('contact.html')) return 'contact.html';
    if (path.endsWith('privacy.html')) return 'privacy.html';
    if (path.endsWith('terms.html')) return 'terms.html';
    return 'index.html';
  }

  function renderHeaderFooter() {
    const cfg = window.ClinicDB ? window.ClinicDB.getSettings() : {
      clinicName: 'Aesthetic Aura',
      subtitle: 'By Dr. Maryum Qazi',
      phone: '0300 0140566',
      whatsapp: '923000140566',
      instagram: 'https://www.instagram.com/drmaryumqazi/',
      instagramHandle: '@drmaryumqazi',
      skincareUrl: 'https://www.skintuitionbydrmr.com',
      address: 'Ground Floor, Shop #1, City Center Plaza, Gate #1, New City Phase 2, Wah Cantt, Punjab 47040',
      hours: 'Mon – Sat · 11:00 AM – 8:00 PM',
    };
    const esc = window.ClinicDB ? window.ClinicDB.escapeHtml : function (s) { return String(s || ''); };
    const active = getActivePage();

    const headerTarget = document.getElementById('siteHeader');
    if (headerTarget) {
      headerTarget.innerHTML = `
        <a href="#mainContent" class="skip-link">Skip to main content</a>
        <header class="site-header">
          <div class="site-container header-inner">
            <a href="index.html" class="brand-link" aria-label="${esc(cfg.clinicName)} Home">
              <img src="assets/images/logo.jpeg" alt="${esc(cfg.clinicName)} logo" class="brand-mark" width="44" height="44">
              <span class="brand-words">
                <span class="brand-name">${esc(cfg.clinicName)}</span>
                <span class="brand-sub">${esc(cfg.subtitle)}</span>
              </span>
            </a>

            <nav class="header-nav" aria-label="Primary">
              <a href="index.html" class="nav-link ${active === 'index.html' ? 'active' : ''}">Home</a>
              <a href="treatments.html" class="nav-link ${active === 'treatments.html' ? 'active' : ''}">Treatments</a>
              <a href="about.html" class="nav-link ${active === 'about.html' ? 'active' : ''}">About Dr. Maryum</a>
              <a href="contact.html" class="nav-link ${active === 'contact.html' ? 'active' : ''}">Contact</a>
            </nav>

            <div class="header-actions">
              <a href="book.html" class="btn btn-primary btn-sm header-cta-desktop">Book Appointment</a>
              <button type="button" class="mobile-menu-btn" id="openMobileNav" aria-label="Open menu" aria-expanded="false" aria-controls="mobileNavDrawer">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </button>
            </div>
          </div>
        </header>

        <div class="mobile-drawer" id="mobileNavDrawer" aria-hidden="true">
          <div class="mobile-drawer-backdrop" id="closeMobileBackdrop"></div>
          <div class="mobile-drawer-panel" role="dialog" aria-modal="true" aria-label="Navigation Menu">
            <div class="mobile-drawer-top">
              <span class="brand-name">${esc(cfg.clinicName)}</span>
              <button type="button" class="mobile-menu-btn" style="display:inline-flex" id="closeMobileNav" aria-label="Close menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <nav class="mobile-drawer-links" aria-label="Mobile Navigation">
              <a href="index.html" class="${active === 'index.html' ? 'active' : ''}">Home</a>
              <a href="treatments.html" class="${active === 'treatments.html' ? 'active' : ''}">Treatments</a>
              <a href="about.html" class="${active === 'about.html' ? 'active' : ''}">About Dr. Maryum</a>
              <a href="contact.html" class="${active === 'contact.html' ? 'active' : ''}">Contact</a>
              <a href="admin/">Clinic Admin Portal</a>
            </nav>
            <div class="mobile-drawer-footer">
              <a href="book.html" class="btn btn-primary btn-block">Book Appointment</a>
              <a href="https://wa.me/${esc(cfg.whatsapp)}" target="_blank" rel="noopener" class="btn btn-outline btn-block">WhatsApp ${esc(cfg.phone)}</a>
            </div>
          </div>
        </div>
      `;

      const openBtn = document.getElementById('openMobileNav');
      const closeBtn = document.getElementById('closeMobileNav');
      const backdrop = document.getElementById('closeMobileBackdrop');
      const drawer = document.getElementById('mobileNavDrawer');

      function setDrawer(open) {
        if (!drawer) return;
        drawer.classList.toggle('open', open);
        drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (openBtn) openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
      }

      if (openBtn) openBtn.addEventListener('click', function () { setDrawer(true); });
      if (closeBtn) closeBtn.addEventListener('click', function () { setDrawer(false); });
      if (backdrop) backdrop.addEventListener('click', function () { setDrawer(false); });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && drawer && drawer.classList.contains('open')) setDrawer(false);
      });
    }

    const footerTarget = document.getElementById('siteFooter');
    if (footerTarget) {
      footerTarget.innerHTML = `
        <footer class="site-footer">
          <div class="site-container">
            <div class="footer-grid">
              <div>
                <div class="footer-brand">
                  <img src="assets/images/logo.jpeg" alt="${esc(cfg.clinicName)} logo" width="48" height="48">
                  <div>
                    <div class="footer-brand-name">${esc(cfg.clinicName)}</div>
                    <div class="footer-brand-sub">${esc(cfg.subtitle)}</div>
                  </div>
                </div>
                <p style="font-size:14.5px; color:#CBD5E4; max-width:38ch;">
                  Advanced dermatology, laser medicine, and personalized skin care led by Dr. Maryum Qazi in New City Phase 2, Wah Cantt.
                </p>
              </div>

              <div class="footer-col">
                <h3>Clinic</h3>
                <ul class="footer-links">
                  <li><a href="treatments.html">All Treatments</a></li>
                  <li><a href="book.html">Book Appointment</a></li>
                  <li><a href="about.html">About Dr. Maryum Qazi</a></li>
                  <li><a href="contact.html">Contact &amp; Location</a></li>
                  <li><a href="${esc(cfg.skincareUrl)}" target="_blank" rel="noopener">Skintuition Skincare</a></li>
                </ul>
              </div>

              <div class="footer-col">
                <h3>Visit &amp; Contact</h3>
                <div class="footer-contact-list">
                  <div>${esc(cfg.address)}</div>
                  <div><strong>Phone / WhatsApp:</strong> <a href="tel:${esc(cfg.phone.replace(/\s+/g, ''))}" class="tabular">${esc(cfg.phone)}</a></div>
                  <div><strong>Hours:</strong> ${esc(cfg.hours)}</div>
                  <div><strong>Instagram:</strong> <a href="${esc(cfg.instagram)}" target="_blank" rel="noopener">${esc(cfg.instagramHandle)}</a></div>
                </div>
              </div>
            </div>

            <div class="footer-bottom">
              <span>&copy; ${new Date().getFullYear()} ${esc(cfg.clinicName)} ${esc(cfg.subtitle)}. All rights reserved.</span>
              <div class="footer-bottom-links">
                <a href="privacy.html">Privacy Policy</a>
                <a href="terms.html">Clinic Terms</a>
                <a href="admin/" style="color:#DFBE74; font-weight:600;">Clinic Admin Portal</a>
              </div>
            </div>
          </div>
        </footer>
      `;
    }
  }

  // Reusable Patient Booking Widget initializer (works on index.html and book.html)
  function initBookingForm(config) {
    const form = document.getElementById(config.formId);
    const confirmBox = document.getElementById(config.confirmId);
    if (!form || !window.ClinicDB) return;

    const settings = window.ClinicDB.getSettings();
    const esc = window.ClinicDB.escapeHtml;

    const serviceSelect = form.querySelector('[name="service"]');
    const doctorSelect = form.querySelector('[name="doctor_id"]');
    const dateInput = form.querySelector('[name="date"]');
    const timeHidden = form.querySelector('[name="time"]');
    const slotsContainer = form.querySelector('[data-time-slots]');

    // Populate Services from ClinicDB
    if (serviceSelect) {
      const services = window.ClinicDB.getServices(true);
      const urlParams = new URLSearchParams(window.location.search);
      const preselected = urlParams.get('service') || '';

      serviceSelect.innerHTML = `<option value="Dermatology Consultation">General Dermatology Consultation</option>` +
        services.map(function (s) {
          const sel = preselected && s.name.toLowerCase() === preselected.toLowerCase() ? 'selected' : '';
          return `<option value="${esc(s.name)}" ${sel}>${esc(s.name)}</option>`;
        }).join('');
    }

    // Populate Doctors from ClinicDB
    if (doctorSelect) {
      const doctors = window.ClinicDB.getDoctors().filter(function (d) { return d.status !== 'inactive'; });
      doctorSelect.innerHTML = doctors.map(function (d) {
        return `<option value="${d.id}">${esc(d.name)}</option>`;
      }).join('');
    }

    // Set default & min date to today
    if (dateInput) {
      const today = window.ClinicDB.todayISO();
      dateInput.min = today;
      if (!dateInput.value) dateInput.value = today;
    }

    // Render clickable time slots (8 balanced slots: 2x4 desktop, 4x2 mobile)
    const slots = ['11:00', '12:00', '13:00', '14:00', '16:00', '17:00', '18:00', '19:00'];
    if (slotsContainer && timeHidden) {
      const initial = timeHidden.value || '12:00';
      timeHidden.value = initial;
      slotsContainer.innerHTML = slots.map(function (t) {
        return `<button type="button" class="time-slot-btn ${t === initial ? 'active' : ''}" data-time="${t}">${window.ClinicDB.formatTime12h(t)}</button>`;
      }).join('');

      slotsContainer.addEventListener('click', function (ev) {
        const btn = ev.target.closest('.time-slot-btn');
        if (!btn) return;
        slotsContainer.querySelectorAll('.time-slot-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        timeHidden.value = btn.getAttribute('data-time');
      });
    }

    // Show notice if bookings are paused in Admin Settings
    const noticeEl = document.getElementById(config.noticeId || '');
    if (noticeEl && settings.booking_enabled === false) {
      noticeEl.style.display = 'block';
      noticeEl.textContent = settings.booking_notice || 'Online booking is temporarily paused. Please call or WhatsApp 0300 0140566 to schedule.';
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const errorEl = form.querySelector('[data-form-error]');
      if (errorEl) errorEl.textContent = '';

      const name = (form.querySelector('[name="name"]') || {}).value || '';
      const phone = (form.querySelector('[name="phone"]') || {}).value || '';
      const gender = (form.querySelector('[name="gender"]') || {}).value || 'Female';
      const age = (form.querySelector('[name="age"]') || {}).value || '';
      const doctorId = doctorSelect ? doctorSelect.value : 1;
      const service = serviceSelect ? serviceSelect.value : 'Dermatology Consultation';
      const date = dateInput ? dateInput.value : window.ClinicDB.todayISO();
      const time = timeHidden ? timeHidden.value : '12:00';
      const notes = (form.querySelector('[name="notes"]') || {}).value || '';

      if (name.trim().length < 2) {
        if (errorEl) errorEl.textContent = 'Please enter the patient’s full name.';
        return;
      }
      if (phone.replace(/\D/g, '').length < 10) {
        if (errorEl) errorEl.textContent = 'Please enter a valid mobile or WhatsApp number (e.g. 0300 0140566).';
        return;
      }

      const result = window.ClinicDB.bookFromWebsite({
        name: name.trim(),
        phone: phone.trim(),
        gender: gender,
        age: age,
        doctor_id: doctorId,
        service: service,
        date: date,
        time: time,
        notes: notes.trim(),
      });

      const app = result.appointment;
      const waText = encodeURIComponent(
        `Assalam-o-Alaikum Aesthetic Aura Clinic! I have booked an appointment online:\n` +
        `Ref: ${app.booking_ref}\n` +
        `Patient: ${app.patient_name}\n` +
        `Phone: ${app.patient_phone}\n` +
        `Treatment: ${app.service_name}\n` +
        `Date: ${window.ClinicDB.formatDateDisplay(app.date)} at ${window.ClinicDB.formatTime12h(app.time)}` +
        (notes.trim() ? `\nNotes: ${notes.trim()}` : '')
      );
      const waHref = `https://wa.me/${settings.whatsapp}?text=${waText}`;

      if (confirmBox) {
        form.style.display = 'none';
        confirmBox.style.display = 'block';
        confirmBox.innerHTML = `
          <div class="booking-confirmation">
            <div class="confirm-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h3 style="font-size:24px; margin-bottom:6px;">Appointment Request Received</h3>
            <p style="font-size:15px; color:var(--ink-body);">
              Your booking is saved in our clinic schedule. Our reception desk will confirm your slot shortly.
            </p>
            <div class="confirm-details">
              <div class="confirm-row"><span>Reference</span><strong class="tabular">${esc(app.booking_ref)}</strong></div>
              <div class="confirm-row"><span>Patient</span><strong>${esc(app.patient_name)}</strong></div>
              <div class="confirm-row"><span>Phone</span><strong class="tabular">${esc(app.patient_phone)}</strong></div>
              <div class="confirm-row"><span>Treatment</span><strong>${esc(app.service_name)}</strong></div>
              <div class="confirm-row"><span>Date &amp; Time</span><strong class="tabular">${window.ClinicDB.formatDateDisplay(app.date)} · ${window.ClinicDB.formatTime12h(app.time)}</strong></div>
              <div class="confirm-row"><span>Location</span><strong>${esc(settings.shortAddress)}</strong></div>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:10px;">
              <a href="${waHref}" target="_blank" rel="noopener" class="btn btn-primary">Confirm via WhatsApp</a>
              <button type="button" class="btn btn-outline" id="bookAnotherBtn_${esc(config.formId)}">Book Another Visit</button>
            </div>
          </div>
        `;

        const resetBtn = document.getElementById(`bookAnotherBtn_${config.formId}`);
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            form.reset();
            if (dateInput) dateInput.value = window.ClinicDB.todayISO();
            confirmBox.style.display = 'none';
            form.style.display = 'block';
          });
        }
      }
    });
  }

  window.SiteUI = {
    renderHeaderFooter: renderHeaderFooter,
    initBookingForm: initBookingForm,
  };

  document.addEventListener('DOMContentLoaded', renderHeaderFooter);
  window.addEventListener('aa-db-update', renderHeaderFooter);
})();
