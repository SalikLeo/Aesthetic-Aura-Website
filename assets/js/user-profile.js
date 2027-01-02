/**
 * Aesthetic Aura Clinic — Customer Profile, Google Sign-In, Orders & Reviews
 * Modeled after Hussnain Furniture's user-profile architecture and wired directly to ClinicDB.
 */

(function () {
  'use strict';

  const GOOGLE_CLIENT_ID = '868293180259-79ft4odg6rl488578lpp3hio07t9o27s.apps.googleusercontent.com';
  const STORAGE_USER_KEY = 'aa_customer_user_v1';
  const STORAGE_PROFILE_KEY = 'aa_customer_profile_v1';

  let activeTab = 'profile';
  let draftRating = 5;
  let draftOrderNumber = '';
  let draftOrderLabel = '';
  let draftComment = '';
  let pendingConfirmReview = null;

  function isGoogleUser(user) {
    return Boolean(user && user.provider === 'google' && user.email);
  }

  function esc(str) {
    if (window.ClinicDB && window.ClinicDB.escapeHtml) return window.ClinicDB.escapeHtml(str);
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function fmtRs(val) {
    if (window.ClinicDB && window.ClinicDB.formatCurrency) return window.ClinicDB.formatCurrency(val);
    return `Rs. ${Math.round(Number(val || 0)).toLocaleString('en-PK')}`;
  }

  function fmtDate(iso) {
    if (window.ClinicDB && window.ClinicDB.formatDateDisplay) return window.ClinicDB.formatDateDisplay(iso);
    return iso || '—';
  }

  function fmtDateTime(iso, time, createdAt) {
    if (window.ClinicDB && window.ClinicDB.formatDateTimeDisplay) {
      return window.ClinicDB.formatDateTimeDisplay(iso, time, createdAt);
    }
    return fmtDate(iso);
  }

  function getStoredUser() {
    try {
      const raw = localStorage.getItem(STORAGE_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setStoredUser(user) {
    try {
      if (user && (user.email || user.name)) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch (e) {}
    updateHeaderUserButton();
    window.dispatchEvent(new CustomEvent('aa-auth-changed', { detail: user }));
  }

  function getStoredProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
      return raw ? JSON.parse(raw) : { name: '', phone: '', email: '', address: '', city: '' };
    } catch (e) {
      return { name: '', phone: '', email: '', address: '', city: '' };
    }
  }

  function saveStoredProfile(profile) {
    const clean = {
      name: String((profile && profile.name) || '').trim(),
      phone: String((profile && profile.phone) || '').trim(),
      email: String((profile && profile.email) || '').trim(),
      address: String((profile && profile.address) || '').trim(),
      city: String((profile && profile.city) || '').trim(),
    };
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(clean));
    } catch (e) {}
    prefillSiteForms();
    window.dispatchEvent(new CustomEvent('aa-profile-updated', { detail: clean }));
    return clean;
  }

  function decodeGoogleJwt(token) {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(function (c) { return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2); })
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (e) {
      return null;
    }
  }

  function loadGoogleGsiScript() {
    return new Promise(function (resolve) {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        resolve(true);
        return;
      }
      if (document.getElementById('aaGoogleGsiScript')) {
        setTimeout(function () { resolve(Boolean(window.google && window.google.accounts && window.google.accounts.id)); }, 500);
        return;
      }
      const s = document.createElement('script');
      s.id = 'aaGoogleGsiScript';
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  function handleGoogleCredentialResponse(response) {
    const payload = response && response.credential ? decodeGoogleJwt(response.credential) : null;
    if (!payload) return;
    const user = {
      name: payload.name || '',
      email: payload.email || '',
      picture: payload.picture || '',
      provider: 'google',
    };
    setStoredUser(user);
    const prof = getStoredProfile();
    if (!prof.name && user.name) prof.name = user.name;
    if (!prof.email && user.email) prof.email = user.email;
    saveStoredProfile(prof);
    if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast(`Signed in as ${user.name || user.email}`);
    renderModalBody();
  }

  async function initGoogleButton() {
    const slot = document.getElementById('aaGoogleSignInSlot');
    if (!slot) return;
    const loaded = await loadGoogleGsiScript();
    if (!loaded || !window.google || !window.google.accounts || !window.google.accounts.id) {
      slot.innerHTML = `<span style="font-size:12px; color:var(--ink-muted);">Google Sign-In needs an internet connection. Please try again when online.</span>`;
      return;
    }
    try {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredentialResponse,
        auto_select: false,
      });
      slot.innerHTML = '';
      window.google.accounts.id.renderButton(slot, {
        theme: 'outline',
        size: 'large',
        width: 280,
        text: 'signin_with',
        shape: 'pill',
      });
    } catch (e) {
      slot.innerHTML = '';
    }
  }

  function updateHeaderUserButton() {
    const btn = document.getElementById('openProfileModalBtn');
    if (!btn) return;
    const user = getStoredUser();
    if (user && user.picture) {
      btn.innerHTML = `<img src="${esc(user.picture)}" alt="${esc(user.name || 'Account')}" class="pill-user-avatar">`;
      btn.title = `${user.name || user.email} — My Profile`;
    } else if (user && user.name) {
      const initial = user.name.trim().charAt(0).toUpperCase();
      btn.innerHTML = `<span class="pill-user-initial">${esc(initial)}</span>`;
      btn.title = `${user.name} — My Profile`;
    } else {
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      btn.title = 'My Account & Orders';
    }
  }

  function prefillSiteForms() {
    const prof = getStoredProfile();
    const user = getStoredUser();
    const nameVal = prof.name || (user && user.name) || '';
    const emailVal = (user && user.email) || prof.email || '';
    const phoneVal = prof.phone || '';
    const addrVal = prof.address || '';

    const sets = [
      { id: 'coName', val: nameVal },
      { id: 'coEmail', val: emailVal },
      { id: 'coPhone', val: phoneVal },
      { id: 'coAddress', val: addrVal },
      { id: 'pbName', val: nameVal },
      { id: 'pbPhone', val: phoneVal },
      { id: 'hbName', val: nameVal },
      { id: 'hbPhone', val: phoneVal },
    ];
    sets.forEach(function (item) {
      const el = document.getElementById(item.id);
      if (el && !el.value && item.val) el.value = item.val;
    });
  }

  function ensureModalExists() {
    if (document.getElementById('aaProfileModal')) return;
    const div = document.createElement('div');
    div.className = 'aa-profile-modal';
    div.id = 'aaProfileModal';
    div.setAttribute('aria-hidden', 'true');
    div.setAttribute('data-lenis-prevent', '');
    div.innerHTML = `
      <div class="aa-profile-backdrop" id="aaProfileBackdrop"></div>
      <div class="aa-profile-dialog" role="dialog" aria-modal="true" aria-label="My Account, Orders &amp; Reviews">
        <div class="aa-profile-head">
          <div>
            <h2>My Account</h2>
            <p id="aaProfileSub">Your profile, orders, visits, and reviews</p>
          </div>
          <button type="button" class="cart-close-btn" id="aaCloseProfileBtn" aria-label="Close account modal">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div class="aa-profile-tabs" role="tablist">
          <button type="button" class="aa-ptab active" data-ptab="profile" role="tab">Profile</button>
          <button type="button" class="aa-ptab" data-ptab="orders" role="tab">History</button>
          <button type="button" class="aa-ptab" data-ptab="reviews" role="tab">Reviews</button>
        </div>

        <div class="aa-profile-body" id="aaProfileBody"></div>
      </div>
    `;
    document.body.appendChild(div);

    div.querySelector('#aaProfileBackdrop').addEventListener('click', closeProfileModal);
    div.querySelector('#aaCloseProfileBtn').addEventListener('click', closeProfileModal);
    div.querySelectorAll('.aa-ptab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTab = btn.getAttribute('data-ptab') || 'profile';
        if (activeTab !== 'reviews') {
          draftOrderNumber = '';
          draftOrderLabel = '';
          pendingConfirmReview = null;
        }
        renderModalBody();
      });
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && div.classList.contains('open')) closeProfileModal();
    });
  }

  function starsHtml(n) {
    const r = Math.max(1, Math.min(5, Math.round(Number(n || 5))));
    return '★'.repeat(r) + '☆'.repeat(5 - r);
  }

  function getMatchingHistory() {
    if (!window.ClinicDB) return { orders: [], apps: [] };
    const prof = getStoredProfile();
    const user = getStoredUser();
    const normPhone = window.ClinicDB.normalizePhone(prof.phone || '').slice(-9);
    const email = String(prof.email || (user && user.email) || '').trim().toLowerCase();

    const allOrders = window.ClinicDB.getOrders ? window.ClinicDB.getOrders() : [];
    const allApps = window.ClinicDB.getAppointments ? window.ClinicDB.getAppointments() : [];

    // Show matching user orders/appointments, or fall back to empty if signed-in with no matches yet
    const orders = allOrders.filter(function (o) {
      const op = window.ClinicDB.normalizePhone(o.customer_phone || '').slice(-9);
      const oe = String(o.email || '').trim().toLowerCase();
      return (normPhone.length >= 9 && op === normPhone) || (email && oe === email);
    });
    let localRefs = [];
    try {
      const parsed = JSON.parse(localStorage.getItem('aa_customer_bookings_v1') || '[]');
      if (Array.isArray(parsed)) localRefs = parsed;
    } catch (e) {}

    const apps = allApps.filter(function (a) {
      const ap = window.ClinicDB.normalizePhone(a.patient_phone || '').slice(-9);
      const refMatch = a.booking_ref && localRefs.includes(a.booking_ref);
      return refMatch || (normPhone.length >= 9 && ap === normPhone);
    }).sort(function (a, b) {
      return `${b.date || ''} ${b.time || ''}`.localeCompare(`${a.date || ''} ${a.time || ''}`);
    });
    return { orders: orders, apps: apps };
  }

  function renderModalBody() {
    const modal = document.getElementById('aaProfileModal');
    const body = document.getElementById('aaProfileBody');
    const sub = document.getElementById('aaProfileSub');
    if (!modal || !body) return;

    modal.querySelectorAll('.aa-ptab').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-ptab') === activeTab);
    });

    const user = getStoredUser();
    const prof = getStoredProfile();
    if (sub) {
      sub.textContent = user ? `Signed in as ${user.name || user.email}` : 'Sign in with Google or save your details for fast checkout';
    }

    if (activeTab === 'profile') {
      body.innerHTML = `
        ${user ? `
          <div class="aa-user-banner">
            ${user.picture
              ? `<img src="${esc(user.picture)}" alt="" class="aa-user-banner-img">`
              : `<div class="aa-user-banner-initial">${esc((user.name || user.email || 'A').charAt(0).toUpperCase())}</div>`}
            <div style="min-width:0; flex:1;">
              <strong>${esc(user.name || 'Customer')}</strong>
              <span>${esc(user.email || 'Signed in')}</span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="aaSignOutBtn">Sign Out</button>
          </div>
        ` : `
          <div class="aa-google-box">
            <div class="aa-google-title">Sign In With Google</div>
            <p class="aa-google-desc">Fast checkout, order tracking, and reviews.</p>
            <div id="aaGoogleSignInSlot" class="aa-google-slot"></div>
          </div>
        `}

        <form id="aaProfileForm" class="aa-profile-form">
          <h3 class="aa-pf-heading">Saved Contact &amp; Delivery Details</h3>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="upName">Full Name</label>
              <input id="upName" name="name" class="form-input" placeholder="Your name" value="${esc(prof.name || (user && user.name) || '')}">
            </div>
            <div class="form-group">
              <label class="form-label" for="upPhone">WhatsApp / Mobile</label>
              <input id="upPhone" name="phone" type="tel" inputmode="numeric" maxlength="12" pattern="[0-9]{4}-[0-9]{7}" class="form-input tabular" placeholder="Your phone" value="${esc((window.ClinicDB && window.ClinicDB.formatPhone) ? window.ClinicDB.formatPhone(prof.phone || '') : (prof.phone || ''))}">
            </div>
            <div class="form-group full">
              <label class="form-label" for="upAddress">Delivery Address</label>
              <textarea id="upAddress" name="address" class="form-textarea" style="min-height:76px;" placeholder="House #, Street, Sector / Phase, City...">${esc(prof.address || '')}</textarea>
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="margin-top:14px;">Save Profile Details</button>
        </form>
      `;

      const outBtn = body.querySelector('#aaSignOutBtn');
      if (outBtn) {
        outBtn.addEventListener('click', function () {
          setStoredUser(null);
          draftOrderNumber = '';
          draftOrderLabel = '';
          pendingConfirmReview = null;
          if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast('Signed out');
          renderModalBody();
        });
      }

      const pf = body.querySelector('#aaProfileForm');
      if (pf) {
        pf.addEventListener('submit', function (ev) {
          ev.preventDefault();
          const fd = new FormData(pf);
          const curUser = getStoredUser();
          const curProf = getStoredProfile();
          saveStoredProfile({
            name: fd.get('name'),
            phone: fd.get('phone'),
            email: (curUser && curUser.email) || curProf.email || '',
            city: '',
            address: fd.get('address'),
          });
          if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast('Profile details saved');
        });
      }

      if (!user) initGoogleButton();
      return;
    }

    const googleSignedIn = isGoogleUser(user);
    const currentEmail = googleSignedIn ? String(user.email || '').trim().toLowerCase() : '';
    const myReviews = (googleSignedIn && window.ClinicDB && window.ClinicDB.getReviews)
      ? window.ClinicDB.getReviews(false).filter(function (r) { return String(r.email || '').trim().toLowerCase() === currentEmail; })
      : [];

    if (activeTab === 'orders') {
      const hist = getMatchingHistory();
      const hasProfileHint = Boolean(prof.phone || (user && user.email));
      body.innerHTML = `
        ${!hasProfileHint ? `
          <div class="aa-empty-note">
            <strong>Sign in with Google or add your phone in Profile</strong> to view your recent skincare orders and clinic appointments.
          </div>
        ` : ''}

        <h3 class="aa-pf-heading" style="margin-top:0;">Recent Skincare Orders (${hist.orders.length})</h3>
        ${hist.orders.length ? hist.orders.map(function (o) {
          const itemSummary = (o.items || []).map(function (i) { return `${i.name} ×${i.quantity}`; }).join(', ');
          const reviewedOrder = myReviews.find(function (r) {
            return r.order_number && String(r.order_number).toLowerCase() === String(o.order_number || '').toLowerCase();
          });
          const safeOrdNum = esc(o.order_number || '').replace(/'/g, '');
          const safeOrdLabel = esc((o.items && o.items[0] && o.items[0].name) || 'Skincare Order').replace(/'/g, '');
          return `
            <div class="aa-history-card">
              <div class="aa-history-top">
                <strong class="tabular">${esc(o.order_number)}</strong>
                <span class="aa-status-pill">${esc(String(o.status || 'pending').toUpperCase())}</span>
              </div>
              <div class="aa-history-meta">${fmtDateTime(o.date, o.time, o.created_at)} &middot; ${esc(itemSummary)}</div>
              <div class="aa-history-foot">
                <strong class="tabular">${fmtRs(o.total)}</strong>
                ${googleSignedIn
                  ? (reviewedOrder
                      ? `<span class="aa-submitted-tag">&#10003; Review Submitted</span>`
                      : `<button type="button" class="btn btn-outline btn-sm" onclick="AAUserProfile.startOrderReview('${safeOrdNum}', '${safeOrdLabel}')">Write Review</button>`)
                  : `<span style="font-size:11.5px; color:var(--ink-muted);">Sign in with Google to review</span>`}
              </div>
            </div>
          `;
        }).join('') : `<p class="aa-muted-line">No skincare orders matched your saved phone or Google email yet.</p>`}

        <h3 class="aa-pf-heading" style="margin-top:22px;">Clinic Appointments (${hist.apps.length})</h3>
        ${hist.apps.length ? hist.apps.map(function (a) {
          const st = String(a.status || 'pending').toLowerCase();
          return `
            <div class="aa-history-card">
              <div class="aa-history-top">
                <strong>${esc(a.service_name || 'Consultation')}</strong>
                <span class="aa-status-pill aa-status-${esc(st)}">${esc(st.toUpperCase())}</span>
              </div>
              <div class="aa-history-meta tabular">${fmtDate(a.date)} &middot; ${window.ClinicDB ? window.ClinicDB.formatTime12h(a.time) : a.time}</div>
              ${a.reason ? `<div class="aa-history-meta" style="margin-top:2px;">Notes: ${esc(a.reason)}</div>` : ''}
              <div class="aa-history-foot">
                <span class="tabular" style="font-size:12.5px; color:var(--ink-muted);">${esc(a.patient_name || '')}${a.booking_ref ? ` &middot; Ref: ${esc(a.booking_ref)}` : ''}</span>
              </div>
            </div>
          `;
        }).join('') : `<p class="aa-muted-line">No appointments booked under your profile yet.</p>`}
      `;
      return;
    }

    // Reviews Tab — ONLY signed-in Google users can review (once per order + once for general clinic)
    if (!googleSignedIn) {
      body.innerHTML = `
        <div class="aa-review-gate">
          <div class="aa-google-title" style="margin-bottom:8px;">Google Sign-In Required</div>
          <p class="aa-google-desc" style="margin-bottom:18px;">
            Only verified customers signed in with Google can submit a general clinic review or review their skincare orders.
          </p>
          <button type="button" class="btn btn-primary btn-sm" id="aaGoGoogleSignInBtn">Sign In With Google</button>
        </div>
      `;
      const goBtn = body.querySelector('#aaGoGoogleSignInBtn');
      if (goBtn) {
        goBtn.addEventListener('click', function () {
          activeTab = 'profile';
          renderModalBody();
        });
      }
      return;
    }

    const existingOrderRev = draftOrderNumber
      ? myReviews.find(function (r) { return String(r.order_number || '').toLowerCase() === draftOrderNumber.toLowerCase(); })
      : null;
    if (draftOrderNumber && existingOrderRev) {
      draftOrderNumber = '';
      draftOrderLabel = '';
    }

    const existingClinicRev = myReviews.find(function (r) {
      return r.scope === 'clinic' || (!r.order_number && r.target === 'Aesthetic Aura Clinic');
    });

    const isOrderMode = Boolean(draftOrderNumber);
    const canShowForm = isOrderMode ? !existingOrderRev : !existingClinicRev;

    let topBlockHtml = '';
    if (pendingConfirmReview) {
      topBlockHtml = `
        <div class="aa-review-confirm-box">
          <h3 class="aa-pf-heading" style="margin-top:0;">Confirm Your Review</h3>
          <p style="font-size:13px; color:var(--ink-muted); margin:0 0 12px;">
            Please confirm your review before submitting. Once submitted, it cannot be changed.
          </p>
          <div class="aa-review-confirm-summary">
            <div class="aa-history-top">
              <strong>${esc(pendingConfirmReview.order_number ? `Order ${pendingConfirmReview.order_number}` : 'General Clinic Review')}</strong>
              <span class="aa-stars-gold">${starsHtml(pendingConfirmReview.rating)}</span>
            </div>
            ${pendingConfirmReview.order_number ? `<div class="aa-review-tag">${esc(pendingConfirmReview.target)}</div>` : ''}
            <p class="aa-review-text" style="margin-top:6px;">${esc(pendingConfirmReview.comment)}</p>
          </div>
          <div class="aa-review-confirm-actions">
            <button type="button" class="btn btn-outline btn-sm" id="aaCancelConfirmRevBtn">Edit Review</button>
            <button type="button" class="btn btn-primary btn-sm" id="aaProceedConfirmRevBtn">Confirm &amp; Submit</button>
          </div>
        </div>
      `;
    } else if (canShowForm) {
      topBlockHtml = `
        <form id="aaReviewForm" class="aa-review-form">
          ${isOrderMode ? `
            <div class="aa-order-review-banner">
              <div>
                <strong>Reviewing Order ${esc(draftOrderNumber)}</strong>
                <span>${esc(draftOrderLabel || 'Skincare Order')}</span>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="aaClearOrderRevBtn" style="min-height:30px; padding:0 10px; font-size:10.5px;">Cancel</button>
            </div>
          ` : `
            <h3 class="aa-pf-heading" style="margin-top:0;">General Clinic Review</h3>
            <p style="font-size:13px; color:var(--ink-muted); margin:-4px 0 12px;">Share your overall experience with Aesthetic Aura Clinic by Dr. Maryum Qazi.</p>
          `}

          <div class="aa-star-picker" role="radiogroup" aria-label="Star rating">
            ${[1, 2, 3, 4, 5].map(function (n) {
              return `<button type="button" class="aa-star-btn ${n <= draftRating ? 'active' : ''}" data-star="${n}" aria-label="${n} star">★</button>`;
            }).join('')}
            <span style="font-size:12.5px; color:var(--ink-muted); margin-left:6px;">${draftRating} / 5</span>
          </div>

          <div class="form-group" style="margin-top:12px;">
            <label class="form-label" for="aaRevComment">Your Review *</label>
            <textarea id="aaRevComment" name="comment" class="form-textarea" style="min-height:82px;" placeholder="${isOrderMode ? 'How was your skincare order and delivery experience?' : 'Share how your visit or clinic experience felt...'}" required>${esc(draftComment)}</textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">Submit Review</button>
        </form>
      `;
    } else {
      topBlockHtml = `
        <div class="aa-review-done-box">
          <span class="aa-submitted-tag">&#10003; Clinic Review Submitted</span>
          <p style="margin:8px 0 0; font-size:13px; color:var(--ink-body); line-height:1.5;">
            Thanks for sharing your clinic feedback. To review a product order, open <strong>History</strong> and click <strong>Write Review</strong> next to your order.
          </p>
        </div>
      `;
    }

    body.innerHTML = `
      ${topBlockHtml}

      <div style="margin-top:22px;">
        <h3 class="aa-pf-heading">Your Submitted Reviews (${myReviews.length})</h3>
        ${myReviews.length ? myReviews.map(function (r) {
          const isOrd = Boolean(r.order_number);
          return `
            <div class="aa-review-card">
              <div class="aa-history-top">
                <strong>${esc(isOrd ? `Order ${r.order_number}` : 'General Clinic Review')}</strong>
                <span class="aa-submitted-tag">Submitted</span>
              </div>
              <div class="aa-review-tag" style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:4px;">
                <span>${esc(isOrd ? r.target : 'Aesthetic Aura Clinic')} &middot; ${fmtDate(r.date)}</span>
                <span class="aa-stars-gold">${starsHtml(r.rating)}</span>
              </div>
              <p class="aa-review-text">${esc(r.comment)}</p>
            </div>
          `;
        }).join('') : `<p class="aa-muted-line">Reviews are sent privately to our clinic team and are not displayed publicly.</p>`}
      </div>
    `;

    const clearOrdBtn = body.querySelector('#aaClearOrderRevBtn');
    if (clearOrdBtn) {
      clearOrdBtn.addEventListener('click', function () {
        draftOrderNumber = '';
        draftOrderLabel = '';
        draftComment = '';
        renderModalBody();
      });
    }

    body.querySelectorAll('.aa-star-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const ta = body.querySelector('#aaRevComment');
        if (ta) draftComment = ta.value;
        draftRating = Number(btn.getAttribute('data-star') || 5);
        renderModalBody();
      });
    });

    const revForm = body.querySelector('#aaReviewForm');
    if (revForm) {
      revForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        const fd = new FormData(revForm);
        const comment = String(fd.get('comment') || '').trim();
        if (!comment) return;
        draftComment = comment;
        pendingConfirmReview = {
          name: String(prof.name || user.name || 'Verified Customer').trim(),
          email: currentEmail,
          type: isOrderMode ? 'product' : 'service',
          scope: isOrderMode ? 'order' : 'clinic',
          order_number: isOrderMode ? draftOrderNumber : '',
          target: isOrderMode ? (draftOrderLabel || `Order ${draftOrderNumber}`) : 'Aesthetic Aura Clinic',
          rating: draftRating,
          comment: comment,
          status: 'approved',
        };
        renderModalBody();
      });
    }

    const cancelConfirmBtn = body.querySelector('#aaCancelConfirmRevBtn');
    if (cancelConfirmBtn) {
      cancelConfirmBtn.addEventListener('click', function () {
        pendingConfirmReview = null;
        renderModalBody();
      });
    }

    const proceedConfirmBtn = body.querySelector('#aaProceedConfirmRevBtn');
    if (proceedConfirmBtn) {
      proceedConfirmBtn.addEventListener('click', function () {
        if (!pendingConfirmReview) return;
        window.ClinicDB.addReview(pendingConfirmReview);
        pendingConfirmReview = null;
        draftOrderNumber = '';
        draftOrderLabel = '';
        draftComment = '';
        draftRating = 5;
        if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast('Thank you! Your review has been submitted.');
        renderModalBody();
      });
    }
  }

  function openProfileModal(tab, orderNumber, orderLabel) {
    ensureModalExists();
    if (tab) activeTab = tab;
    if (orderNumber) {
      draftOrderNumber = String(orderNumber).trim();
      draftOrderLabel = String(orderLabel || '').trim();
    } else if (tab !== 'reviews') {
      draftOrderNumber = '';
      draftOrderLabel = '';
    }
    pendingConfirmReview = null;
    renderModalBody();
    const modal = document.getElementById('aaProfileModal');
    if (!modal) return;
    document.documentElement.style.setProperty('--sb-comp', Math.max(0, window.innerWidth - document.documentElement.clientWidth) + 'px');
    document.documentElement.classList.add('drawer-scroll-locked');
    if (window.lenis && typeof window.lenis.stop === 'function') window.lenis.stop();
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () { modal.classList.add('open'); });
  }

  function closeProfileModal() {
    const modal = document.getElementById('aaProfileModal');
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    const mobileOpen = document.getElementById('mobileNavDrawer')?.classList.contains('open');
    const cartOpen = document.getElementById('aaCartDrawer')?.classList.contains('open');
    if (!mobileOpen && !cartOpen) {
      document.documentElement.classList.remove('drawer-scroll-locked');
      document.documentElement.style.removeProperty('--sb-comp');
      if (window.lenis && typeof window.lenis.start === 'function') window.lenis.start();
    }
  }

  window.AAUserProfile = {
    open: openProfileModal,
    close: closeProfileModal,
    startOrderReview: function (orderNumber, orderLabel) {
      openProfileModal('reviews', orderNumber, orderLabel);
    },
    getStoredUser: getStoredUser,
    getStoredProfile: getStoredProfile,
    updateHeaderUserButton: updateHeaderUserButton,
    prefillSiteForms: prefillSiteForms,
  };

  function initProfileOnReady() {
    updateHeaderUserButton();
    prefillSiteForms();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProfileOnReady);
  } else {
    initProfileOnReady();
  }
  window.addEventListener('aa-db-update', function () {
    const modal = document.getElementById('aaProfileModal');
    if (modal && modal.classList.contains('open')) renderModalBody();
  });
})();
