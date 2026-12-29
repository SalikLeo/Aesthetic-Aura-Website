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
  let draftTarget = '';
  let draftType = 'service';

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
      slot.innerHTML = `<span style="font-size:12px; color:var(--ink-muted);">Google Sign-In unavailable offline — use Quick Sign-In below.</span>`;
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
    const emailVal = prof.email || (user && user.email) || '';
    const phoneVal = prof.phone || '';
    const addrVal = prof.address || '';
    const cityVal = prof.city || '';

    const sets = [
      { id: 'coName', val: nameVal },
      { id: 'coEmail', val: emailVal },
      { id: 'coPhone', val: phoneVal },
      { id: 'coAddress', val: addrVal },
      { id: 'coCity', val: cityVal },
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
            <p id="aaProfileSub">Manage profile, orders, visits &amp; reviews</p>
          </div>
          <button type="button" class="cart-close-btn" id="aaCloseProfileBtn" aria-label="Close account modal">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div class="aa-profile-tabs" role="tablist">
          <button type="button" class="aa-ptab active" data-ptab="profile" role="tab">Profile</button>
          <button type="button" class="aa-ptab" data-ptab="orders" role="tab">Orders &amp; Visits</button>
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
        draftTarget = '';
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
    const apps = allApps.filter(function (a) {
      const ap = window.ClinicDB.normalizePhone(a.patient_phone || '').slice(-9);
      return normPhone.length >= 9 && ap === normPhone;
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
            <p class="aa-google-desc">Sync your profile to auto-fill bookings &amp; skincare orders, view recent orders, and share verified reviews.</p>
            <div id="aaGoogleSignInSlot" class="aa-google-slot"></div>
            <div class="aa-or-rule"><span>OR QUICK SIGN-IN</span></div>
            <form id="aaQuickAuthForm" class="aa-quick-auth">
              <input name="name" class="form-input" placeholder="Your Full Name" required>
              <input name="email" type="email" class="form-input" placeholder="Email Address" required>
              <button type="submit" class="btn btn-primary btn-sm">Continue</button>
            </form>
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
              <input id="upPhone" name="phone" class="form-input tabular" placeholder="0300 0140566" value="${esc(prof.phone || '')}">
            </div>
            <div class="form-group">
              <label class="form-label" for="upEmail">Email</label>
              <input id="upEmail" name="email" type="email" class="form-input" placeholder="you@example.com" value="${esc(prof.email || (user && user.email) || '')}">
            </div>
            <div class="form-group">
              <label class="form-label" for="upCity">City</label>
              <input id="upCity" name="city" class="form-input" placeholder="e.g. Wah Cantt" value="${esc(prof.city || '')}">
            </div>
            <div class="form-group full">
              <label class="form-label" for="upAddress">Delivery Address</label>
              <textarea id="upAddress" name="address" class="form-textarea" style="min-height:66px;" placeholder="House #, Street, Sector / Phase...">${esc(prof.address || '')}</textarea>
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="margin-top:14px;">Save Profile Details</button>
        </form>
      `;

      const outBtn = body.querySelector('#aaSignOutBtn');
      if (outBtn) {
        outBtn.addEventListener('click', function () {
          setStoredUser(null);
          if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast('Signed out');
          renderModalBody();
        });
      }

      const quickForm = body.querySelector('#aaQuickAuthForm');
      if (quickForm) {
        quickForm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          const fd = new FormData(quickForm);
          const name = String(fd.get('name') || '').trim();
          const email = String(fd.get('email') || '').trim();
          if (!name || !email) return;
          setStoredUser({ name: name, email: email, picture: '', provider: 'email' });
          const cur = getStoredProfile();
          saveStoredProfile(Object.assign({}, cur, { name: cur.name || name, email: cur.email || email }));
          if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast(`Welcome, ${name}`);
          renderModalBody();
        });
      }

      const pf = body.querySelector('#aaProfileForm');
      if (pf) {
        pf.addEventListener('submit', function (ev) {
          ev.preventDefault();
          const fd = new FormData(pf);
          saveStoredProfile({
            name: fd.get('name'),
            phone: fd.get('phone'),
            email: fd.get('email'),
            city: fd.get('city'),
            address: fd.get('address'),
          });
          if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast('Profile details saved');
        });
      }

      if (!user) initGoogleButton();
      return;
    }

    if (activeTab === 'orders') {
      const hist = getMatchingHistory();
      const hasProfileHint = Boolean(prof.phone || prof.email || (user && user.email));
      body.innerHTML = `
        ${!hasProfileHint ? `
          <div class="aa-empty-note">
            <strong>Add your phone or email in Profile</strong> to link your recent skincare orders and clinic appointments automatically.
          </div>
        ` : ''}

        <h3 class="aa-pf-heading" style="margin-top:0;">Recent Skincare Orders (${hist.orders.length})</h3>
        ${hist.orders.length ? hist.orders.map(function (o) {
          const firstItem = (o.items && o.items[0] && o.items[0].name) || 'Skincare Order';
          return `
            <div class="aa-history-card">
              <div class="aa-history-top">
                <strong class="tabular">${esc(o.order_number)}</strong>
                <span class="aa-status-pill">${esc(String(o.status || 'pending').toUpperCase())}</span>
              </div>
              <div class="aa-history-meta">${fmtDate(o.date)} &middot; ${esc((o.items || []).map(function (i) { return `${i.name} ×${i.quantity}`; }).join(', '))}</div>
              <div class="aa-history-foot">
                <strong class="tabular">${fmtRs(o.total)}</strong>
                <button type="button" class="btn btn-outline btn-sm" onclick="AAUserProfile.startReview('product', '${esc(firstItem).replace(/'/g, '')}')">Write Review</button>
              </div>
            </div>
          `;
        }).join('') : `<p class="aa-muted-line">No skincare orders matched your saved phone/email yet.</p>`}

        <h3 class="aa-pf-heading" style="margin-top:22px;">Clinic Appointments (${hist.apps.length})</h3>
        ${hist.apps.length ? hist.apps.map(function (a) {
          return `
            <div class="aa-history-card">
              <div class="aa-history-top">
                <strong>${esc(a.service_name || 'Consultation')}</strong>
                <span class="aa-status-pill">${esc(String(a.status || 'pending').toUpperCase())}</span>
              </div>
              <div class="aa-history-meta tabular">${fmtDate(a.date)} &middot; ${window.ClinicDB ? window.ClinicDB.formatTime12h(a.time) : a.time}</div>
              <div class="aa-history-foot">
                <span class="tabular" style="font-size:12.5px; color:var(--ink-muted);">Ref: ${esc(a.booking_ref || '—')}</span>
                <button type="button" class="btn btn-outline btn-sm" onclick="AAUserProfile.startReview('service', '${esc(a.service_name || 'Clinic Visit').replace(/'/g, '')}')">Leave Review</button>
              </div>
            </div>
          `;
        }).join('') : `<p class="aa-muted-line">No appointments matched your saved phone number yet.</p>`}
      `;
      return;
    }

    // Reviews Tab
    const reviews = window.ClinicDB && window.ClinicDB.getReviews ? window.ClinicDB.getReviews(true) : [];
    const products = window.ClinicDB && window.ClinicDB.getProducts ? window.ClinicDB.getProducts(true) : [];
    const services = window.ClinicDB && window.ClinicDB.getServices ? window.ClinicDB.getServices(true) : [];

    body.innerHTML = `
      <form id="aaReviewForm" class="aa-review-form">
        <h3 class="aa-pf-heading" style="margin-top:0;">Share Your Experience</h3>
        <div class="aa-star-picker" role="radiogroup" aria-label="Star rating">
          ${[1, 2, 3, 4, 5].map(function (n) {
            return `<button type="button" class="aa-star-btn ${n <= draftRating ? 'active' : ''}" data-star="${n}" aria-label="${n} star">★</button>`;
          }).join('')}
          <span style="font-size:12.5px; color:var(--ink-muted); margin-left:6px;">${draftRating} / 5</span>
        </div>

        <div class="form-grid" style="margin-top:10px;">
          <div class="form-group">
            <label class="form-label">Your Name *</label>
            <input name="name" class="form-input" placeholder="e.g. Sara Khan" value="${esc(prof.name || (user && user.name) || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Reviewing</label>
            <select name="target" class="form-select">
              <optgroup label="Clinic Treatments">
                ${services.map(function (s) {
                  return `<option value="service::${esc(s.name)}" ${(draftType === 'service' && draftTarget === s.name) ? 'selected' : ''}>${esc(s.name)}</option>`;
                }).join('')}
              </optgroup>
              <optgroup label="Skincare Products">
                ${products.map(function (p) {
                  return `<option value="product::${esc(p.name)}" ${(draftType === 'product' && draftTarget === p.name) ? 'selected' : ''}>${esc(p.name)}</option>`;
                }).join('')}
              </optgroup>
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label">Your Review *</label>
            <textarea name="comment" class="form-textarea" style="min-height:70px;" placeholder="Share how your skin treatment or product experience felt..." required></textarea>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-sm" style="margin-top:10px;">Submit Review</button>
      </form>

      <div style="margin-top:22px;">
        <h3 class="aa-pf-heading">Recent Patient &amp; Customer Reviews (${reviews.length})</h3>
        ${reviews.slice(0, 6).map(function (r) {
          return `
            <div class="aa-review-card">
              <div class="aa-history-top">
                <strong>${esc(r.name)}</strong>
                <span class="aa-stars-gold">${starsHtml(r.rating)}</span>
              </div>
              <div class="aa-review-tag">${esc(r.target)} &middot; ${fmtDate(r.date)}</div>
              <p class="aa-review-text">${esc(r.comment)}</p>
            </div>
          `;
        }).join('')}
      </div>
    `;

    body.querySelectorAll('.aa-star-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        draftRating = Number(btn.getAttribute('data-star') || 5);
        renderModalBody();
      });
    });

    const revForm = body.querySelector('#aaReviewForm');
    if (revForm) {
      revForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        const fd = new FormData(revForm);
        const name = String(fd.get('name') || '').trim();
        const comment = String(fd.get('comment') || '').trim();
        const rawTarget = String(fd.get('target') || 'service::Aesthetic Aura Clinic');
        const parts = rawTarget.split('::');
        if (!name || !comment) return;
        window.ClinicDB.addReview({
          name: name,
          email: prof.email || (user && user.email) || '',
          type: parts[0] === 'product' ? 'product' : 'service',
          target: parts[1] || rawTarget,
          rating: draftRating,
          comment: comment,
          status: 'approved',
        });
        draftRating = 5;
        if (window.SiteUI && window.SiteUI.showToast) window.SiteUI.showToast('Thank you! Your review has been posted.');
        renderModalBody();
      });
    }
  }

  function openProfileModal(tab, targetType, targetName) {
    ensureModalExists();
    if (tab) activeTab = tab;
    if (targetType) draftType = targetType;
    if (targetName) draftTarget = targetName;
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

  function renderPublicReviewsStrip() {
    const mount = document.getElementById('homeReviewsGrid');
    if (!mount || !window.ClinicDB || !window.ClinicDB.getReviews) return;
    const reviews = window.ClinicDB.getReviews(true).slice(0, 3);
    mount.innerHTML = reviews.map(function (r) {
      return `
        <article class="public-review-card">
          <div class="aa-stars-gold" aria-label="${r.rating} out of 5 stars">${starsHtml(r.rating)}</div>
          <p class="public-review-quote">&ldquo;${esc(r.comment)}&rdquo;</p>
          <div class="public-review-meta">
            <strong>${esc(r.name)}</strong>
            <span>${esc(r.target)}</span>
          </div>
        </article>
      `;
    }).join('');
  }

  window.AAUserProfile = {
    open: openProfileModal,
    close: closeProfileModal,
    startReview: function (type, target) {
      openProfileModal('reviews', type, target);
    },
    getStoredUser: getStoredUser,
    getStoredProfile: getStoredProfile,
    updateHeaderUserButton: updateHeaderUserButton,
    prefillSiteForms: prefillSiteForms,
    renderPublicReviewsStrip: renderPublicReviewsStrip,
  };

  function initProfileOnReady() {
    updateHeaderUserButton();
    prefillSiteForms();
    renderPublicReviewsStrip();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProfileOnReady);
  } else {
    initProfileOnReady();
  }
  window.addEventListener('aa-db-update', function () {
    renderPublicReviewsStrip();
    const modal = document.getElementById('aaProfileModal');
    if (modal && modal.classList.contains('open')) renderModalBody();
  });
})();
