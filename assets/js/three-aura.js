/**
 * Aesthetic Aura Clinic — Subtle Three.js WebGL Silk-Light Aura Shader
 * Inspired by MotionSites Shader Backdrop: slow drifting champagne-gold caustic
 * silk waves over deep clinical navy, heavy pointer momentum (0.04), DPR <= 1.5,
 * auto-paused off-screen via IntersectionObserver, static frame on reduced motion.
 */
import * as THREE from './vendor/three.module.js';

(function () {
  'use strict';

  const VERT = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const FRAG = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uPointer;
    uniform vec3 uBase;
    uniform vec3 uMid;
    uniform vec3 uGold;
    uniform float uAlpha;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.02;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      vec2 uv = vUv;
      vec2 p = (uv - 0.5) * aspect;
      float t = uTime * 0.12;

      // Slow organic silk flow
      vec2 q = vec2(
        fbm(p * 1.45 + vec2(t * 0.7, -t * 0.45)),
        fbm(p * 1.45 + vec2(-t * 0.5, t * 0.6) + vec2(4.2, 1.9))
      );
      float f = fbm(p * 1.85 + q * 1.35 + vec2(t * 0.35, -t * 0.25));

      // Subtle architectural light ribbon
      float ribbon = smoothstep(0.46, 0.76, f);
      vec3 col = mix(uBase, uMid, smoothstep(0.18, 0.82, f));
      col = mix(col, uGold, ribbon * 0.24);

      // Gentle pointer warmth with wide feathered falloff
      vec2 m = (uPointer - 0.5) * aspect;
      float dist = length(p - m);
      float aura = smoothstep(0.75, 0.0, dist);
      col += uGold * aura * 0.11;

      // Subtle film grain to prevent gradient banding
      float grain = (hash(gl_FragCoord.xy + fract(uTime) * 37.0) - 0.5) * 0.022;
      col += grain;

      gl_FragColor = vec4(col, uAlpha);
    }
  `;

  function mountAuraCanvas(host, theme) {
    if (!host || host.dataset.threeMounted) return;
    if (navigator.connection && navigator.connection.saveData) return;
    host.dataset.threeMounted = '1';

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLight = theme === 'light';

    const canvas = document.createElement('canvas');
    canvas.className = 'aa-three-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: false,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch (e) {
      canvas.remove();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 1.4 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uPointer: { value: new THREE.Vector2(0.58, 0.46) },
      uBase: { value: new THREE.Color(isLight ? '#FAF8F5' : '#0B182E') },
      uMid: { value: new THREE.Color(isLight ? '#ECE3D3' : '#162C52') },
      uGold: { value: new THREE.Color(isLight ? '#DFBE74' : '#D4AF5A') },
      uAlpha: { value: isLight ? 0.34 : 0.88 },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    scene.add(quad);

    const targetPointer = new THREE.Vector2(0.58, 0.46);
    let visible = false;
    let rafId = 0;
    let lastTs = 0;

    function resize() {
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
      renderer.render(scene, camera);
    }

    function tick(ts) {
      if (!visible) {
        rafId = 0;
        return;
      }
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      uniforms.uTime.value += dt;
      uniforms.uPointer.value.lerp(targetPointer, 0.04);
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    }

    resize();
    canvas.classList.add('is-ready');

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(resize);
      ro.observe(host);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    if (!reducedMotion) {
      host.addEventListener('pointermove', function (ev) {
        const rect = host.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetPointer.set(
          (ev.clientX - rect.left) / rect.width,
          1.0 - (ev.clientY - rect.top) / rect.height
        );
      }, { passive: true });

      const io = new IntersectionObserver(function (entries) {
        visible = Boolean(entries[0] && entries[0].isIntersecting);
        if (visible && !rafId) {
          lastTs = 0;
          rafId = requestAnimationFrame(tick);
        }
      }, { rootMargin: '120px 0px' });
      io.observe(host);

      document.addEventListener('visibilitychange', function () {
        if (document.hidden && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!document.hidden && visible && !rafId) {
          lastTs = 0;
          rafId = requestAnimationFrame(tick);
        }
      });
    } else {
      renderer.render(scene, camera);
    }
  }

  function initThreeAuras() {
    document.querySelectorAll('[data-three-aura]').forEach(function (el) {
      mountAuraCanvas(el, el.getAttribute('data-three-aura') || 'dark');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThreeAuras);
  } else {
    initThreeAuras();
  }
})();
