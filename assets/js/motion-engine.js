/**
 * Aesthetic Aura Clinic — GSAP 3.15 + ScrollTrigger + Lenis Luxury Motion Engine
 * Restrained, high-craft Swiss-clinical choreography:
 * - Syncs Lenis desktop momentum scroll directly into GSAP ScrollTrigger
 * - Smooth ScrollTrigger section entrances, staggered card cascades & hairline rules
 * - Scrubbed editorial image parallax (GPU transforms only)
 * - Weighted gsap.quickTo magnetic buttons & subtle hover elevation
 * - Full prefers-reduced-motion and mobile instant-readability compliance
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
    const isMobile = window.innerWidth <= 768;

    // 1. Sync Lenis momentum scrolling with GSAP ScrollTrigger
    if (window.lenis && ScrollTrigger && !window.__aaLenisGsapSynced) {
      window.__aaLenisGsapSynced = true;
      window.lenis.on('scroll', ScrollTrigger.update);
    }

    if (reducedMotion) return;

    // 2. Smooth ScrollTrigger Section & Card Choreography (desktop/tablet)
    if (ScrollTrigger && !isMobile) {
      // Hairline section divider sweep
      document.querySelectorAll('.gs-section-rule').forEach(function (rule) {
        if (rule.dataset.gsBound) return;
        rule.dataset.gsBound = '1';
        gsap.fromTo(rule, { scaleX: 0, transformOrigin: 'left center' }, {
          scaleX: 1,
          duration: 1.05,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: rule,
            start: 'top 90%',
            once: true,
          },
        });
      });

      // Editorial section headers: subtle rise & settle
      document.querySelectorAll('.section-head').forEach(function (head) {
        if (head.dataset.gsBound) return;
        head.dataset.gsBound = '1';
        gsap.from(head.children, {
          y: 24,
          opacity: 0,
          duration: 0.82,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: head,
            start: 'top 88%',
            once: true,
          },
        });
      });

      // Staggered card grids (Specialties, Treatments, Standards, Blog, Shop)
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
          y: 28,
          opacity: 0,
          duration: 0.78,
          stagger: 0.085,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: parent,
            start: 'top 86%',
            once: true,
          },
        });
      });

      // Feature showcase frames (Lookbook, Before/After Stage, Journey Media, Doctor Photo, Booking Panel)
      document.querySelectorAll('.bento-featured, .skin-compare-grid, .lookbook-stage, .journey-media, .doctor-photo, .booking-panel').forEach(function (box) {
        if (box.dataset.gsBound) return;
        box.dataset.gsBound = '1';
        gsap.from(box, {
          y: 30,
          opacity: 0,
          duration: 0.92,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: box,
            start: 'top 86%',
            once: true,
          },
        });
      });

      // Scrubbed editorial image parallax (GPU translate only, restrained amplitude)
      document.querySelectorAll('.lookbook-frame img, .journey-media img, .doctor-photo img, .bento-featured img, .clinic-photo-card img').forEach(function (img) {
        if (img.dataset.gsParallax) return;
        img.dataset.gsParallax = '1';
        gsap.fromTo(img,
          { yPercent: -5, scale: 1.09 },
          {
            yPercent: 5,
            scale: 1.09,
            ease: 'none',
            scrollTrigger: {
              trigger: img.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      });

      ScrollTrigger.refresh();
    }

    // 3. Silky GSAP quickTo Magnetic Pull on Primary CTAs (replaces raw transform jump)
    if (isFinePointer) {
      document.querySelectorAll('.rb-magnet').forEach(function (btn) {
        if (btn.dataset.gsMagBound) return;
        btn.dataset.gsMagBound = '1';
        btn.dataset.aaMagBound = '1';
        const strength = parseFloat(btn.dataset.magnetStrength || '0.18');
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.36, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.36, ease: 'power3.out' });

        btn.addEventListener('mousemove', function (e) {
          const rect = btn.getBoundingClientRect();
          xTo((e.clientX - (rect.left + rect.width / 2)) * strength);
          yTo((e.clientY - (rect.top + rect.height / 2)) * strength);
        });
        btn.addEventListener('mouseleave', function () {
          xTo(0);
          yTo(0);
        });
      });
    }
  }

  window.AAMotion = {
    refresh: initGsapMotion,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initGsapMotion();
      setTimeout(initGsapMotion, 220);
    });
  } else {
    initGsapMotion();
  }
  window.addEventListener('aa-db-update', function () {
    setTimeout(initGsapMotion, 120);
  });
})();
