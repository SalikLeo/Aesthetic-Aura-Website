/**
 * Aesthetic Aura Clinic — Unified Zero-Lag Motion & Micro-Interaction Engine
 * Powered by:
 *   - GSAP 3.15.1 + ScrollTrigger (choreographed desktop scroll reveals, parallax & magnetic CTAs)
 *   - Lenis 1.3.32 (desktop 60/120Hz momentum glide synced to GSAP ticker; native GPU scroll on mobile)
 *   - Motion 15.0.4 (spring-animated nav glide indicator, alive mobile drawer & cart drawer choreography)
 *   - Anime.js 5.1.0 (tactile favourite heart burst, cart bounce, rating/count roll-ups & pill springs)
 *   - Curated interaction patterns inspired by React Bits, 21st.dev, Bklit UI & Kokonut UI
 *
 * Mobile Performance Contract:
 *   - ZERO scrubbed parallax, ZERO mousemove hover trackers, ZERO blur filters on mobile/touch.
 *   - Uses a single lightweight IntersectionObserver + GPU-only transform/opacity WAAPI reveals on mobile.
 *   - Respects prefers-reduced-motion everywhere.
 */
(function () {
  'use strict';

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function isFinePointerDevice() {
    return Boolean(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  }

  function isMobileViewport() {
    return window.innerWidth <= 900 || !isFinePointerDevice();
  }

  // ── 1. Motion 15.0.4 — Alive Desktop Header Nav Glide Indicator ───────────
  function initAliveNavGlide() {
    if (prefersReducedMotion() || isMobileViewport()) return;
    const nav = document.querySelector('.header-nav');
    if (!nav || nav.dataset.aaNavGlideBound) return;
    const links = Array.from(nav.querySelectorAll('.nav-link'));
    if (!links.length) return;

    nav.dataset.aaNavGlideBound = '1';
    nav.classList.add('has-nav-glide');

    const glide = document.createElement('span');
    glide.className = 'aa-nav-glide';
    glide.setAttribute('aria-hidden', 'true');
    nav.appendChild(glide);

    let activeLink = nav.querySelector('.nav-link.active') || null;
    let hideTimer = null;
    let isHovering = false;

    function moveGlide(target, instant) {
      if (!target) {
        if (window.Motion && window.Motion.animate) {
          window.Motion.animate(glide, { opacity: 0 }, { duration: 0.2 });
        } else {
          glide.style.opacity = '0';
        }
        return;
      }
      const navRect = nav.getBoundingClientRect();
      const linkRect = target.getBoundingClientRect();
      const left = linkRect.left - navRect.left;
      const width = linkRect.width;
      if (width <= 0) return;

      if (instant || !window.Motion || !window.Motion.animate) {
        glide.style.transform = `translate3d(${left.toFixed(1)}px, 0, 0)`;
        glide.style.width = `${width.toFixed(1)}px`;
        glide.style.opacity = '1';
        return;
      }

      window.Motion.animate(
        glide,
        { x: left, width: width, opacity: 1 },
        { type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }
      );
    }

    function syncActiveGlide() {
      if (isHovering) return;
      activeLink = nav.querySelector('.nav-link.active') || null;
      moveGlide(activeLink, true);
    }

    // Position cleanly under current active link after fonts, load, and any header resize/shrink
    requestAnimationFrame(syncActiveGlide);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        requestAnimationFrame(syncActiveGlide);
      });
    }
    window.addEventListener('load', function () {
      requestAnimationFrame(syncActiveGlide);
    }, { once: true });

    if (typeof window.ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(function () {
        syncActiveGlide();
      });
      ro.observe(nav);
    }

    links.forEach(function (link) {
      link.addEventListener('mouseenter', function () {
        isHovering = true;
        clearTimeout(hideTimer);
        moveGlide(link, false);
      });
      link.addEventListener('focus', function () {
        isHovering = true;
        clearTimeout(hideTimer);
        moveGlide(link, false);
      });
    });

    nav.addEventListener('mouseleave', function () {
      isHovering = false;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        activeLink = nav.querySelector('.nav-link.active') || null;
        moveGlide(activeLink, false);
      }, 60);
    });

    window.addEventListener('resize', syncActiveGlide, { passive: true });
  }

  // ── 2. Motion 15.0.4 — Alive Mobile Nav Drawer & Cart Drawer Choreography ─
  function initAliveDrawers() {
    if (prefersReducedMotion()) return;

    function animateItems(nodes, fromX, stepDelay) {
      if (!nodes.length) return;
      if (window.Motion && window.Motion.animate && window.Motion.stagger) {
        window.Motion.animate(
          nodes,
          { x: [fromX, 0], opacity: [0, 1] },
          {
            duration: 0.32,
            delay: window.Motion.stagger(stepDelay, { startDelay: 0.05 }),
            ease: [0.22, 1, 0.36, 1],
          }
        );
      } else {
        nodes.forEach(function (el, idx) {
          if (!el.animate) return;
          el.animate(
            [
              { transform: `translate3d(${fromX}px, 0, 0)`, opacity: 0 },
              { transform: 'translate3d(0, 0, 0)', opacity: 1 },
            ],
            {
              duration: 280,
              delay: 40 + idx * Math.round(stepDelay * 1000),
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'both',
            }
          );
        });
      }
    }

    const mobileDrawer = document.getElementById('mobileNavDrawer');
    if (mobileDrawer && !mobileDrawer.dataset.aaMotionBound) {
      mobileDrawer.dataset.aaMotionBound = '1';
      let wasOpen = mobileDrawer.classList.contains('open');
      new MutationObserver(function () {
        const isOpen = mobileDrawer.classList.contains('open');
        if (isOpen && !wasOpen) {
          const items = Array.from(mobileDrawer.querySelectorAll('.mobile-drawer-links > a, .mobile-drawer-profile-card, .mobile-drawer-footer'));
          animateItems(items, -12, 0.032);
        }
        wasOpen = isOpen;
      }).observe(mobileDrawer, { attributes: true, attributeFilter: ['class'] });
    }

    const cartDrawer = document.getElementById('aaCartDrawer');
    if (cartDrawer && !cartDrawer.dataset.aaMotionBound) {
      cartDrawer.dataset.aaMotionBound = '1';
      let wasOpen = cartDrawer.classList.contains('open');
      new MutationObserver(function () {
        const isOpen = cartDrawer.classList.contains('open');
        if (isOpen && !wasOpen && !cartDrawer.dataset.aaMorphOpen) {
          const items = Array.from(cartDrawer.querySelectorAll('.drawer-item, .cart-drawer-shipping'));
          animateItems(items, 14, 0.036);
        }
        wasOpen = isOpen;
      }).observe(cartDrawer, { attributes: true, attributeFilter: ['class'] });
    }
  }

  // ── 3. Anime.js 5.1.0 — Tactile Micro-Interactions (Heart Burst, Cart Bounce, Counters)
  function spawnGoldSparkBurst(originEl) {
    if (prefersReducedMotion() || !originEl) return;
    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const count = 6;

    for (let i = 0; i < count; i++) {
      const spark = document.createElement('span');
      spark.className = 'aa-spark';
      spark.setAttribute('aria-hidden', 'true');
      spark.style.left = `${cx}px`;
      spark.style.top = `${cy}px`;
      document.body.appendChild(spark);

      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const dist = 18 + (i % 2) * 7;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist;

      if (window.anime && window.anime.waapi && window.anime.waapi.animate) {
        const anim = window.anime.waapi.animate(spark, {
          translate: [`0px 0px`, `${tx.toFixed(1)}px ${ty.toFixed(1)}px`],
          scale: [0.35, 1.15, 0],
          opacity: [1, 1, 0],
          duration: 460,
          ease: 'out(3)',
        });
        if (anim && anim.then) {
          anim.then(function () { spark.remove(); });
        } else {
          setTimeout(function () { spark.remove(); }, 500);
        }
      } else if (spark.animate) {
        const anim = spark.animate(
          [
            { transform: 'translate3d(0,0,0) scale(0.35)', opacity: 1 },
            { transform: `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(0)`, opacity: 0 },
          ],
          { duration: 440, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        anim.onfinish = function () { spark.remove(); };
      } else {
        spark.remove();
      }
    }
  }

  function pulseElement(el, peakScale, durationMs) {
    if (prefersReducedMotion() || !el) return;
    if (window.anime && window.anime.animate) {
      window.anime.animate(el, {
        scale: [1, peakScale || 1.28, 0.94, 1],
        duration: durationMs || 460,
        ease: 'outElastic(1, .65)',
      });
    } else if (el.animate) {
      el.animate(
        [
          { transform: 'scale(1)' },
          { transform: `scale(${peakScale || 1.24})` },
          { transform: 'scale(0.95)' },
          { transform: 'scale(1)' },
        ],
        { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }
  }

  function initAnimeMicroInteractions() {
    if (window.__aaAnimeMicroBound) return;
    window.__aaAnimeMicroBound = true;

    // Favourite Heart Pop + Champagne Sparkle Burst
    document.addEventListener('click', function (ev) {
      const favBtn = ev.target.closest('.fav-star-btn, .fav-btn, .pdp-fav-btn, .card-fav-btn, [data-fav-toggle]');
      if (favBtn) {
        const icon = favBtn.querySelector('svg') || favBtn;
        pulseElement(icon, 1.36, 500);
        // Check on next frame after SiteUI toggles class/aria-pressed
        requestAnimationFrame(function () {
          const isNowFav = favBtn.classList.contains('is-active') ||
                           favBtn.classList.contains('is-fav') ||
                           favBtn.classList.contains('active') ||
                           favBtn.getAttribute('aria-pressed') === 'true';
          if (isNowFav) spawnGoldSparkBurst(favBtn);
        });
        return;
      }

      // Crisp micro-spring on filter pills, category chips, time slots, variants, thumbnails & controls
      const pill = ev.target.closest('.filter-pill, .clinic-map-tab, .ms-mode-btn, .rev-nav-btn, .ms-arrow-btn, .shop-cat-item, .time-slot-btn, .pdp-variant-btn, .pdp-thumb-btn, .qty-stepper button, .faq-trigger');
      if (pill && !prefersReducedMotion()) {
        if (window.anime && window.anime.animate) {
          window.anime.animate(pill, {
            scale: [0.955, 1],
            duration: 280,
            ease: 'out(3)',
          });
        }
      }
    }, { passive: true });

    // Cart Button & Badge Spring Bounce whenever bag updates
    window.addEventListener('aa-cart-update', function () {
      const cartBtn = document.getElementById('openCartDrawerBtn');
      const badge = document.getElementById('headerCartCount');
      if (cartBtn) pulseElement(cartBtn, 1.14, 420);
      if (badge && badge.style.display !== 'none') pulseElement(badge, 1.32, 480);
    });
  }

  // ── 4. Bklit UI / React Bits Inspired Smooth Metric & Rating Roll-Ups ─────
  function initMetricCounters() {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) return;

    const targets = Array.from(document.querySelectorAll('.rev-summary-pill .tabular, [data-count-to]')).filter(function (el) {
      return !el.dataset.aaCountBound;
    });
    if (!targets.length) return;

    if (!window.__aaCountObserver) {
      window.__aaCountObserver = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          obs.unobserve(entry.target);
          const el = entry.target;
          const raw = (el.textContent || '').trim();
          const m = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
          if (!m) return;
          const endVal = parseFloat(m[1]);
          const suffix = m[2] || '';
          const decimals = (m[1].split('.')[1] || '').length;
          if (!Number.isFinite(endVal) || endVal <= 0) return;

          const state = { val: 0 };
          if (window.anime && window.anime.animate) {
            window.anime.animate(state, {
              val: endVal,
              duration: 920,
              ease: 'outExpo',
              onUpdate: function () {
                el.textContent = state.val.toFixed(decimals) + suffix;
              },
              onComplete: function () {
                el.textContent = raw;
              },
            });
          } else if (window.gsap) {
            window.gsap.to(state, {
              val: endVal,
              duration: 0.9,
              ease: 'power3.out',
              onUpdate: function () {
                el.textContent = state.val.toFixed(decimals) + suffix;
              },
              onComplete: function () {
                el.textContent = raw;
              },
            });
          }
        });
      }, { threshold: 0.25 });
    }

    targets.forEach(function (el) {
      el.dataset.aaCountBound = '1';
      window.__aaCountObserver.observe(el);
    });
  }

  // ── 5. Ultra-Lightweight Mobile GPU Reveal (Zero ScrollTrigger Overhead) ──
  function initMobileZeroLagReveals() {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) return;

    const selectors = [
      '.section-head',
      '.clinic-map-head',
      '.rev-head',
      '.home-cat-card',
      '.qual-card',
      '.specialty-card',
      '.treatment-card',
      '.product-card',
      '.blog-card',
      '.clinic-standard-item',
      '.journey-step',
      '.faq-item',
      '.clinic-map-shell',
      '.rev-carousel-wrap',
      '.booking-panel',
      '.info-box-featured',
    ];

    const nodes = Array.from(document.querySelectorAll(selectors.join(','))).filter(function (el) {
      if (el.dataset.aaMobReveal) return false;
      // Never hide elements already in or above the first viewport
      const rect = el.getBoundingClientRect();
      return rect.top > (window.innerHeight || 750) * 0.92;
    });
    if (!nodes.length) return;

    if (!window.__aaMobObserver) {
      window.__aaMobObserver = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          obs.unobserve(el);
          el.classList.add('aa-mob-in');
          el.classList.remove('aa-mob-pre');
        });
      }, { threshold: 0.04, rootMargin: '0px 0px -24px 0px' });
    }

    nodes.forEach(function (el) {
      el.dataset.aaMobReveal = '1';
      el.classList.add('aa-mob-pre');
      window.__aaMobObserver.observe(el);
    });
  }

  // ── 6. GSAP 3.15.1 + ScrollTrigger Desktop Choreography ───────────────────
  function initGsapMotion() {
    initAliveDrawers();
    initAnimeMicroInteractions();
    initMetricCounters();

    const reducedMotion = prefersReducedMotion();
    const isMobile = isMobileViewport();

    if (typeof window.gsap !== 'undefined' && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.ScrollTrigger.config({ ignoreMobileResize: true });
      if (window.lenis && !window.__aaLenisGsapSynced) {
        window.__aaLenisGsapSynced = true;
        window.lenis.on('scroll', window.ScrollTrigger.update);
      }
    }

    if (reducedMotion) return;

    if (isMobile) {
      initMobileZeroLagReveals();
      return;
    }

    initAliveNavGlide();

    if (typeof window.gsap === 'undefined') return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (ScrollTrigger) {
      document.querySelectorAll('.gs-section-rule').forEach(function (rule) {
        if (rule.dataset.gsBound) return;
        rule.dataset.gsBound = '1';
        gsap.fromTo(rule, { scaleX: 0, transformOrigin: 'left center' }, {
          scaleX: 1,
          duration: 0.88,
          ease: 'power3.out',
          clearProps: 'willChange',
          scrollTrigger: { trigger: rule, start: 'top 92%', once: true },
        });
      });

      document.querySelectorAll('.section-head, .clinic-map-head, .rev-head').forEach(function (head) {
        if (head.dataset.gsBound) return;
        head.dataset.gsBound = '1';
        gsap.from(head.children, {
          y: 18,
          opacity: 0,
          duration: 0.68,
          stagger: 0.075,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: head, start: 'top 90%', once: true },
        });
      });

      const gridSelectors = [
        '.home-cat-grid > .home-cat-card',
        '.qual-grid > .qual-card',
        '.specialties-grid > .specialty-card',
        '.bento-subgrid > .treatment-card',
        '.treatments-grid > .treatment-card',
        '.clinic-standards-grid > .clinic-standard-item',
        '.journey-steps > .journey-step',
        '.blog-grid > .blog-card',
        '.shop-grid > .product-card',
        '.faq-list > .faq-item',
      ];

      gridSelectors.forEach(function (sel) {
        const items = Array.from(document.querySelectorAll(sel)).filter(function (el) {
          return !el.dataset.gsBound;
        });
        if (!items.length) return;
        items.forEach(function (el) { el.dataset.gsBound = '1'; });
        const parent = items[0].parentElement;
        gsap.from(items, {
          y: 20,
          opacity: 0,
          duration: 0.64,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: parent, start: 'top 89%', once: true },
        });
      });

      document.querySelectorAll('.bento-featured, .skin-compare-grid, .lookbook-stage, .journey-media, .doctor-photo, .booking-panel, .info-box-featured, .clinic-map-shell, .rev-carousel-wrap').forEach(function (box) {
        if (box.dataset.gsBound) return;
        box.dataset.gsBound = '1';
        gsap.from(box, {
          y: 22,
          opacity: 0,
          duration: 0.74,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: box, start: 'top 89%', once: true },
        });
      });

      // 1:1 Scrubbed parallax (scrub: true avoids double-lerp rubber-banding with Lenis)
      document.querySelectorAll('.lookbook-frame img, .journey-media img, .doctor-photo img, .bento-featured img').forEach(function (img) {
        if (img.dataset.gsParallax) return;
        img.dataset.gsParallax = '1';
        gsap.fromTo(img,
          { yPercent: -3.5, scale: 1.06, force3D: true },
          {
            yPercent: 3.5,
            scale: 1.06,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: img.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      ScrollTrigger.refresh();
    }

    // Weighted GSAP quickTo Magnetic Hover on Primary CTAs
    document.querySelectorAll('.rb-magnet').forEach(function (btn) {
      if (btn.dataset.gsMagBound) return;
      btn.dataset.gsMagBound = '1';
      btn.dataset.aaMagBound = '1';
      const strength = parseFloat(btn.dataset.magnetStrength || '0.14');
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.28, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.28, ease: 'power3.out' });

      btn.addEventListener('mousemove', function (e) {
        const rect = btn.getBoundingClientRect();
        xTo((e.clientX - (rect.left + rect.width / 2)) * strength);
        yTo((e.clientY - (rect.top + rect.height / 2)) * strength);
      }, { passive: true });
      btn.addEventListener('mouseleave', function () {
        xTo(0);
        yTo(0);
      });
    });

    // Subtle rAF-throttled 3D micro-tilt on showcase/category cards (desktop fine pointer only)
    document.querySelectorAll('.home-cat-card, .blog-featured-card, .bento-featured').forEach(function (card) {
      if (card.dataset.aaTiltBound) return;
      card.dataset.aaTiltBound = '1';
      let rafId = null;
      card.addEventListener('mousemove', function (e) {
        if (rafId) return;
        rafId = requestAnimationFrame(function () {
          rafId = null;
          const r = card.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          card.style.transform = `perspective(920px) rotateY(${(nx * 4.5).toFixed(2)}deg) rotateX(${(-ny * 4.5).toFixed(2)}deg) translate3d(0, -3px, 0)`;
        });
      }, { passive: true });
      card.addEventListener('mouseleave', function () {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        card.style.transform = '';
      });
    });
  }

  window.AAMotion = {
    refresh: initGsapMotion,
    sparkBurst: spawnGoldSparkBurst,
    pulse: pulseElement,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initGsapMotion();
    });
  } else {
    initGsapMotion();
  }
  window.addEventListener('aa-db-update', function () {
    setTimeout(initGsapMotion, 120);
  });
})();
