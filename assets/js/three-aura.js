/**
 * Aesthetic Aura Clinic — Ultra-Lightweight Lazy-Loaded Three.js Silk-Light Aura
 * - Dynamically imports three.module.js ONLY when the target band nears viewport (0 KB initial load penalty!)
 * - Skipped cleanly on mobile/touch & Save-Data devices (rich CSS navy gradient renders at 0% GPU)
 * - DPR clamped to 1.0, streamlined 3-octave shader, throttled to ~30fps, auto-paused off-screen
 */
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
    precision lowp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uPointer;
    uniform vec3 uBase;
    uniform vec3 uMid;
    uniform vec3 uGold;

    float wave(vec2 p, float t) {
      float a = sin(p.x * 2.1 + t * 0.45 + cos(p.y * 1.8 - t * 0.32));
      float b = cos(p.y * 2.4 - t * 0.38 + sin(p.x * 1.6 + t * 0.28));
      float c = sin((p.x + p.y) * 1.5 + t * 0.24);
      return (a + b + c) * 0.166 + 0.5;
    }

    void main() {
      vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      vec2 p = (vUv - 0.5) * aspect;
      float t = uTime * 0.45;

      float s1 = wave(p * 1.35, t);
      float s2 = wave(p * 2.1 + vec2(s1 * 0.55, -s1 * 0.45), -t * 0.7);
      float silk = mix(s1, s2, 0.5);

      vec3 col = mix(uBase, uMid, smoothstep(0.18, 0.85, silk));
      col = mix(col, uGold, smoothstep(0.62, 0.92, silk) * 0.24);

      vec2 m = (uPointer - 0.5) * aspect;
      float aura = smoothstep(0.72, 0.0, length(p - m));
      col += uGold * aura * 0.09;

      gl_FragColor = vec4(col, 0.9);
    }
  `;

  async function mountAuraCanvas(host) {
    if (!host || host.dataset.threeMounted) return;
    host.dataset.threeMounted = '1';

    let THREE;
    try {
      THREE = await import('./vendor/three.module.js');
    } catch (e) {
      return;
    }

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 1.2 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uPointer: { value: new THREE.Vector2(0.58, 0.46) },
      uBase: { value: new THREE.Color('#0B182E') },
      uMid: { value: new THREE.Color('#162C52') },
      uGold: { value: new THREE.Color('#D4AF5A') },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
    });

    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

    const targetPointer = new THREE.Vector2(0.58, 0.46);
    let visible = true;
    let rafId = 0;
    let lastDraw = 0;

    function resize() {
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * 0.75));
      const h = Math.max(1, Math.round(rect.height * 0.75));
      renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
      renderer.render(scene, camera);
    }

    function tick(ts) {
      if (!visible) {
        rafId = 0;
        return;
      }
      // Cap smooth slow silk animation to ~30fps to leave 100% headroom for 60/120Hz scrolling
      if (ts - lastDraw >= 32) {
        const dt = lastDraw ? Math.min(0.06, (ts - lastDraw) / 1000) : 0.033;
        lastDraw = ts;
        uniforms.uTime.value += dt;
        uniforms.uPointer.value.lerp(targetPointer, 0.06);
        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(tick);
    }

    resize();
    canvas.classList.add('is-ready');

    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(host);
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
          lastDraw = 0;
          rafId = requestAnimationFrame(tick);
        }
      }, { rootMargin: '80px 0px' });
      io.observe(host);

      document.addEventListener('visibilitychange', function () {
        if (document.hidden && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!document.hidden && visible && !rafId) {
          lastDraw = 0;
          rafId = requestAnimationFrame(tick);
        }
      });

      rafId = requestAnimationFrame(tick);
    }
  }

  function initThreeAuras() {
    const isFine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (window.innerWidth <= 980 || !isFine) return;
    if (navigator.connection && navigator.connection.saveData) return;

    const hosts = document.querySelectorAll('[data-three-aura]');
    if (!hosts.length) return;

    if ('IntersectionObserver' in window) {
      const lazyIO = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            obs.unobserve(entry.target);
            mountAuraCanvas(entry.target);
          }
        });
      }, { rootMargin: '420px 0px' });
      hosts.forEach(function (h) { lazyIO.observe(h); });
    } else {
      hosts.forEach(mountAuraCanvas);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThreeAuras);
  } else {
    initThreeAuras();
  }
})();
