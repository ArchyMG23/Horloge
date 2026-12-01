import { useEffect, useRef, useState } from 'react';
import { useClock } from '../context/ClockContext';

interface WorldMapBackdropProps {
  variant?: 'app' | 'desk';
}

const WORLD_MAP_SRC =
  '/assets/aistudio/Download_Free_Vectors__Images__Photos___Videos___Vecteezy_0c43bdd9.jpg';

// Normalized [x, y] coordinates aligned to the realistic Vecteezy world map image (3:2 aspect)
const MAP_HUBS: [number, number][] = [
  [0.18, 0.36], // West North America
  [0.25, 0.38], // New York / East North America
  [0.29, 0.67], // South America (Brazil)
  [0.25, 0.78], // South America (South)
  [0.47, 0.33], // London / Western Europe
  [0.51, 0.35], // Central Europe (Paris/Berlin)
  [0.50, 0.56], // West/Central Africa (Douala)
  [0.55, 0.45], // Cairo / Middle East
  [0.61, 0.47], // Dubai
  [0.68, 0.50], // India
  [0.77, 0.44], // East Asia / Shanghai
  [0.85, 0.40], // Tokyo
  [0.76, 0.59], // Singapore / SE Asia
  [0.84, 0.74], // Australia
  [0.41, 0.21], // Greenland
];

const MAP_ARCS: [number, number, number, number][] = [
  [1, 4, 0.11, 0.0],   // NY -> London
  [1, 5, 0.09, 0.32],  // NY -> Paris/Berlin
  [0, 11, 0.08, 0.18], // West NA -> Tokyo
  [1, 2, 0.1, 0.6],    // NY -> Brazil
  [5, 6, 0.12, 0.14],  // Europe -> Douala
  [4, 8, 0.11, 0.48],  // London -> Dubai
  [5, 10, 0.09, 0.72], // Europe -> Shanghai
  [6, 7, 0.13, 0.4],   // Douala -> Cairo
  [8, 9, 0.14, 0.08],  // Dubai -> India
  [8, 10, 0.1, 0.84],  // Dubai -> Shanghai
  [9, 12, 0.13, 0.28], // India -> SE Asia
  [10, 11, 0.15, 0.55],// Shanghai -> Tokyo
  [12, 13, 0.11, 0.68],// SE Asia -> Australia
  [2, 6, 0.09, 0.9],   // Brazil -> Douala
  [14, 4, 0.1, 0.52],  // Greenland -> London
];

// Soft ambient floating particles
const AMBIENT_NODES = Array.from({ length: 22 }, (_, i) => {
  const s1 = Math.sin((i + 1) * 73.1) * 10000;
  const s2 = Math.sin((i + 1) * 37.9) * 10000;
  return {
    nx: s1 - Math.floor(s1),
    ny: s2 - Math.floor(s2),
    r: 1.5 + (i % 4) * 0.9,
    vx: ((s1 - Math.floor(s1)) - 0.5) * 0.005,
    vy: ((s2 - Math.floor(s2)) - 0.5) * 0.004,
  };
});

export function WorldMapBackdrop({ variant = 'app' }: WorldMapBackdropProps) {
  const { settings, resolvedDark } = useClock();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  const enabled = settings.showWorldMapBackground;
  const isDarkSurface =
    variant === 'desk' ? settings.deskClock.pureBlack || resolvedDark : resolvedDark;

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

    // Project normalized map coordinates using object-cover geometry (source ~1.5:1)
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

      // Animated curved energy arcs & traveling light packets
      for (const [fromIdx, toIdx, speed, phase] of MAP_ARCS) {
        const [x1, y1] = mapPoint(MAP_HUBS[fromIdx][0], MAP_HUBS[fromIdx][1]);
        const [x2, y2] = mapPoint(MAP_HUBS[toIdx][0], MAP_HUBS[toIdx][1]);
        const mx = (x1 + x2) / 2;
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const my = (y1 + y2) / 2 - Math.min(85, dist * 0.25);

        // Subtle cyan connection beam
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.strokeStyle = isDarkSurface
          ? 'rgba(56, 189, 248, 0.22)'
          : 'rgba(83, 111, 232, 0.16)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Moving energy pulse along arc
        const t = (elapsedSec * speed + phase) % 1;
        const inv = 1 - t;
        const px = inv * inv * x1 + 2 * inv * t * mx + t * t * x2;
        const py = inv * inv * y1 + 2 * inv * t * my + t * t * y2;

        const glow = ctx.createRadialGradient(px, py, 0, px, py, 12);
        if (isDarkSurface) {
          glow.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
          glow.addColorStop(0.35, 'rgba(56, 189, 248, 0.5)');
          glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else {
          glow.addColorStop(0, 'rgba(83, 111, 232, 0.7)');
          glow.addColorStop(1, 'rgba(83, 111, 232, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Breathing hub star nodes
      MAP_HUBS.forEach(([nx, ny], idx) => {
        const [x, y] = mapPoint(nx, ny);
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 2.1 + idx * 0.85);
        const haloR = 6 + pulse * 6;
        const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
        if (isDarkSurface) {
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

      // Soft drifting spatial bokeh nodes
      for (const node of AMBIENT_NODES) {
        const ox = (((node.nx + elapsedSec * node.vx) % 1) + 1) % 1;
        const oy = (((node.ny + elapsedSec * node.vy) % 1) + 1) % 1;
        ctx.beginPath();
        ctx.arc(ox * width, oy * height, node.r, 0, Math.PI * 2);
        ctx.fillStyle = isDarkSurface
          ? 'rgba(125, 211, 252, 0.24)'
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
  }, [enabled, isDarkSurface]);

  if (!enabled) return null;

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
        className={`w-full h-full object-cover object-center animate-world-drift transition-opacity duration-700 ${
          imageLoaded ? '' : 'opacity-0'
        } ${
          isDarkSurface
            ? variant === 'desk'
              ? 'opacity-50 blur-[3px]'
              : 'opacity-55 blur-[2.5px]'
            : 'opacity-22 blur-[3px] invert hue-rotate-180 mix-blend-multiply'
        }`}
      />

      {/* Animated Luminous Network Overlay */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full block animate-world-drift ${
          isDarkSurface ? 'blur-[1.5px] opacity-90' : 'blur-[1.5px] opacity-65'
        }`}
      />

      {/* Soft Radial Vignette for Depth & Text Legibility */}
      <div
        className="absolute inset-0"
        style={{
          background: isDarkSurface
            ? variant === 'desk'
              ? 'radial-gradient(circle at 50% 50%, rgba(5, 8, 15, 0.25) 0%, rgba(5, 7, 11, 0.78) 100%)'
              : 'radial-gradient(circle at 55% 45%, rgba(8, 12, 20, 0.25) 0%, rgba(10, 12, 16, 0.74) 100%)'
            : 'radial-gradient(circle at 55% 45%, rgba(245, 245, 247, 0.2) 0%, rgba(245, 245, 247, 0.76) 100%)',
        }}
      />
    </div>
  );
}
