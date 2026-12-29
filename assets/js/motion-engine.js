/**
 * Aesthetic Aura Clinic — Zero-Lag GSAP 3.15 + ScrollTrigger + Lenis Motion Engine
 * - Runs on a single unified rAF ticker with Lenis (zero double-lerp stutter)
 * - Uses GPU-only transform + opacity (zero blur filters or layout reflows)
 * - Lightweight, instant readability on mobile/touch & prefers-reduced-motion
 */
(function () {
  'use strict';

  function initGsapMotion() {
    if (typeof window.gsap === 'undefined') return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    const isMobile = window.innerWidth <= 900 || !isFinePointer;

    // 1. Sync Lenis directly into ScrollTrigger on one unified frame
    if (window.lenis && ScrollTrigger && !window.__aaLenisGsapSynced) {
      window.__aaLenisGsapSynced = true;
      window.lenis.on('scroll', ScrollTrigger.update);
    }

    if (reducedMotion || isMobile) return;

    // 2. Smooth ScrollTrigger Section & Card Choreography (desktop fine pointer only)
    if (ScrollTrigger) {
      document.querySelectorAll('.gs-section-rule').forEach(function (rule) {
        if (rule.dataset.gsBound) return;
        rule.dataset.gsBound = '1';
        gsap.fromTo(rule, { scaleX: 0, transformOrigin: 'left center' }, {
          scaleX: 1,
          duration: 0.9,
          ease: 'power3.out',
          clearProps: 'willChange',
          scrollTrigger: { trigger: rule, start: 'top 92%', once: true },
        });
      });

      document.querySelectorAll('.section-head').forEach(function (head) {
        if (head.dataset.gsBound) return;
        head.dataset.gsBound = '1';
        gsap.from(head.children, {
          y: 20,
          opacity: 0,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: head, start: 'top 90%', once: true },
        });
      });

      const gridSelectors = [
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
          y: 22,
          opacity: 0,
          duration: 0.68,
          stagger: 0.065,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: parent, start: 'top 88%', once: true },
        });
      });

      document.querySelectorAll('.bento-featured, .skin-compare-grid, .lookbook-stage, .journey-media, .doctor-photo, .booking-panel').forEach(function (box) {
        if (box.dataset.gsBound) return;
        box.dataset.gsBound = '1';
        gsap.from(box, {
          y: 24,
          opacity: 0,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: box, start: 'top 88%', once: true },
        });
      });

      // 1:1 Scrubbed parallax (scrub: true avoids double-lerp rubber-banding with Lenis)
      document.querySelectorAll('.lookbook-frame img, .journey-media img, .doctor-photo img, .bento-featured img').forEach(function (img) {
        if (img.dataset.gsParallax) return;
        img.dataset.gsParallax = '1';
        gsap.fromTo(img,
          { yPercent: -4, scale: 1.07, force3D: true },
          {
            yPercent: 4,
            scale: 1.07,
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

    // 3. Weighted GSAP quickTo Magnetic Hover on Primary CTAs
    document.querySelectorAll('.rb-magnet').forEach(function (btn) {
      if (btn.dataset.gsMagBound) return;
      btn.dataset.gsMagBound = '1';
      btn.dataset.aaMagBound = '1';
      const strength = parseFloat(btn.dataset.magnetStrength || '0.14');
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.3, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.3, ease: 'power3.out' });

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
  }

  window.AAMotion = {
    refresh: initGsapMotion,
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
