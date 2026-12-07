import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.28, 'rgba(255, 255, 255, 0.92)');
    gradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.25)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

interface VoidBackgroundProps {
  animationsEnabled?: boolean;
  showSpatialRings?: boolean;
}

export function VoidBackground({
  animationsEnabled = true,
  showSpatialRings = true,
}: VoidBackgroundProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const enabledRef = useRef<boolean>(animationsEnabled);
  const ringsRef = useRef<boolean>(showSpatialRings);
  const wakeLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    enabledRef.current = animationsEnabled;
    if (wakeLoopRef.current) {
      wakeLoopRef.current();
    }
  }, [animationsEnabled]);

  useEffect(() => {
    ringsRef.current = showSpatialRings;
    if (wakeLoopRef.current) {
      wakeLoopRef.current();
    }
  }, [showSpatialRings]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMotionActive = () => enabledRef.current && !prefersReducedMotion;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 1);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.0115);

    const camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      260
    );
    camera.position.set(0, 0, 32);

    const dotTexture = createDotTexture();

    // 900 animated floating dots across 3D volume
    const dotCount = 900;
    const positions = new Float32Array(dotCount * 3);
    const colors = new Float32Array(dotCount * 3);
    const velocities = new Float32Array(dotCount * 3);
    const phases = new Float32Array(dotCount);

    for (let i = 0; i < dotCount; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 155;
      positions[i3 + 1] = (Math.random() - 0.5) * 105;
      positions[i3 + 2] = -95 + Math.random() * 112;

      const lum = 0.45 + Math.random() * 0.55;
      colors[i3] = lum;
      colors[i3 + 1] = lum;
      colors[i3 + 2] = Math.min(1, lum + 0.04);

      velocities[i3] = (Math.random() - 0.5) * 0.65;
      velocities[i3 + 1] = (Math.random() - 0.5) * 0.55;
      velocities[i3 + 2] = 0.7 + Math.random() * 1.4;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const pointsGeometry = new THREE.BufferGeometry();
    pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pointsGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pointsMaterial = new THREE.PointsMaterial({
      size: 0.72,
      map: dotTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(pointsGeometry, pointsMaterial);
    scene.add(points);

    // Subtle 3D spatial wireframe rings that respond to scroll depth
    const ringGeo1 = new THREE.TorusGeometry(24, 0.045, 8, 96);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.09,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.position.set(0, 0, -42);
    ring1.rotation.set(Math.PI * 0.34, Math.PI * 0.14, 0);
    scene.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(36, 0.04, 8, 112);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xd4d4d8,
      transparent: true,
      opacity: 0.06,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.position.set(0, 0, -56);
    ring2.rotation.set(-Math.PI * 0.25, Math.PI * 0.28, 0);
    scene.add(ring2);

    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      if (!isMotionActive()) return;
      pointer.x = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointer.y = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let targetScrollRatio = 0;
    const updateScrollRatio = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      targetScrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };
    updateScrollRatio();
    window.addEventListener('scroll', updateScrollRatio, { passive: true });

    const handleResize = () => {
      const width = window.innerWidth;
      const height = Math.max(window.innerHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      updateScrollRatio();
      if (!isMotionActive()) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let contextLost = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };

    const handleContextRestored = () => {
      contextLost = false;
      lastTime = performance.now();
      scheduleNextFrame();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const afterDraw = (fn: () => void) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(fn);
        return;
      }
      const rawGl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof rawGl.fenceSync === 'function') {
        const sync = rawGl.fenceSync(rawGl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) rawGl.deleteSync(sync);
      }
      rawGl.flush();
      timeoutId = window.setTimeout(() => {
        if (!disposed && !contextLost) {
          rafId = requestAnimationFrame(fn);
        }
      }, 80);
    };

    const tick = () => {
      if (disposed || contextLost) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const elapsed = now * 0.001;
      const active = isMotionActive();

      if (active) {
        const posAttr = pointsGeometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;

        for (let i = 0; i < dotCount; i++) {
          const i3 = i * 3;
          arr[i3] += velocities[i3] * dt + Math.sin(elapsed * 0.45 + phases[i]) * 0.015;
          arr[i3 + 1] += velocities[i3 + 1] * dt + Math.cos(elapsed * 0.4 + phases[i]) * 0.015;
          arr[i3 + 2] += velocities[i3 + 2] * dt;

          if (arr[i3 + 2] > 24) {
            arr[i3 + 2] = -95;
            arr[i3] = (Math.random() - 0.5) * 155;
            arr[i3 + 1] = (Math.random() - 0.5) * 105;
          }
          if (arr[i3] > 80) arr[i3] = -80;
          if (arr[i3] < -80) arr[i3] = 80;
          if (arr[i3 + 1] > 55) arr[i3 + 1] = -55;
          if (arr[i3 + 1] < -55) arr[i3 + 1] = 55;
        }
        posAttr.needsUpdate = true;

        // Scroll-coupled 3D camera zoom into the void + ring parallax
        const targetZ = 32 - targetScrollRatio * 18;
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, dt);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 3.5, 3, dt);
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          pointer.y * 2.2 - targetScrollRatio * 3.5,
          3,
          dt
        );

        ring1.rotation.z += dt * 0.045;
        ring1.rotation.y = Math.PI * 0.14 + targetScrollRatio * 0.65 + elapsed * 0.025;
        ring2.rotation.z -= dt * 0.035;
        ring2.rotation.x = -Math.PI * 0.25 - targetScrollRatio * 0.45 + elapsed * 0.02;
        camera.lookAt(0, -targetScrollRatio * 2.5, -28);
      } else {
        camera.position.set(0, 0, 32);
        camera.lookAt(0, 0, -28);
      }

      ring1.visible = ringsRef.current;
      ring2.visible = ringsRef.current;

      renderer.render(scene, camera);
      container.dataset.webglReady = 'true';
      container.dataset.webglAnimated = active ? 'true' : 'false';

      if (active) {
        afterDraw(tick);
      }
    };

    const scheduleNextFrame = () => {
      if (disposed || contextLost) return;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    wakeLoopRef.current = scheduleNextFrame;
    scheduleNextFrame();

    return () => {
      disposed = true;
      wakeLoopRef.current = null;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', updateScrollRatio);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      pointsGeometry.dispose();
      pointsMaterial.dispose();
      dotTexture.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 bg-black"
    />
  );
}
