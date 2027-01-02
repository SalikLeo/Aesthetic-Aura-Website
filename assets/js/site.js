/**
 * Aesthetic Aura Clinic — Shared Navigation, Directional 3D Page Transitions,
 * Luxury Micro-Interactions (SpotlightCard, Magnet, FadeContent, Parallax) & Booking Engine
 */

(function () {
  'use strict';

  // ── 1. Hussnain-Style Directional 3D Page-Change Transition & Hover Prefetch ──
  function initPageTransition() {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsViewTransition = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('view-transition-name: aa-nav');

    // Prevent mobile Chrome/Safari from restoring a stale scroll offset or jumping on reload
    try {
      const navEntry = (window.performance && window.performance.getEntriesByType)
        ? window.performance.getEntriesByType('navigation')[0]
        : null;
      const navType = navEntry ? navEntry.type : 'navigate';
      if (!window.location.hash && navType !== 'back_forward') {
        if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
        let userInteracted = false;
        const markInteracted = function () { userInteracted = true; };
        window.addEventListener('touchstart', markInteracted, { passive: true, once: true });
        window.addEventListener('wheel', markInteracted, { passive: true, once: true });
        window.addEventListener('pointerdown', markInteracted, { passive: true, once: true });
        const snapTop = function () {
          if (userInteracted || window.location.hash) return;
          if ((window.scrollY || window.pageYOffset || 0) !== 0) {
            if (window.lenis && typeof window.lenis.scrollTo === 'function') {
              window.lenis.scrollTo(0, { immediate: true });
            } else {
              window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
            }
          }
        };
        snapTop();
        requestAnimationFrame(snapTop);
        window.addEventListener('load', function () {
          setTimeout(snapTop, 60);
        }, { once: true });
      }
    } catch (err) {}

    const PAGE_ORDER = {
      '': 0,
      'index.html': 0,
      'treatments.html': 1,
      'shop.html': 2,
      'product.html': 3,
      'cart.html': 4,
      'checkout.html': 5,
      'blog.html': 6,
      'blog-post.html': 7,
      'book.html': 8,
      'about.html': 9,
      'contact.html': 10,
      'privacy.html': 11,
      'terms.html': 12,
    };

    function getPageRank(urlStr) {
      try {
        const u = new URL(urlStr, window.location.href);
        const file = (u.pathname.split('/').pop() || '').toLowerCase();
        return Object.prototype.hasOwnProperty.call(PAGE_ORDER, file) ? PAGE_ORDER[file] : 1;
      } catch (e) {
        return 1;
      }
    }

    const GROW_ORIGIN_KEY = 'aa_grow_origin_v1';

    function readGrowOrigin() {
      try {
        const raw = sessionStorage.getItem(GROW_ORIGIN_KEY);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (!obj || !obj.clip || Date.now() - Number(obj.ts || 0) > 600000) return null;
        return obj;
      } catch (e) {
        return null;
      }
    }

    function applyGrowVars(origin) {
      const root = document.documentElement;
      if (!origin) return;
      root.style.setProperty('--aa-grow-clip', origin.clip);
      root.style.setProperty('--aa-grow-ox', origin.ox || '50%');
      root.style.setProperty('--aa-grow-oy', origin.oy || '50%');
    }

    function normalizeUrlKey(urlStr) {
      try {
        const u = new URL(urlStr, window.location.href);
        return u.pathname.toLowerCase() + u.search.toLowerCase();
      } catch (e) {
        return String(urlStr || '').toLowerCase();
      }
    }

    function saveGrowOrigin(cardEl, destUrl) {
      if (!cardEl || !destUrl) return null;
      const rect = cardEl.getBoundingClientRect();
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const top = Math.max(0, Math.min(vh, rect.top));
      const left = Math.max(0, Math.min(vw, rect.left));
      const right = Math.max(0, Math.min(vw, vw - rect.right));
      const bottom = Math.max(0, Math.min(vh, vh - rect.bottom));
      const radius = getComputedStyle(cardEl).borderRadius || '12px';
      const clipRadius = radius === '0px' ? '12px' : radius;
      const ox = (((rect.left + rect.width / 2) / vw) * 100).toFixed(2) + '%';
      const oy = (((rect.top + rect.height / 2) / vh) * 100).toFixed(2) + '%';
      const origin = {
        clip: `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${clipRadius})`,
        ox: ox,
        oy: oy,
        srcKey: normalizeUrlKey(window.location.href),
        destKey: normalizeUrlKey(destUrl.href),
        destHref: destUrl.pathname.split('/').pop() + destUrl.search,
        ts: Date.now(),
      };
      try { sessionStorage.setItem(GROW_ORIGIN_KEY, JSON.stringify(origin)); } catch (e) {}
      applyGrowVars(origin);
      return origin;
    }

    function pulseReturnedCard(origin) {
      if (reducedMotion || !origin || !origin.destKey) return;
      setTimeout(function () {
        const matchLink = Array.from(document.querySelectorAll('a[href]')).find(function (a) {
          if (normalizeUrlKey(a.href) === origin.destKey) return true;
          const href = a.getAttribute('href') || '';
          return Boolean(origin.destHref && (href === origin.destHref || href.endsWith('/' + origin.destHref)));
        });
        const card = matchLink && matchLink.closest('.product-card, .treatment-card, .bento-featured, .blog-card, .blog-featured-card, .specialty-card, .home-cat-card, .exp-conversion-bar, .exp-mob-order');
        if (!card) return;
        card.classList.remove('aa-card-return-pulse');
        void card.offsetWidth;
        card.classList.add('aa-card-return-pulse');
        setTimeout(function () { card.classList.remove('aa-card-return-pulse'); }, 1150);
      }, 120);
    }

    function resolveNavDirection(fromUrl, toUrl) {
      const origin = readGrowOrigin();
      const fromKey = normalizeUrlKey(fromUrl);
      const toKey = normalizeUrlKey(toUrl);
      if (origin && toKey === origin.destKey && fromKey === origin.srcKey) {
        return { dir: 'grow-in', origin: origin };
      }
      if (origin && fromKey === origin.destKey && toKey === origin.srcKey) {
        return { dir: 'grow-out', origin: origin };
      }
      const fromRank = getPageRank(fromUrl);
      const toRank = getPageRank(toUrl);
      return { dir: toRank < fromRank ? 'back' : 'forward', origin: null };
    }

    let storedDir = 'forward';
    try {
      storedDir = sessionStorage.getItem('aa_nav_dir') || 'forward';
    } catch (e) {}
    const initialOrigin = readGrowOrigin();
    if (initialOrigin && (storedDir === 'grow-in' || storedDir === 'grow-out')) {
      applyGrowVars(initialOrigin);
    }
    document.documentElement.dataset.navDir = storedDir;

    function triggerFallbackSwap(dir) {
      if (reducedMotion || !document.body) return;
      // Never put opacity/transform on <body> during reload (breaks ScrollTrigger position:fixed pinning)
      try {
        const navEntry = (window.performance && window.performance.getEntriesByType)
          ? window.performance.getEntriesByType('navigation')[0]
          : null;
        if (navEntry && navEntry.type === 'reload') return;
        if (document.documentElement.dataset.heroStyle === 'exploded') return;
      } catch (e) {}
      const clsMap = {
        'grow-in': 'aa-fallback-grow-in',
        'grow-out': 'aa-fallback-grow-out',
        'back': 'aa-fallback-enter-back',
        'forward': 'aa-fallback-enter-forward',
      };
      const cls = clsMap[dir] || 'aa-fallback-enter-forward';
      document.body.classList.remove('aa-fallback-enter-forward', 'aa-fallback-enter-back', 'aa-fallback-grow-in', 'aa-fallback-grow-out');
      void document.body.offsetWidth;
      document.body.classList.add(cls);
      setTimeout(function () {
        if (document.body) document.body.classList.remove(cls);
      }, 640);
    }

    window.addEventListener('pageswap', function (e) {
      if (!e.activation || !e.activation.entry) return;
      const resolved = resolveNavDirection(window.location.href, e.activation.entry.url);
      if (resolved.origin) applyGrowVars(resolved.origin);
      document.documentElement.dataset.navDir = resolved.dir;
      try { sessionStorage.setItem('aa_nav_dir', resolved.dir); } catch (err) {}
    });

    window.addEventListener('pagereveal', function (e) {
      let dir = 'forward';
      let matchedOrigin = null;
      try { dir = sessionStorage.getItem('aa_nav_dir') || 'forward'; } catch (err) {}
      if (window.navigation && window.navigation.activation && window.navigation.activation.from) {
        const resolved = resolveNavDirection(window.navigation.activation.from.url, window.location.href);
        dir = resolved.dir;
        matchedOrigin = resolved.origin;
      } else {
        const storedOrigin = readGrowOrigin();
        const curKey = normalizeUrlKey(window.location.href);
        if (storedOrigin && curKey === storedOrigin.destKey && dir === 'grow-in') matchedOrigin = storedOrigin;
        else if (storedOrigin && curKey === storedOrigin.srcKey) { dir = 'grow-out'; matchedOrigin = storedOrigin; }
      }
      if (matchedOrigin) applyGrowVars(matchedOrigin);
      document.documentElement.dataset.navDir = dir;
      try { sessionStorage.setItem('aa_nav_dir', dir); } catch (err) {}

      if (!e.viewTransition) {
        triggerFallbackSwap(dir);
      }
      if (dir === 'grow-out' && matchedOrigin) {
        pulseReturnedCard(matchedOrigin);
        try { sessionStorage.removeItem(GROW_ORIGIN_KEY); } catch (err) {}
      }
    });

    function mountProgressAndListeners() {
      if (!reducedMotion && (!supportsViewTransition || !('onpagereveal' in window) || window.location.protocol === 'file:')) {
        triggerFallbackSwap(storedDir);
        if (storedDir === 'grow-out' && initialOrigin) {
          pulseReturnedCard(initialOrigin);
          try { sessionStorage.removeItem(GROW_ORIGIN_KEY); } catch (err) {}
        }
      }

      let bar = document.getElementById('aaNavProgress');
      if (!bar && document.body) {
        bar = document.createElement('div');
        bar.id = 'aaNavProgress';
        bar.className = 'aa-nav-progress';
        bar.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bar);
      }

      window.addEventListener('pageshow', function (ev) {
        if (bar) bar.classList.remove('is-active');
        document.querySelectorAll('.aa-card-launching').forEach(function (el) { el.classList.remove('aa-card-launching'); });
        if (ev.persisted) {
          const origin = readGrowOrigin();
          if (origin && normalizeUrlKey(window.location.href) === origin.srcKey) {
            pulseReturnedCard(origin);
          }
        }
      });

      if (window.__aaNavPerfBound) return;
      window.__aaNavPerfBound = true;
      const prefetched = new Set();

      function getInternalUrl(link) {
        if (!link) return null;
        const href = link.getAttribute('href') || '';
        if (
          !href ||
          href.startsWith('#') ||
          href.startsWith('mailto:') ||
          href.startsWith('tel:') ||
          href.startsWith('javascript:') ||
          href.includes('admin') ||
          link.target === '_blank' ||
          link.hasAttribute('download')
        ) return null;
        let dest;
        try { dest = new URL(href, window.location.href); } catch (err) { return null; }
        if (dest.origin !== window.location.origin) return null;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) return null;
        return dest;
      }

      function prefetchLink(e) {
        const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        const dest = getInternalUrl(link);
        if (!dest || prefetched.has(dest.href)) return;
        prefetched.add(dest.href);
        const hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = dest.href;
        hint.as = 'document';
        document.head.appendChild(hint);
      }

      document.addEventListener('pointerenter', prefetchLink, true);
      document.addEventListener('touchstart', prefetchLink, { passive: true, capture: true });

      document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        const dest = getInternalUrl(link);
        if (!dest) return;

        // Detect click on a product, treatment, blog, or category card (unified shared-origin grow-in / grow-out animation)
        const destFile = (dest.pathname.split('/').pop() || '').toLowerCase();
        const isGrowDest = destFile === 'product.html' || destFile === 'book.html' || destFile === 'blog-post.html' || destFile === 'treatments.html' || destFile === 'shop.html';
        const growCard = isGrowDest
          ? (link.closest('.product-card, .treatment-card, .bento-featured, .blog-card, .blog-featured-card, .specialty-card, .home-cat-card, .exp-conversion-bar, .exp-mob-order') ||
             ((link.classList.contains('ms-hero-circle') || link.classList.contains('ms-piece-pill') || (destFile === 'product.html' && (link.id === 'expHeroSecondaryBtn' || link.id === 'msHeroSecondaryBtn'))) ? link : null))
          : null;

        if (growCard && !reducedMotion) {
          saveGrowOrigin(growCard, dest);
          growCard.classList.add('aa-card-launching');
          document.documentElement.dataset.navDir = 'grow-in';
          try { sessionStorage.setItem('aa_nav_dir', 'grow-in'); } catch (err) {}
          if (bar) bar.classList.add('is-active');
          return;
        }

        const resolved = resolveNavDirection(window.location.href, dest.href);
        if (resolved.origin) applyGrowVars(resolved.origin);
        document.documentElement.dataset.navDir = resolved.dir;
        try { sessionStorage.setItem('aa_nav_dir', resolved.dir); } catch (err) {}
        if (bar) bar.classList.add('is-active');
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountProgressAndListeners);
    } else {
      mountProgressAndListeners();
    }
  }

  // Bind View Transition direction immediately before first paint / pagereveal
  initPageTransition();

  // ── 2. Shared Header & Footer ──
  function getActivePage() {
    const path = window.location.pathname;
    if (path.endsWith('treatments.html')) return 'treatments.html';
    if (path.endsWith('shop.html') || path.endsWith('product.html') || path.endsWith('cart.html') || path.endsWith('checkout.html')) return 'shop.html';
    if (path.endsWith('blog.html') || path.endsWith('blog-post.html')) return 'blog.html';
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
      address: 'Ground Floor, Shop #1, City Center Plaza, Gate #1, New City Phase 2, Wah Cantt, Punjab 47040',
      hours: 'Mon – Sat · 11:00 AM – 8:00 PM',
    };
    const esc = window.ClinicDB ? window.ClinicDB.escapeHtml : function (s) { return String(s || ''); };
    const active = getActivePage();

    const waSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42zM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.89-9.88 9.89zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z"/></svg>`;
    const waDirectUrl = `https://wa.me/${esc(cfg.whatsapp)}?text=${encodeURIComponent('Assalam-o-Alaikum Aesthetic Aura Clinic! I would like to book an appointment or ask about a treatment.')}`;

    const headerTarget = document.getElementById('siteHeader');
    if (headerTarget) {
      headerTarget.innerHTML = `
        <a href="#mainContent" class="skip-link">Skip to main content</a>
        <div class="aa-scroll-progress" id="aaScrollProgress" aria-hidden="true"></div>
        <div class="pill-header-wrapper">
          <nav class="pill-navbar" id="mainSiteHeader" aria-label="Primary Navigation">
            <a href="index.html" class="brand-link" aria-label="${esc(cfg.clinicName)} Home">
              <img src="assets/images/logo.jpeg" alt="${esc(cfg.clinicName)} logo" class="brand-mark" width="40" height="40">
              <span class="brand-words">
                <span class="brand-name">${esc(cfg.clinicName)}</span>
                <span class="brand-sub">${esc(cfg.subtitle)}</span>
              </span>
            </a>

            <div class="header-nav">
              <a href="index.html" class="nav-link ${active === 'index.html' ? 'active' : ''}">Home</a>
              <a href="treatments.html" class="nav-link ${active === 'treatments.html' ? 'active' : ''}">Treatments</a>
              <a href="shop.html" class="nav-link ${active === 'shop.html' ? 'active' : ''}">Shop</a>
              <a href="blog.html" class="nav-link ${active === 'blog.html' ? 'active' : ''}">Blog</a>
              <a href="about.html" class="nav-link ${active === 'about.html' ? 'active' : ''}">About Dr. Maryum</a>
              <a href="contact.html" class="nav-link ${active === 'contact.html' ? 'active' : ''}">Contact</a>
            </div>

            <div class="header-actions">
              <button type="button" class="pill-cart-btn" id="openProfileModalBtn" title="My Account &amp; Orders" aria-label="Open account profile" onclick="window.AAUserProfile && window.AAUserProfile.open('profile')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </button>
              <button type="button" class="pill-cart-btn" id="openCartDrawerBtn" title="Shopping Bag" aria-label="Open shopping bag" onclick="SiteUI.openCartDrawer(this)">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                <span class="pill-cart-badge tabular" id="headerCartCount" style="display:none;">0</span>
              </button>
              <a href="${waDirectUrl}" target="_blank" rel="noopener" class="pill-wa-icon-btn" title="Direct WhatsApp (${esc(cfg.phone)})" aria-label="Chat on WhatsApp">
                ${waSvg}
              </a>
              <a href="book.html" class="btn btn-primary btn-sm pill-cta-btn header-cta-desktop rb-magnet">Book Appointment</a>
              <button type="button" class="mobile-menu-btn" id="openMobileNav" aria-label="Open menu" aria-expanded="false" aria-controls="mobileNavDrawer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </button>
            </div>
          </nav>
        </div>

        <button type="button" class="floating-cart-btn" id="floatingCartBtn" title="View Shopping Bag" aria-label="Open shopping bag" onclick="SiteUI.openCartDrawer(this)">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <span class="floating-cart-badge tabular" id="floatingCartCount">0</span>
        </button>

        <a href="${waDirectUrl}" target="_blank" rel="noopener" class="floating-whatsapp-btn rb-magnet" data-magnet-strength="0.18" title="Direct WhatsApp (${esc(cfg.phone)})" aria-label="Direct WhatsApp Contact">
          ${waSvg}
        </a>

        <!-- Slide-Over Luxury Shopping Bag Drawer -->
        <div class="cart-drawer" id="aaCartDrawer" aria-hidden="true" data-lenis-prevent>
          <div class="cart-drawer-backdrop" id="closeCartBackdrop"></div>
          <div class="cart-drawer-panel" role="dialog" aria-modal="true" aria-label="Shopping Bag">
            <div class="cart-drawer-head">
              <div>
                <h2 class="cart-drawer-title">Your Skincare Bag</h2>
                <span class="cart-drawer-count tabular" id="drawerCartSubtitle">0 items</span>
              </div>
              <button type="button" class="cart-close-btn" id="closeCartDrawerBtn" aria-label="Close bag">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div class="cart-drawer-shipping" id="drawerFreeShippingBar"></div>
            <div class="cart-drawer-items" id="drawerCartItems"></div>
            <div class="cart-drawer-foot" id="drawerCartFoot"></div>
          </div>
        </div>

        <div class="mobile-drawer" id="mobileNavDrawer" aria-hidden="true" data-lenis-prevent>
          <div class="mobile-drawer-backdrop" id="closeMobileBackdrop"></div>
          <div class="mobile-drawer-panel" role="dialog" aria-modal="true" aria-label="Navigation Menu">
            <div class="mobile-drawer-top">
              <a href="index.html" class="mobile-drawer-brand" aria-label="${esc(cfg.clinicName)} Home">
                <img src="assets/images/logo.jpeg" alt="${esc(cfg.clinicName)}" class="mobile-drawer-logo" width="38" height="38">
                <span class="mobile-drawer-brand-words">
                  <span class="mobile-drawer-brand-name">${esc(cfg.clinicName)}</span>
                  <span class="mobile-drawer-brand-sub">${esc(cfg.subtitle)}</span>
                </span>
              </a>
              <button type="button" class="cart-close-btn" id="closeMobileNav" aria-label="Close menu">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div class="mobile-drawer-scroll">
              <div class="mobile-drawer-label">Explore Clinic</div>
              <nav class="mobile-drawer-links" aria-label="Mobile Navigation">
                <a href="index.html" class="${active === 'index.html' ? 'active' : ''}">
                  <svg class="md-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  <span class="md-text">Home</span>
                  <svg class="md-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
                </a>
                <a href="treatments.html" class="${active === 'treatments.html' ? 'active' : ''}">
                  <svg class="md-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
                  <span class="md-text">Treatments</span>
                  <svg class="md-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
                </a>
                <a href="shop.html" class="${active === 'shop.html' ? 'active' : ''}">
                  <svg class="md-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                  <span class="md-text">Skincare Shop</span>
                  <svg class="md-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
                </a>
                <a href="blog.html" class="${active === 'blog.html' ? 'active' : ''}">
                  <svg class="md-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                  <span class="md-text">Skin &amp; Laser Blog</span>
                  <svg class="md-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
                </a>
                <a href="about.html" class="${active === 'about.html' ? 'active' : ''}">
                  <svg class="md-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  <span class="md-text">About Dr. Maryum</span>
                  <svg class="md-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
                </a>
                <a href="contact.html" class="${active === 'contact.html' ? 'active' : ''}">
                  <svg class="md-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  <span class="md-text">Contact &amp; Location</span>
                  <svg class="md-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
                </a>
              </nav>

              <button type="button" class="mobile-drawer-profile-btn" onclick="document.getElementById('closeMobileNav').click(); window.AAUserProfile && window.AAUserProfile.open('profile');">
                <span class="md-account-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </span>
                <span class="md-account-copy">
                  <strong>My Account &amp; Orders</strong>
                  <small>Profile, visits &amp; reviews</small>
                </span>
                <svg class="md-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>

            <div class="mobile-drawer-footer">
              <a href="book.html" class="btn btn-primary btn-block">Book Appointment</a>
              <a href="https://wa.me/${esc(cfg.whatsapp)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-block md-wa-btn">${waSvg}<span>WhatsApp ${esc(cfg.phone)}</span></a>
              <div class="mobile-drawer-meta">Mon &ndash; Sat &middot; 11:00 AM &ndash; 8:00 PM &middot; Wah Cantt</div>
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
        syncScrollLock();
      }

      if (openBtn) openBtn.addEventListener('click', function () { setDrawer(true); });
      if (closeBtn) closeBtn.addEventListener('click', function () { setDrawer(false); });
      if (backdrop) backdrop.addEventListener('click', function () { setDrawer(false); });

      const closeCartBtn = document.getElementById('closeCartDrawerBtn');
      const closeCartBg = document.getElementById('closeCartBackdrop');
      if (closeCartBtn) closeCartBtn.addEventListener('click', closeCartDrawer);
      if (closeCartBg) closeCartBg.addEventListener('click', closeCartDrawer);

      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') {
          if (drawer && drawer.classList.contains('open')) setDrawer(false);
          closeCartDrawer();
        }
      });

      refreshCartUI();
    }

    const footerTarget = document.getElementById('siteFooter');
    if (footerTarget) {
      const waFooterUrl = `https://wa.me/${esc(cfg.whatsapp)}?text=${encodeURIComponent('Assalam-o-Alaikum Aesthetic Aura Clinic! I would like to book an appointment or ask about skincare.')}`;
      footerTarget.innerHTML = `
        <footer class="site-footer">
          <div class="footer-glow" aria-hidden="true"></div>
          <div class="site-container footer-inner">
            <!-- Top Editorial Statement Bar (Hussnain-Inspired) -->
            <div class="footer-top-bar">
              <div>
                <div class="footer-eyebrow">AESTHETIC AURA CLINIC &middot; LED BY DR. MARYUM QAZI</div>
                <div class="footer-statement">Safe Skin Care, Natural Results.</div>
              </div>
              <div class="footer-top-actions">
                <a href="treatments.html" class="footer-pill-cta">
                  <span>Explore Treatments</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </a>
                <a href="shop.html" class="footer-pill-cta footer-pill-cta-gold">
                  <span>Explore Products</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </a>
              </div>
            </div>

            <!-- Main 4-Column Architectural Grid -->
            <div class="footer-grid">
              <!-- Col 1: Brand Identity, Contact & Social Icons -->
              <div>
                <div class="footer-brand">
                  <img src="assets/images/logo.jpeg" alt="${esc(cfg.clinicName)} logo" width="46" height="46">
                  <div>
                    <div class="footer-brand-name">${esc(cfg.clinicName)}</div>
                    <div class="footer-brand-sub">${esc(cfg.subtitle)}</div>
                  </div>
                </div>
                <p class="footer-bio">
                  Skin care, gentle laser treatments, and daily skincare in New City Phase 2, Wah Cantt.
                </p>

                <ul class="footer-contact-icons">
                  <li>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    <span>${esc(cfg.shortAddress || cfg.address)}</span>
                  </li>
                  <li>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    <a href="tel:${esc(cfg.phone.replace(/\s+/g, ''))}" class="tabular">${esc(cfg.phone)}</a>
                  </li>
                  <li>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                    <a href="mailto:${esc(cfg.email || 'appointments@aestheticauraclinic.pk')}">${esc(cfg.email || 'appointments@aestheticauraclinic.pk')}</a>
                  </li>
                </ul>

                <div class="footer-social-row">
                  <a href="${esc(cfg.instagram)}" target="_blank" rel="noopener" class="footer-social-btn" aria-label="Instagram ${esc(cfg.instagramHandle)}">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                  </a>
                  <a href="${waFooterUrl}" target="_blank" rel="noopener" class="footer-social-btn" aria-label="WhatsApp Clinic">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                  </a>
                  <a href="mailto:${esc(cfg.email || 'appointments@aestheticauraclinic.pk')}" class="footer-social-btn" aria-label="Email Clinic">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                  </a>
                </div>
              </div>

              <!-- Col 2: Treatments -->
              <div class="footer-col">
                <h3>Our Treatments</h3>
                <ul class="footer-links">
                  <li><a href="treatments.html?dept=Facials%20%26%20Glow">Signature HydraFacial</a></li>
                  <li><a href="treatments.html?dept=Laser%20Treatments">Q-Switch Laser Toning</a></li>
                  <li><a href="treatments.html?dept=Skin%20Rejuvenation">PRP Face &amp; Hair</a></li>
                  <li><a href="treatments.html?dept=Clinical%20Dermatology">Acne &amp; Melasma Care</a></li>
                  <li><a href="treatments.html">View All Treatments</a></li>
                </ul>
              </div>

              <!-- Col 3: Useful Links -->
              <div class="footer-col">
                <h3>Useful Links</h3>
                <ul class="footer-links">
                  <li><a href="shop.html">Skincare &amp; Beauty Shop</a></li>
                  <li><a href="blog.html">Skin &amp; Laser Journal</a></li>
                  <li><a href="about.html">About Dr. Maryum Qazi</a></li>
                  <li><a href="book.html">Book Appointment</a></li>
                  <li><a href="contact.html">Contact &amp; Location</a></li>
                </ul>
              </div>

              <!-- Col 4: Direct Clinic Concierge Card -->
              <div class="footer-concierge-card">
                <span class="footer-concierge-eyebrow">Visit or Call Us</span>
                <h3 class="footer-concierge-title">Visit or Book Direct</h3>
                <p class="footer-concierge-desc">
                  Open ${esc(cfg.hours)} at New City Phase 2, Wah Cantt. Free skincare delivery across Pakistan above Rs. 5,000.
                </p>
                <a href="${waFooterUrl}" target="_blank" rel="noopener" class="footer-wa-pill-btn">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                  <span>Book on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <!-- Monumental GPU-Composited Translucent Watermark Word -->
          <div class="footer-watermark" aria-hidden="true">
            <svg class="footer-watermark-svg" viewBox="0 0 1440 164" preserveAspectRatio="xMidYMid meet" role="presentation" aria-hidden="true">
              <defs>
                <linearGradient id="aaFooterSheenGrad" x1="0%" y1="0%" x2="100%" y2="0%" gradientTransform="rotate(14 0.5 0.5)">
                  <stop offset="0%" stop-color="#8C6720" stop-opacity="0"/>
                  <stop offset="22%" stop-color="#8C6720" stop-opacity="0.55"/>
                  <stop offset="42%" stop-color="#BD8F32" stop-opacity="0.96"/>
                  <stop offset="50%" stop-color="#F0D48A" stop-opacity="1"/>
                  <stop offset="58%" stop-color="#BD8F32" stop-opacity="0.96"/>
                  <stop offset="78%" stop-color="#8C6720" stop-opacity="0.55"/>
                  <stop offset="100%" stop-color="#8C6720" stop-opacity="0"/>
                </linearGradient>
                <clipPath id="aaFooterTextClip">
                  <text x="720" y="132" text-anchor="middle" font-family="Marcellus, Georgia, serif" font-size="132" letter-spacing="10">AESTHETIC AURA</text>
                </clipPath>
              </defs>
              <g clip-path="url(#aaFooterTextClip)">
                <rect x="0" y="0" width="1440" height="164" fill="rgba(255,255,255,0.068)"/>
                <rect class="footer-watermark-sheen" x="0" y="-18" width="600" height="200" fill="url(#aaFooterSheenGrad)"/>
              </g>
            </svg>
          </div>

          <div class="site-container footer-bottom-wrap">
            <div class="footer-bottom">
              <div class="footer-bottom-copy">
                <span>&copy; ${new Date().getFullYear()} ${esc(cfg.clinicName)} ${esc(cfg.subtitle)}. All rights reserved.</span>
                <span class="footer-credit">Designed by PrimeSoft: <a href="https://wa.me/923095369472" target="_blank" rel="noopener">0309-5369472</a></span>
              </div>
              <div class="footer-bottom-links">
                <a href="privacy.html">Privacy Policy</a>
                <span class="footer-dot" aria-hidden="true">&middot;</span>
                <a href="terms.html">Clinic Terms</a>
              </div>
            </div>
          </div>
        </footer>
      `;
    }

    // Pause continuous glow animations when hero/footer are offscreen to save GPU/battery
    if ('IntersectionObserver' in window) {
      const sheenTargets = [
        document.getElementById('msHero'),
        document.querySelector('.site-footer'),
      ].filter(Boolean);
      if (sheenTargets.length) {
        const io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
          });
        }, { rootMargin: '120px 0px' });
        sheenTargets.forEach(function (el) { io.observe(el); });
      }
    }
  }

  // ── 2B. Slide-Over Mini Cart Drawer (Storefront toast disabled) ──
  function showToast() {
    // Storefront floating toast notifications intentionally disabled
  }

  let isCartDirty = true;

  function syncScrollLock() {
    const mobileDrawer = document.getElementById('mobileNavDrawer');
    const cartDrawer = document.getElementById('aaCartDrawer');
    const shouldLock =
      (mobileDrawer && mobileDrawer.classList.contains('open')) ||
      (cartDrawer && cartDrawer.classList.contains('open'));
    const html = document.documentElement;
    const isLocked = html.classList.contains('drawer-scroll-locked');

    if (shouldLock && !isLocked) {
      const sbw = Math.max(0, window.innerWidth - html.clientWidth);
      html.style.setProperty('--sb-comp', sbw + 'px');
      html.classList.add('drawer-scroll-locked');
      if (window.lenis && typeof window.lenis.stop === 'function') window.lenis.stop();
    } else if (!shouldLock && isLocked) {
      html.classList.remove('drawer-scroll-locked');
      html.style.removeProperty('--sb-comp');
      if (window.lenis && typeof window.lenis.start === 'function') window.lenis.start();
    }
  }

  let _cartMorphOriginEl = null;
  let _cartMorphBusy = false;

  function getCartMorphGeometry(panel, originEl) {
    const pw = panel.offsetWidth || Math.min(440, window.innerWidth);
    const ph = panel.offsetHeight || window.innerHeight;
    const panelFinalLeft = window.innerWidth - pw;
    const br = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : null;
    const cx = br ? (br.left + br.width / 2) - panelFinalLeft : pw - 47;
    const cy = br ? (br.top + br.height / 2) : ph - 109;
    return {
      cx: Math.round(Math.max(0, Math.min(pw, cx))),
      cy: Math.round(Math.max(0, Math.min(ph, cy))),
      br: br,
    };
  }

  function spawnCartBloomRipple(originEl) {
    if (!originEl || !originEl.getBoundingClientRect) return;
    const br = originEl.getBoundingClientRect();
    const ring = document.createElement('span');
    ring.className = 'aa-cart-bloom-ring';
    ring.style.left = (br.left + br.width / 2).toFixed(1) + 'px';
    ring.style.top = (br.top + br.height / 2).toFixed(1) + 'px';
    ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring);
    if (typeof ring.animate === 'function') {
      ring.animate(
        [
          { transform: 'scale(0.45)', opacity: 0.85 },
          { transform: 'scale(2.8)', opacity: 0 },
        ],
        { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
    }
    setTimeout(function () { ring.remove(); }, 460);
  }

  function cancelCartAnims(panel, backdrop) {
    if (panel && panel.getAnimations) {
      panel.getAnimations().forEach(function (a) { a.cancel(); });
    }
    if (backdrop && backdrop.getAnimations) {
      backdrop.getAnimations().forEach(function (a) { a.cancel(); });
    }
  }

  function openCartDrawer(originEl) {
    const drawer = document.getElementById('aaCartDrawer');
    if (!drawer || drawer.classList.contains('open') || _cartMorphBusy) return;
    if (isCartDirty) {
      refreshCartUI();
      isCartDirty = false;
    }

    const panel = drawer.querySelector('.cart-drawer-panel');
    const backdrop = drawer.querySelector('.cart-drawer-backdrop');
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const anchorEl = (originEl && originEl.getBoundingClientRect)
      ? originEl
      : (document.getElementById('floatingCartBtn')?.classList.contains('is-visible')
          ? document.getElementById('floatingCartBtn')
          : document.getElementById('openCartDrawerBtn'));

    const html = document.documentElement;
    if (!html.classList.contains('drawer-scroll-locked')) {
      const sbw = Math.max(0, window.innerWidth - html.clientWidth);
      html.style.setProperty('--sb-comp', sbw + 'px');
      html.classList.add('drawer-scroll-locked');
      if (window.lenis && typeof window.lenis.stop === 'function') window.lenis.stop();
    }

    drawer.setAttribute('aria-hidden', 'false');
    drawer.dataset.aaMorphOpen = '1';
    _cartMorphOriginEl = anchorEl || null;

    if (!panel || reducedMotion || typeof panel.animate !== 'function') {
      drawer.classList.add('open');
      return;
    }

    _cartMorphBusy = true;
    cancelCartAnims(panel, backdrop);
    if (anchorEl) spawnCartBloomRipple(anchorEl);

    const geom = getCartMorphGeometry(panel, anchorEl);
    panel.style.transformOrigin = `${geom.cx}px ${geom.cy}px`;
    drawer.classList.add('open');

    if (backdrop) {
      backdrop.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
    }

    // Pure GPU compositor transform + opacity (zero clip-path mask thrashing, silky 60/120fps)
    const openAnim = panel.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(0.18)', opacity: 0 },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      ],
      { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );

    const doneOpen = function () {
      openAnim.cancel();
      if (backdrop && backdrop.getAnimations) {
        backdrop.getAnimations().forEach(function (a) { a.cancel(); });
      }
      _cartMorphBusy = false;
    };
    openAnim.onfinish = doneOpen;
    setTimeout(function () { if (_cartMorphBusy) doneOpen(); }, 420);
  }

  function closeCartDrawer() {
    const drawer = document.getElementById('aaCartDrawer');
    if (!drawer || !drawer.classList.contains('open') || _cartMorphBusy) return;

    const panel = drawer.querySelector('.cart-drawer-panel');
    const backdrop = drawer.querySelector('.cart-drawer-backdrop');
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const originRef = _cartMorphOriginEl && _cartMorphOriginEl.isConnected ? _cartMorphOriginEl : null;

    if (!panel || reducedMotion || typeof panel.animate !== 'function') {
      cancelCartAnims(panel, backdrop);
      drawer.classList.remove('open');
      delete drawer.dataset.aaMorphOpen;
      drawer.setAttribute('aria-hidden', 'true');
      _cartMorphOriginEl = null;
      syncScrollLock();
      return;
    }

    _cartMorphBusy = true;
    cancelCartAnims(panel, backdrop);
    const geom = getCartMorphGeometry(panel, originRef);
    panel.style.transformOrigin = `${geom.cx}px ${geom.cy}px`;

    if (backdrop) {
      backdrop.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 240, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
      );
    }

    // Smooth pure-GPU shrink back toward the cart icon, then instant hide (zero slide-right!)
    const closeAnim = panel.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        { transform: 'translate3d(0, 0, 0) scale(0.18)', opacity: 0 },
      ],
      { duration: 260, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
    );

    const doneClose = function () {
      cancelCartAnims(panel, backdrop);
      panel.style.transformOrigin = '';
      drawer.classList.remove('open');
      delete drawer.dataset.aaMorphOpen;
      drawer.setAttribute('aria-hidden', 'true');
      _cartMorphOriginEl = null;
      _cartMorphBusy = false;
      syncScrollLock();
      if (originRef && originRef.classList && originRef.classList.contains('is-visible')) {
        originRef.classList.remove('aa-cart-bump');
        void originRef.offsetWidth;
        originRef.classList.add('aa-cart-bump');
        setTimeout(function () { originRef.classList.remove('aa-cart-bump'); }, 500);
      }
    };
    closeAnim.onfinish = doneClose;
    setTimeout(function () { if (_cartMorphBusy) doneClose(); }, 320);
  }

  function refreshCartUI() {
    if (!window.ClinicDB || !window.ClinicDB.getCartTotals) return;
    isCartDirty = false;
    const esc = window.ClinicDB.escapeHtml;
    const fmtRs = window.ClinicDB.formatCurrency;
    const totals = window.ClinicDB.getCartTotals();

    const badge = document.getElementById('headerCartCount');
    if (badge) {
      badge.textContent = String(totals.count);
      badge.style.display = totals.count > 0 ? 'inline-flex' : 'none';
    }

    const floatCartBtn = document.getElementById('floatingCartBtn');
    const floatCartCount = document.getElementById('floatingCartCount');
    if (floatCartCount) {
      floatCartCount.textContent = String(totals.count);
    }
    if (floatCartBtn) {
      floatCartBtn.classList.toggle('is-visible', totals.count > 0);
      floatCartBtn.setAttribute('aria-hidden', totals.count > 0 ? 'false' : 'true');
    }

    const subEl = document.getElementById('drawerCartSubtitle');
    if (subEl) subEl.textContent = `${totals.count} ${totals.count === 1 ? 'item' : 'items'}`;

    const shipBar = document.getElementById('drawerFreeShippingBar');
    if (shipBar) {
      if (totals.count === 0) {
        shipBar.innerHTML = `<span>Free delivery across Pakistan on orders over ${fmtRs(totals.freeThreshold)}</span>`;
      } else if (totals.remainingForFree > 0) {
        const pct = Math.min(100, Math.round((totals.subtotal / totals.freeThreshold) * 100));
        shipBar.innerHTML = `
          <span>Add <strong>${fmtRs(totals.remainingForFree)}</strong> more for free delivery</span>
          <div class="ship-meter"><span style="width:${pct}%"></span></div>
        `;
      } else {
        shipBar.innerHTML = `
          <span style="color:#166534; font-weight:600;">Free delivery across Pakistan unlocked</span>
          <div class="ship-meter"><span style="width:100%; background:#166534;"></span></div>
        `;
      }
    }

    const listEl = document.getElementById('drawerCartItems');
    const footEl = document.getElementById('drawerCartFoot');
    if (!listEl || !footEl) return;

    if (!totals.items.length) {
      listEl.innerHTML = `
        <div class="cart-drawer-empty">
          <h3>Your bag is empty</h3>
          <p>Browse our sunscreens, serums, moisturizers, and laser aftercare.</p>
          <a href="shop.html" class="btn btn-primary btn-sm" onclick="SiteUI.closeCartDrawer()">Browse Skincare Shop</a>
        </div>
      `;
      footEl.innerHTML = '';
      return;
    }

    listEl.innerHTML = totals.items.map(function (it) {
      const vArg = encodeURIComponent(it.variant_size || '');
      return `
        <div class="drawer-item">
          <a href="product.html?slug=${encodeURIComponent(it.slug)}" class="drawer-item-img">
            <img src="${esc(it.image)}" alt="${esc(it.name)}" width="72" height="86">
          </a>
          <div class="drawer-item-body">
            <a href="product.html?slug=${encodeURIComponent(it.slug)}" class="drawer-item-name">${esc(it.name)}</a>
            <div class="drawer-item-meta">${esc(it.category)}${it.size ? ' · ' + esc(it.size) : ''}</div>
            <div class="drawer-item-bottom">
              <div class="qty-stepper qty-stepper-sm">
                <button type="button" aria-label="Decrease quantity" onclick="SiteUI.updateDrawerQty(${it.product_id}, ${it.quantity - 1}, decodeURIComponent('${vArg}'))">&minus;</button>
                <span class="tabular">${it.quantity}</span>
                <button type="button" aria-label="Increase quantity" onclick="SiteUI.updateDrawerQty(${it.product_id}, ${it.quantity + 1}, decodeURIComponent('${vArg}'))">&plus;</button>
              </div>
              <strong class="tabular">${fmtRs(it.price * it.quantity)}</strong>
              <button type="button" class="drawer-remove-btn" aria-label="Remove item" onclick="SiteUI.updateDrawerQty(${it.product_id}, 0, decodeURIComponent('${vArg}'))">Remove</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    footEl.innerHTML = `
      <div class="drawer-summary-row"><span>Subtotal</span><strong class="tabular">${fmtRs(totals.subtotal)}</strong></div>
      <div class="drawer-summary-row"><span>Delivery</span><strong class="tabular">${totals.shipping === 0 ? 'Free' : fmtRs(totals.shipping)}</strong></div>
      <div class="drawer-summary-total"><span>Total</span><strong class="tabular">${fmtRs(totals.total)}</strong></div>
      <div class="drawer-foot-actions">
        <a href="checkout.html" class="btn btn-primary btn-block">Proceed to Checkout</a>
        <a href="cart.html" class="btn btn-outline btn-block">View Full Bag</a>
      </div>
    `;
  }

  let _lastClickedAddEl = null;
  let _cartBumpTimer = null;

  if (!window.__aaAddOriginBound) {
    window.__aaAddOriginBound = true;
    document.addEventListener('click', function (ev) {
      const btn = ev.target && ev.target.closest ? ev.target.closest('button, a') : null;
      if (btn) _lastClickedAddEl = btn;
    }, true);
  }

  function triggerCartLandingPulse(cartBtn) {
    const floatBtn = document.getElementById('floatingCartBtn');
    const targets = [cartBtn, floatBtn].filter(Boolean);
    targets.forEach(function (el) {
      el.classList.remove('aa-cart-bump');
      void el.offsetWidth;
      el.classList.add('aa-cart-bump');
    });
    clearTimeout(_cartBumpTimer);
    _cartBumpTimer = setTimeout(function () {
      targets.forEach(function (el) {
        el.classList.remove('aa-cart-bump');
      });
    }, 520);
  }

  function flyToCart(originEl, product, onArrive) {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cartBtn = document.getElementById('openCartDrawerBtn');
    const drawerOpen = (document.getElementById('aaCartDrawer') || {}).classList?.contains('open');

    if (
      reducedMotion ||
      drawerOpen ||
      !originEl ||
      !originEl.isConnected ||
      !cartBtn ||
      typeof Element.prototype.animate !== 'function'
    ) {
      if (onArrive) onArrive();
      return 0;
    }

    const startRect = originEl.getBoundingClientRect();
    const endRect = cartBtn.getBoundingClientRect();
    if (!startRect.width || !endRect.width) {
      if (onArrive) onArrive();
      return 0;
    }

    const startX = startRect.left + startRect.width / 2;
    const startY = startRect.top + startRect.height / 2;
    const endX = endRect.left + endRect.width / 2;
    const endY = endRect.top + endRect.height / 2;

    const isHeroExploded = Boolean(originEl.closest && originEl.closest('#expHero'));
    const imgSrc = isHeroExploded
      ? 'assets/images/hero-exploded/bottle.webp'
      : ((product && (product.image || (Array.isArray(product.images) && product.images[0]))) || '');

    const flyer = document.createElement('div');
    flyer.className = 'aa-fly-to-cart' + (isHeroExploded ? ' is-cutout' : '');
    flyer.setAttribute('aria-hidden', 'true');
    if (imgSrc) {
      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = '';
      img.decoding = 'async';
      flyer.appendChild(img);
    } else {
      flyer.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
    }
    document.body.appendChild(flyer);

    // Quadratic Bezier arc peaking upward for graceful floating feel
    const dx = endX - startX;
    const dy = endY - startY;
    const lift = Math.min(185, Math.max(72, Math.abs(dx) * 0.22 + 60));
    const ctrlX = startX + dx * 0.42;
    const ctrlY = Math.min(startY, endY) - lift;

    function quad(t, p0, p1, p2) {
      const inv = 1 - t;
      return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
    }

    const duration = 680;
    const keyframes = [
      { transform: `translate3d(${startX.toFixed(1)}px, ${startY.toFixed(1)}px, 0) scale(0.72) rotate(0deg)`, opacity: 0.45, offset: 0 },
      { transform: `translate3d(${quad(0.18, startX, ctrlX, endX).toFixed(1)}px, ${quad(0.18, startY, ctrlY, endY).toFixed(1)}px, 0) scale(1.16) rotate(-8deg)`, opacity: 1, offset: 0.18 },
      { transform: `translate3d(${quad(0.48, startX, ctrlX, endX).toFixed(1)}px, ${quad(0.48, startY, ctrlY, endY).toFixed(1)}px, 0) scale(1.04) rotate(5deg)`, opacity: 1, offset: 0.48 },
      { transform: `translate3d(${quad(0.80, startX, ctrlX, endX).toFixed(1)}px, ${quad(0.80, startY, ctrlY, endY).toFixed(1)}px, 0) scale(0.60) rotate(10deg)`, opacity: 0.92, offset: 0.80 },
      { transform: `translate3d(${endX.toFixed(1)}px, ${endY.toFixed(1)}px, 0) scale(0.24) rotate(14deg)`, opacity: 0.12, offset: 1 },
    ];

    const anim = flyer.animate(keyframes, {
      duration: duration,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    });

    // Brief subtle gold landing ring at the cart button
    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      flyer.remove();
      triggerCartLandingPulse(cartBtn);
      const ring = document.createElement('span');
      ring.className = 'aa-cart-arrive-ring';
      ring.style.left = endX.toFixed(1) + 'px';
      ring.style.top = endY.toFixed(1) + 'px';
      ring.setAttribute('aria-hidden', 'true');
      document.body.appendChild(ring);
      setTimeout(function () { ring.remove(); }, 520);
      if (onArrive) onArrive();
    }

    anim.onfinish = finish;
    anim.oncancel = finish;
    setTimeout(finish, duration + 80);
    return duration;
  }

  function quickAddToCart(productId, qty, _openDrawer, variantSize, sourceEl) {
    if (!window.ClinicDB || !window.ClinicDB.addToCart) return;
    const res = window.ClinicDB.addToCart(productId, qty || 1, variantSize || '');
    if (!res.ok) {
      showToast(res.error || 'Could not add item');
      return;
    }

    const originEl = sourceEl || _lastClickedAddEl;
    const flightMs = flyToCart(originEl, res.product, function () {
      refreshCartUI();
    });

    if (flightMs === 0) {
      refreshCartUI();
    }

    showToast(`Added ${res.product.name}${res.variantSize ? ' (' + res.variantSize + ')' : ''} to bag`);
  }

  function updateDrawerQty(productId, qty, variantSize) {
    if (!window.ClinicDB) return;
    window.ClinicDB.updateCartQty(productId, qty, variantSize || '');
    refreshCartUI();
  }

  // ── 3. Luxury Micro-Interactions (React Bits + MotionSites inspired) ──
  function initLuxuryMotion() {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    const isMobile = window.innerWidth <= 768;

    // Header Scroll Elevation + Thin Reading Progress Bar (rAF-throttled + cached docHeight — zero layout thrash)
    let cachedDocH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let lastScrolledState = null;
    let chromeTicking = false;

    function updateDocHeight() {
      cachedDocH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    }

    function syncScrollChrome() {
      chromeTicking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      const isScrolled = y > 24;
      if (isScrolled !== lastScrolledState) {
        lastScrolledState = isScrolled;
        const header = document.getElementById('mainSiteHeader');
        if (header) header.classList.toggle('is-scrolled', isScrolled);
      }
      const prog = document.getElementById('aaScrollProgress');
      if (prog) {
        const ratio = Math.max(0, Math.min(1, y / cachedDocH));
        prog.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    }

    if (!window.__aaScrollChromeBound) {
      window.__aaScrollChromeBound = true;
      window.addEventListener('scroll', function () {
        if (!chromeTicking) {
          chromeTicking = true;
          requestAnimationFrame(syncScrollChrome);
        }
      }, { passive: true });
      window.addEventListener('resize', updateDocHeight, { passive: true });
      window.addEventListener('load', updateDocHeight, { passive: true });
    }
    updateDocHeight();
    syncScrollChrome();

    const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

    // React Bits FadeContent Staggered Scroll Reveal (fallback when GSAP ScrollTrigger is absent)
    const revealTargets = Array.from(document.querySelectorAll(
      '.section-head, .specialty-card, .bento-featured, .treatment-card, .lookbook-stage, .clinic-standard-item, .journey-media, .journey-step, .doctor-photo, .blog-card, .faq-item, .booking-panel, .info-box, .clinic-photo-card, .pillar-row'
    ));

    if (!hasGsap && !reducedMotion && !isMobile && 'IntersectionObserver' in window) {
      if (!window.__aaRevealObserver) {
        window.__aaRevealObserver = new IntersectionObserver(function (entries, obs) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
      }
      revealTargets.forEach(function (el, idx) {
        if (el.dataset.aaRevealBound) return;
        el.dataset.aaRevealBound = '1';
        el.classList.add('aa-reveal');
        const stagger = (idx % 3) * 75;
        el.style.setProperty('--reveal-delay', `${stagger}ms`);
        window.__aaRevealObserver.observe(el);
      });
    } else {
      revealTargets.forEach(function (el) {
        el.classList.remove('aa-reveal');
        el.classList.add('is-visible');
      });
    }

    if (reducedMotion || !isFinePointer) return;

    // React Bits SpotlightCard Cursor Glow on Cards
    document.querySelectorAll('.treatment-card, .specialty-card, .pillar-row, .blog-card, .blog-featured-card, .product-card, .home-cat-card').forEach(function (card) {
      if (card.dataset.aaSpotBound) return;
      card.dataset.aaSpotBound = '1';
      card.addEventListener('mousemove', function (e) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });

    if (hasGsap) {
      if (window.AAMotion && window.AAMotion.refresh) window.AAMotion.refresh();
      return;
    }

    // React Bits Magnetic Pull on Primary CTAs (.rb-magnet) (fallback when GSAP absent)
    document.querySelectorAll('.rb-magnet').forEach(function (btn) {
      if (btn.dataset.aaMagBound) return;
      btn.dataset.aaMagBound = '1';
      const strength = parseFloat(btn.dataset.magnetStrength || '0.2');
      btn.addEventListener('mousemove', function (e) {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
      });
    });

    // Subtle Scroll Parallax on Editorial Clinic Photos & Lookbook (desktop fine-pointer only — zero mobile scroll jank)
    const isMobileParallaxSkip = window.innerWidth <= 991 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    if (!window.__aaParallaxBound && !isMobileParallaxSkip) {
      window.__aaParallaxBound = true;
      let rafPending = false;
      function updateParallax() {
        rafPending = false;
        const vh = window.innerHeight || 800;
        document.querySelectorAll('.doctor-photo, .clinic-photo-card, .lookbook-stage, .journey-media, .bento-featured').forEach(function (box) {
          const img = box.querySelector('img');
          if (!img) return;
          const rect = box.getBoundingClientRect();
          if (rect.bottom < -60 || rect.top > vh + 60) return;
          const progress = (rect.top + rect.height / 2 - vh / 2) / (vh / 2 + rect.height / 2);
          const offsetY = Math.max(-24, Math.min(24, progress * 26));
          img.style.setProperty('--parallax-y', `${offsetY.toFixed(1)}px`);
          img.classList.add('has-scroll-parallax');
        });
      }
      updateParallax();
      window.addEventListener('scroll', function () {
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(updateParallax);
        }
      }, { passive: true });
    }
  }

  // ── 4. Reusable Patient Booking Form Engine ──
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

    if (serviceSelect) {
      const services = window.ClinicDB.getServices(true);
      const urlParams = new URLSearchParams(window.location.search);
      const preselected = (urlParams.get('service') || '').trim();

      // Build concise, easy-to-scan options using the clinic's core specialties
      const simpleOptions = [{ value: 'Dermatology Consultation', label: 'General Consultation' }];
      const seen = new Set(['dermatology consultation', 'general consultation']);

      services.forEach(function (s) {
        const dept = String(s.department || '').trim();
        const key = dept.toLowerCase();
        if (!dept || seen.has(key)) return;
        seen.add(key);
        simpleOptions.push({ value: dept, label: dept });
      });

      // Preserve exact treatment if linked from a specific card (?service=...)
      if (preselected) {
        const preKey = preselected.toLowerCase();
        const matchesExisting = simpleOptions.some(function (o) {
          return o.value.toLowerCase() === preKey || o.label.toLowerCase() === preKey;
        });
        if (!matchesExisting) {
          simpleOptions.splice(1, 0, { value: preselected, label: preselected });
        }
      }

      let matchedValue = 'Dermatology Consultation';
      serviceSelect.innerHTML = simpleOptions.map(function (o, idx) {
        const isMatch = preselected && (o.value.toLowerCase() === preselected.toLowerCase() || o.label.toLowerCase() === preselected.toLowerCase());
        if (isMatch) matchedValue = o.value;
        const sel = isMatch || (!preselected && idx === 0) ? 'selected' : '';
        return `<option value="${esc(o.value)}" ${sel}>${esc(o.label)}</option>`;
      }).join('');
      serviceSelect.value = matchedValue;
      // Guard against browser form-state restoration overriding ?service= param
      requestAnimationFrame(function () {
        if (preselected && serviceSelect.value !== matchedValue) {
          serviceSelect.value = matchedValue;
        }
      });
    }

    if (doctorSelect) {
      const doctors = window.ClinicDB.getDoctors().filter(function (d) { return d.status !== 'inactive'; });
      doctorSelect.innerHTML = doctors.map(function (d) {
        return `<option value="${d.id}">${esc(d.name)}</option>`;
      }).join('');
    }

    if (dateInput) {
      const today = window.ClinicDB.todayISO();
      dateInput.min = today;
      if (!dateInput.value) dateInput.value = today;
    }

    const slots = ['11:00', '12:00', '13:00', '14:00', '16:00', '17:00', '18:00', '19:00'];
    if (slotsContainer && timeHidden) {
      const initial = timeHidden.value || '12:00';
      timeHidden.value = initial;
      slotsContainer.style.display = 'block';
      slotsContainer.innerHTML = `<select class="form-select time-slot-select" aria-label="Preferred Time Slot">${slots.map(function (t) {
        return `<option value="${t}"${t === initial ? ' selected' : ''}>${window.ClinicDB.formatTime12h(t)}</option>`;
      }).join('')}</select>`;

      const sel = slotsContainer.querySelector('select');
      if (sel) {
        sel.addEventListener('change', function () {
          timeHidden.value = sel.value;
        });
      }
    }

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
      const age = (form.querySelector('[name="age"]') || {}).value || '';
      const activeDocs = window.ClinicDB.getDoctors().filter(function (d) { return d.status !== 'inactive'; });
      const doctorId = (doctorSelect && doctorSelect.value) ? doctorSelect.value : ((activeDocs[0] && activeDocs[0].id) || 1);
      const service = serviceSelect ? serviceSelect.value : 'Dermatology Consultation';
      const date = dateInput ? dateInput.value : window.ClinicDB.todayISO();
      const time = timeHidden ? timeHidden.value : '12:00';
      const notes = (form.querySelector('[name="notes"]') || {}).value || '';

      if (name.trim().length < 2) {
        if (errorEl) errorEl.textContent = 'Please enter the patient’s full name.';
        return;
      }
      const formattedPhone = (window.ClinicDB && window.ClinicDB.formatPhone) ? window.ClinicDB.formatPhone(phone) : phone.trim();
      const phoneOk = (window.ClinicDB && window.ClinicDB.isValidPhone) ? window.ClinicDB.isValidPhone(phone) : /^\d{4}-\d{7}$/.test(formattedPhone);
      if (!phoneOk) {
        if (errorEl) errorEl.textContent = 'Please enter a valid 11-digit phone number.';
        return;
      }

      const executeBooking = function () {
        const result = window.ClinicDB.bookFromWebsite({
          name: name.trim(),
          phone: formattedPhone,
          age: age,
          doctor_id: doctorId,
          service: service,
          date: date,
          time: time,
          notes: notes.trim(),
        });

        const app = result.appointment;

        // Remember booking ref & phone in customer profile so it shows up immediately in My Account -> History
        try {
          const refs = JSON.parse(localStorage.getItem('aa_customer_bookings_v1') || '[]');
          if (Array.isArray(refs) && app.booking_ref && !refs.includes(app.booking_ref)) {
            refs.unshift(app.booking_ref);
            localStorage.setItem('aa_customer_bookings_v1', JSON.stringify(refs.slice(0, 40)));
          }
          const prof = JSON.parse(localStorage.getItem('aa_customer_profile_v1') || '{}');
          if (!prof.name) prof.name = name.trim();
          if (!prof.phone) prof.phone = formattedPhone;
          localStorage.setItem('aa_customer_profile_v1', JSON.stringify(prof));
          window.dispatchEvent(new CustomEvent('aa-profile-updated', { detail: prof }));
        } catch (e) {}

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
                Your booking is saved in our clinic schedule and visible in your account. Our reception desk will confirm your slot shortly.
              </p>
              <div class="confirm-details">
                <div class="confirm-row"><span>Reference</span><strong class="tabular">${esc(app.booking_ref)}</strong></div>
                <div class="confirm-row"><span>Patient</span><strong>${esc(app.patient_name)}</strong></div>
                <div class="confirm-row"><span>Phone</span><strong class="tabular">${esc(app.patient_phone)}</strong></div>
                <div class="confirm-row"><span>Treatment</span><strong>${esc(app.service_name)}</strong></div>
                <div class="confirm-row"><span>Date &amp; Time</span><strong class="tabular">${window.ClinicDB.formatDateDisplay(app.date)} · ${window.ClinicDB.formatTime12h(app.time)}</strong></div>
                <div class="confirm-row"><span>Location</span><strong>${esc(settings.shortAddress)}</strong></div>
              </div>
              <div class="booking-confirm-actions">
                <a href="${waHref}" target="_blank" rel="noopener" class="btn btn-whatsapp">Confirm via WhatsApp</a>
                <button type="button" class="btn btn-primary" id="viewProfileBookingBtn_${esc(config.formId)}">View in My Account</button>
                <button type="button" class="btn btn-outline booking-confirm-full" id="bookAnotherBtn_${esc(config.formId)}">Book Another Visit</button>
              </div>
            </div>
          `;

          const viewProfBtn = document.getElementById(`viewProfileBookingBtn_${config.formId}`);
          if (viewProfBtn) {
            viewProfBtn.addEventListener('click', function () {
              if (window.AAUserProfile && window.AAUserProfile.open) {
                window.AAUserProfile.open('orders');
              }
            });
          }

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
      };

      // Show confirmation dialog before finalizing appointment booking
      const prevModal = document.getElementById('aaBookConfirmModal');
      if (prevModal) prevModal.remove();
      const serviceLabel = (serviceSelect && serviceSelect.options[serviceSelect.selectedIndex])
        ? serviceSelect.options[serviceSelect.selectedIndex].text
        : service;
      const modal = document.createElement('div');
      modal.id = 'aaBookConfirmModal';
      modal.className = 'aa-book-confirm-modal open';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Confirm Appointment');
      modal.innerHTML = `
        <div class="aa-book-confirm-backdrop"></div>
        <div class="aa-book-confirm-box">
          <h3>Confirm Your Appointment</h3>
          <p class="aa-book-confirm-sub">Please review your details before sending your booking request.</p>
          <div class="confirm-details" style="margin:14px 0 18px;">
            <div class="confirm-row"><span>Patient</span><strong>${esc(name.trim())}</strong></div>
            <div class="confirm-row"><span>WhatsApp / Mobile</span><strong class="tabular">${esc(formattedPhone)}</strong></div>
            <div class="confirm-row"><span>Treatment</span><strong>${esc(serviceLabel)}</strong></div>
            <div class="confirm-row"><span>Date &amp; Time</span><strong class="tabular">${window.ClinicDB.formatDateDisplay(date)} &middot; ${window.ClinicDB.formatTime12h(time)}</strong></div>
            ${notes.trim() ? `<div class="confirm-row"><span>Notes</span><strong>${esc(notes.trim())}</strong></div>` : ''}
          </div>
          <div class="aa-book-confirm-actions">
            <button type="button" class="btn btn-outline btn-sm" id="aaBookCancelBtn">Edit Details</button>
            <button type="button" class="btn btn-primary btn-sm" id="aaBookProceedBtn">Yes, Confirm Booking</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      const closeConfirm = function () { modal.remove(); };
      modal.querySelector('.aa-book-confirm-backdrop').addEventListener('click', closeConfirm);
      modal.querySelector('#aaBookCancelBtn').addEventListener('click', closeConfirm);
      modal.querySelector('#aaBookProceedBtn').addEventListener('click', function () {
        closeConfirm();
        executeBooking();
      });
    });
  }

  // ── 5. Subtle Mobile Horizontal Category Scroll Slider Indicator ──
  function initScrollRailHints() {
    const lists = document.querySelectorAll('[data-scroll-rail]');
    if (!lists.length) return;

    lists.forEach(function (list) {
      if (list.dataset.railBound === '1') {
        if (list._syncRail) list._syncRail();
        return;
      }
      list.dataset.railBound = '1';

      const rail = document.createElement('div');
      rail.className = 'mobile-cat-rail';
      rail.setAttribute('aria-hidden', 'true');
      const thumb = document.createElement('span');
      thumb.className = 'mobile-cat-rail-thumb';
      rail.appendChild(thumb);
      list.insertAdjacentElement('afterend', rail);

      function syncRail() {
        const scrollW = list.scrollWidth;
        const clientW = list.clientWidth;
        const maxScroll = scrollW - clientW;
        if (window.innerWidth > 960 || maxScroll <= 6) {
          rail.classList.remove('is-visible');
          return;
        }
        rail.classList.add('is-visible');
        const ratio = Math.max(0.24, Math.min(0.75, clientW / scrollW));
        const pct = Math.max(0, Math.min(1, list.scrollLeft / maxScroll));
        const thumbW = ratio * 100;
        const travelPct = pct * (100 - thumbW);
        thumb.style.width = thumbW.toFixed(2) + '%';
        thumb.style.left = travelPct.toFixed(2) + '%';
      }

      list._syncRail = syncRail;
      list.addEventListener('scroll', syncRail, { passive: true });
      window.addEventListener('resize', syncRail, { passive: true });

      if (typeof MutationObserver !== 'undefined') {
        const obs = new MutationObserver(function () {
          requestAnimationFrame(syncRail);
        });
        obs.observe(list, { childList: true });
      }
      requestAnimationFrame(syncRail);
    });
  }

  // ── Persistent Product Favourites (localStorage) ──
  const FAV_STORAGE_KEY = 'aa_favourites_v1';

  function getFavourites() {
    try {
      const raw = localStorage.getItem(FAV_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.map(Number).filter(function (n) { return !isNaN(n) && n > 0; }) : [];
    } catch (e) {
      return [];
    }
  }

  function isFavourite(productId) {
    return getFavourites().includes(Number(productId));
  }

  function saveFavourites(list) {
    try { localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function toggleFavourite(productId) {
    const id = Number(productId);
    if (!id) return false;
    const favs = getFavourites();
    const idx = favs.indexOf(id);
    let added = false;
    if (idx >= 0) {
      favs.splice(idx, 1);
    } else {
      favs.push(id);
      added = true;
    }
    saveFavourites(favs);

    document.querySelectorAll(`.fav-star-btn[data-fav-id="${id}"]`).forEach(function (btn) {
      btn.classList.toggle('is-active', added);
      btn.setAttribute('aria-pressed', added ? 'true' : 'false');
      btn.setAttribute('title', added ? 'Remove from favourites' : 'Add to favourites');
      btn.setAttribute('aria-label', added ? 'Remove from favourites' : 'Add to favourites');
    });

    showToast(added ? 'Added to favourites' : 'Removed from favourites');
    window.dispatchEvent(new CustomEvent('aa-favs-update', { detail: { count: favs.length, id: id, added: added } }));
    return added;
  }

  function favButtonHtml(productId) {
    const id = Number(productId);
    const active = isFavourite(id);
    return `<button type="button" class="fav-star-btn ${active ? 'is-active' : ''}" data-fav-id="${id}" aria-pressed="${active ? 'true' : 'false'}" aria-label="${active ? 'Remove from favourites' : 'Add to favourites'}" title="${active ? 'Remove from favourites' : 'Add to favourites'}" onclick="SiteUI.toggleFavourite(${id})"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></button>`;
  }

  window.SiteUI = {
    renderHeaderFooter: renderHeaderFooter,
    initLuxuryMotion: initLuxuryMotion,
    initBookingForm: initBookingForm,
    initScrollRailHints: initScrollRailHints,
    openCartDrawer: openCartDrawer,
    closeCartDrawer: closeCartDrawer,
    refreshCartUI: refreshCartUI,
    quickAddToCart: quickAddToCart,
    updateDrawerQty: updateDrawerQty,
    showToast: showToast,
    getFavourites: getFavourites,
    isFavourite: isFavourite,
    toggleFavourite: toggleFavourite,
    favButtonHtml: favButtonHtml,
  };

  // Auto-load user profile, Google Sign-In & reviews module on every public page
  function ensureUserProfileScript() {
    if (window.AAUserProfile || document.getElementById('aaUserProfileScript')) return;
    const s = document.createElement('script');
    s.id = 'aaUserProfileScript';
    s.src = 'assets/js/user-profile.js';
    s.defer = true;
    document.body.appendChild(s);
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderHeaderFooter();
    ensureUserProfileScript();
    initLuxuryMotion();
    initScrollRailHints();
    setTimeout(function () {
      initLuxuryMotion();
      initScrollRailHints();
    }, 180);
  });
  window.addEventListener('aa-db-update', function () {
    renderHeaderFooter();
    setTimeout(function () {
      initLuxuryMotion();
      initScrollRailHints();
    }, 100);
  });
  window.addEventListener('aa-cart-update', refreshCartUI);
})();
