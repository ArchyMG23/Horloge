import { useEffect, useRef, useState } from 'react';
import { useClock } from '../context/ClockContext';

interface WorldMapBackdropProps {
  variant?: 'app' | 'desk';
}

const WORLD_MAP_SRC =
  '/assets/aistudio/Download_Free_Vectors__Images__Photos___Videos___Vecteezy_0c43bdd9.jpg';

const MAP_HUBS: [number, number][] = [
  [0.18, 0.36],
  [0.25, 0.38],
  [0.29, 0.67],
  [0.25, 0.78],
  [0.47, 0.33],
  [0.51, 0.35],
  [0.5, 0.56],
  [0.55, 0.45],
  [0.61, 0.47],
  [0.68, 0.5],
  [0.77, 0.44],
  [0.85, 0.4],
  [0.76, 0.59],
  [0.84, 0.74],
  [0.41, 0.21],
];

const MAP_ARCS: [number, number, number, number][] = [
  [1, 4, 0.11, 0.0],
  [1, 5, 0.09, 0.32],
  [0, 11, 0.08, 0.18],
  [1, 2, 0.1, 0.6],
  [5, 6, 0.12, 0.14],
  [4, 8, 0.11, 0.48],
  [5, 10, 0.09, 0.72],
  [6, 7, 0.13, 0.4],
  [8, 9, 0.14, 0.08],
  [8, 10, 0.1, 0.84],
  [9, 12, 0.13, 0.28],
  [10, 11, 0.15, 0.55],
  [12, 13, 0.11, 0.68],
  [2, 6, 0.09, 0.9],
  [14, 4, 0.1, 0.52],
];

const AMBIENT_NODES = Array.from({ length: 24 }, (_, i) => {
  const s1 = Math.sin((i + 1) * 73.1) * 10000;
  const s2 = Math.sin((i + 1) * 37.9) * 10000;
  return {
    nx: s1 - Math.floor(s1),
    ny: s2 - Math.floor(s2),
    r: 1.4 + (i % 4) * 0.85,
    vx: (s1 - Math.floor(s1) - 0.5) * 0.005,
    vy: (s2 - Math.floor(s2) - 0.5) * 0.004,
  };
});

export function WorldMapBackdrop({ variant = 'app' }: WorldMapBackdropProps) {
  const { settings, resolvedDark, solarState } = useClock();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  const enabled = settings.showWorldMapBackground;
  const isDarkSurface =
    variant === 'desk' ? settings.deskClock.pureBlack || resolvedDark : resolvedDark;

  const { daylightBlend, progress, phase, isDaytime } = solarState;

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const handleResize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const mapPoint = (nx: number, ny: number): [number, number] => {
      const imgAspect = 1.5;
      const viewAspect = width / Math.max(1, height);
      let drawW = width;
      let drawH = height;
      if (viewAspect > imgAspect) {
        drawW = width;
        drawH = width / imgAspect;
      } else {
        drawH = height;
        drawW = height * imgAspect;
      }
      const ox = (width - drawW) / 2;
      const oy = (height - drawH) / 2;
      return [ox + nx * drawW, oy + ny * drawH];
    };

    let rafId: number;
    const startPerf = performance.now();

    const draw = (nowPerf: number) => {
      const elapsedSec = prefersReducedMotion ? 3.5 : (nowPerf - startPerf) / 1000;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Day/Night dynamic celestial aura tracking sun/moon curve across the sky
      const skyX = (0.14 + progress * 0.72) * width;
      const skyY = (0.36 - Math.sin(progress * Math.PI) * 0.24) * height;
      const celestialGlow = ctx.createRadialGradient(
        skyX,
        skyY,
        0,
        skyX,
        skyY,
        Math.max(width, height) * 0.48
      );
      if (isDaytime) {
        celestialGlow.addColorStop(0, `rgba(255, 200, 75, ${isDarkSurface ? 0.16 : 0.28})`);
        celestialGlow.addColorStop(0.45, `rgba(56, 189, 248, ${isDarkSurface ? 0.08 : 0.14})`);
        celestialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        celestialGlow.addColorStop(0, 'rgba(165, 180, 252, 0.2)');
        celestialGlow.addColorStop(0.45, 'rgba(79, 70, 229, 0.1)');
        celestialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = celestialGlow;
      ctx.fillRect(0, 0, width, height);

      // Animated curved energy arcs (warm gold/amber in day, cool cyan/indigo at night)
      for (const [fromIdx, toIdx, speed, arcPhase] of MAP_ARCS) {
        const [x1, y1] = mapPoint(MAP_HUBS[fromIdx][0], MAP_HUBS[fromIdx][1]);
        const [x2, y2] = mapPoint(MAP_HUBS[toIdx][0], MAP_HUBS[toIdx][1]);
        const mx = (x1 + x2) / 2;
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const my = (y1 + y2) / 2 - Math.min(85, dist * 0.25);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.strokeStyle = isDarkSurface
          ? isDaytime
            ? 'rgba(251, 191, 36, 0.22)'
            : 'rgba(56, 189, 248, 0.24)'
          : isDaytime
          ? 'rgba(217, 119, 6, 0.18)'
          : 'rgba(83, 111, 232, 0.18)';
        ctx.lineWidth = 1.15;
        ctx.stroke();

        const t = (elapsedSec * speed + arcPhase) % 1;
        const inv = 1 - t;
        const px = inv * inv * x1 + 2 * inv * t * mx + t * t * x2;
        const py = inv * inv * y1 + 2 * inv * t * my + t * t * y2;

        const glow = ctx.createRadialGradient(px, py, 0, px, py, 12);
        if (isDaytime) {
          glow.addColorStop(0, isDarkSurface ? 'rgba(254, 240, 138, 0.95)' : 'rgba(245, 158, 11, 0.85)');
          glow.addColorStop(0.4, 'rgba(251, 146, 60, 0.45)');
          glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        } else if (isDarkSurface) {
          glow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
          glow.addColorStop(0.35, 'rgba(56, 189, 248, 0.5)');
          glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else {
          glow.addColorStop(0, 'rgba(83, 111, 232, 0.72)');
          glow.addColorStop(1, 'rgba(83, 111, 232, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Breathing hub nodes
      MAP_HUBS.forEach(([nx, ny], idx) => {
        const [x, y] = mapPoint(nx, ny);
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 2.1 + idx * 0.85);
        const haloR = 6 + pulse * 6;
        const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
        if (isDaytime) {
          halo.addColorStop(0, isDarkSurface ? `rgba(254, 243, 199, ${0.7 + pulse * 0.25})` : `rgba(217, 119, 6, ${0.45 + pulse * 0.2})`);
          halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
        } else if (isDarkSurface) {
          halo.addColorStop(0, `rgba(224, 242, 254, ${0.7 + pulse * 0.25})`);
          halo.addColorStop(0.45, `rgba(56, 189, 248, ${0.35 + pulse * 0.2})`);
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else {
          halo.addColorStop(0, `rgba(83, 111, 232, ${0.4 + pulse * 0.2})`);
          halo.addColorStop(1, 'rgba(83, 111, 232, 0)');
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, haloR, 0, Math.PI * 2);
        ctx.fill();
      });

      // Soft drifting spatial bokeh (sun dust by day, stars by night)
      for (const node of AMBIENT_NODES) {
        const ox = (((node.nx + elapsedSec * node.vx) % 1) + 1) % 1;
        const oy = (((node.ny + elapsedSec * node.vy) % 1) + 1) % 1;
        ctx.beginPath();
        ctx.arc(ox * width, oy * height, node.r, 0, Math.PI * 2);
        ctx.fillStyle = isDaytime
          ? isDarkSurface
            ? 'rgba(253, 224, 71, 0.24)'
            : 'rgba(245, 158, 11, 0.18)'
          : isDarkSurface
          ? 'rgba(165, 180, 252, 0.30)'
          : 'rgba(83, 111, 232, 0.14)';
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [enabled, isDarkSurface, isDaytime, progress]);

  if (!enabled) return null;

  // Dynamic sky & day/night background atmosphere
  const skyWash =
    phase === 'dawn' || phase === 'dusk'
      ? isDarkSurface
        ? 'radial-gradient(ellipse at 50% 18%, rgba(249, 115, 22, 0.22) 0%, rgba(124, 58, 237, 0.14) 48%, rgba(8, 10, 18, 0.80) 100%)'
        : 'radial-gradient(ellipse at 50% 15%, rgba(251, 146, 60, 0.24) 0%, rgba(167, 139, 250, 0.14) 48%, rgba(250, 245, 240, 0.72) 100%)'
      : daylightBlend > 0.5
      ? isDarkSurface
        ? 'radial-gradient(ellipse at 50% 15%, rgba(251, 191, 36, 0.14) 0%, rgba(14, 116, 144, 0.14) 50%, rgba(7, 10, 16, 0.76) 100%)'
        : 'radial-gradient(ellipse at 50% 10%, rgba(254, 240, 138, 0.36) 0%, rgba(186, 230, 253, 0.26) 45%, rgba(243, 246, 252, 0.72) 100%)'
      : isDarkSurface
      ? variant === 'desk'
        ? 'radial-gradient(circle at 50% 35%, rgba(30, 41, 82, 0.34) 0%, rgba(5, 7, 12, 0.84) 100%)'
        : 'radial-gradient(circle at 50% 30%, rgba(30, 41, 82, 0.36) 0%, rgba(8, 10, 16, 0.78) 100%)'
      : 'radial-gradient(circle at 50% 35%, rgba(199, 210, 254, 0.28) 0%, rgba(243, 246, 252, 0.76) 100%)';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      {/* Realistic World Map Base Image with soft blur & gentle atmospheric drift */}
      <img
        src={WORLD_MAP_SRC}
        alt=""
        referrerPolicy="no-referrer"
        onLoad={() => setImageLoaded(true)}
        className={`w-full h-full object-cover object-center animate-world-drift transition-all duration-1000 ${
          imageLoaded ? '' : 'opacity-0'
        } ${
          isDarkSurface
            ? variant === 'desk'
              ? 'opacity-50 blur-[3px]'
              : 'opacity-58 blur-[2.5px]'
            : 'opacity-26 blur-[3px] invert hue-rotate-180 mix-blend-multiply'
        }`}
      />

      {/* Animated Luminous Network & Celestial Aura Overlay */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full block animate-world-drift ${
          isDarkSurface ? 'blur-[1px] opacity-95' : 'blur-[1px] opacity-75'
        }`}
      />

      {/* Solar / Lunar Atmospheric Sky Wash */}
      <div
        className="absolute inset-0 transition-all duration-1000"
        style={{ background: skyWash }}
      />
    </div>
  );
}
