import { useEffect, useRef } from 'react';
import { useClock } from '../context/ClockContext';
import { AmbientTrackId } from '../types/clock';

interface AmbientVisualLayerProps {
  variant?: 'app' | 'desk';
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface RainRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  r: number;
  hue: 'emerald' | 'gold';
}

interface Ember {
  x: number;
  y: number;
  vy: number;
  drift: number;
  phase: number;
  r: number;
  life: number;
  maxLife: number;
}

interface WindStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  amp: number;
  freq: number;
  alpha: number;
}

export function AmbientVisualLayer({ variant = 'app' }: AmbientVisualLayerProps) {
  const { ambient, settings, resolvedDark } = useClock();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isDarkSurface =
    variant === 'desk' ? settings.deskClock.pureBlack || resolvedDark : resolvedDark;

  const masterMult = settings.isMuted ? 0 : settings.masterVolume;

  const activeLevels: Record<AmbientTrackId, number> = {
    rain: ambient.activeTracks.rain ? (ambient.volumes.rain ?? 0.65) * masterMult : 0,
    forest: ambient.activeTracks.forest ? (ambient.volumes.forest ?? 0.55) * masterMult : 0,
    ocean: ambient.activeTracks.ocean ? (ambient.volumes.ocean ?? 0.6) * masterMult : 0,
    'white-noise': ambient.activeTracks['white-noise']
      ? (ambient.volumes['white-noise'] ?? 0.45) * masterMult
      : 0,
    fireplace: ambient.activeTracks.fireplace
      ? (ambient.volumes.fireplace ?? 0.6) * masterMult
      : 0,
    'soft-wind': ambient.activeTracks['soft-wind']
      ? (ambient.volumes['soft-wind'] ?? 0.55) * masterMult
      : 0,
  };

  const anyVisible =
    settings.showAmbientVisuals &&
    Object.values(activeLevels).some((v) => v > 0.01);

  const levelsRef = useRef(activeLevels);
  levelsRef.current = activeLevels;

  const darkRef = useRef(isDarkSurface);
  darkRef.current = isDarkSurface;

  useEffect(() => {
    if (!anyVisible) return;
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

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    // Rain state
    const raindrops: RainDrop[] = Array.from({ length: 110 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 14 + Math.random() * 24,
      speed: 420 + Math.random() * 340,
      alpha: 0.14 + Math.random() * 0.28,
    }));
    const ripples: RainRipple[] = [];

    // Forest fireflies
    const fireflies: Firefly[] = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 14,
      phase: Math.random() * Math.PI * 2,
      r: 2.2 + Math.random() * 3.5,
      hue: i % 3 === 0 ? 'gold' : 'emerald',
    }));

    // Fireplace embers
    const spawnEmber = (randomY = false): Ember => ({
      x: width * (0.12 + Math.random() * 0.76),
      y: randomY ? height * (0.35 + Math.random() * 0.65) : height + 10,
      vy: 28 + Math.random() * 52,
      drift: 16 + Math.random() * 28,
      phase: Math.random() * Math.PI * 2,
      r: 1.5 + Math.random() * 2.8,
      life: randomY ? Math.random() * 4 : 0,
      maxLife: 4.5 + Math.random() * 4.5,
    });
    const embers: Ember[] = Array.from({ length: 54 }, () => spawnEmber(true));

    // Soft wind ribbons
    const windStreaks: WindStreak[] = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random() * width,
      y: height * (0.12 + (i / 16) * 0.76),
      len: 160 + Math.random() * 240,
      speed: 75 + Math.random() * 95,
      amp: 8 + Math.random() * 14,
      freq: 0.012 + Math.random() * 0.01,
      alpha: 0.08 + Math.random() * 0.12,
    }));

    let lastPerf = performance.now();
    let rafId: number;

    const render = (nowPerf: number) => {
      const dt = prefersReducedMotion
        ? 0
        : Math.min(0.05, Math.max(0.001, (nowPerf - lastPerf) / 1000));
      lastPerf = nowPerf;
      const elapsed = nowPerf / 1000;

      const levels = levelsRef.current;
      const dark = darkRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. RAIN (Pluie)
      if (levels.rain > 0.01) {
        const intensity = Math.min(1, 0.35 + levels.rain * 0.75);
        ctx.lineCap = 'round';
        for (const drop of raindrops) {
          drop.x -= drop.speed * 0.14 * dt;
          drop.y += drop.speed * dt;
          if (drop.y > height + 20) {
            if (Math.random() < 0.18 && ripples.length < 28) {
              ripples.push({
                x: drop.x,
                y: height * (0.65 + Math.random() * 0.3),
                r: 2,
                maxR: 18 + Math.random() * 22,
                alpha: 0.28 * intensity,
              });
            }
            drop.y = -drop.len;
            drop.x = Math.random() * (width + 120);
          }
          if (drop.x < -40) drop.x = width + 20;

          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x + drop.len * 0.14, drop.y - drop.len);
          ctx.strokeStyle = dark
            ? `rgba(165, 200, 255, ${drop.alpha * intensity})`
            : `rgba(83, 111, 232, ${drop.alpha * intensity * 0.8})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }

        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 34 * dt;
          rp.alpha -= 0.22 * dt;
          if (rp.alpha <= 0 || rp.r >= rp.maxR) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, 0, Math.PI * 2);
          ctx.strokeStyle = dark
            ? `rgba(165, 200, 255, ${rp.alpha})`
            : `rgba(83, 111, 232, ${rp.alpha * 0.8})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // 2. FOREST (Forêt — lucioles et halo végétal doux)
      if (levels.forest > 0.01) {
        const intensity = Math.min(1, 0.35 + levels.forest * 0.75);
        const canopyGlow = ctx.createRadialGradient(
          width * 0.5,
          height * 0.85,
          20,
          width * 0.5,
          height * 0.85,
          Math.max(width, height) * 0.65
        );
        canopyGlow.addColorStop(
          0,
          dark
            ? `rgba(34, 197, 94, ${0.1 * intensity})`
            : `rgba(22, 163, 74, ${0.07 * intensity})`
        );
        canopyGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = canopyGlow;
        ctx.fillRect(0, 0, width, height);

        for (const f of fireflies) {
          f.x += (f.vx + Math.sin(elapsed * 0.8 + f.phase) * 12) * dt;
          f.y += (f.vy + Math.cos(elapsed * 0.65 + f.phase) * 9) * dt;
          if (f.x < -20) f.x = width + 20;
          if (f.x > width + 20) f.x = -20;
          if (f.y < -20) f.y = height + 20;
          if (f.y > height + 20) f.y = -20;

          const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 1.9 + f.phase));
          const rad = f.r * (2.6 + glow * 2.2);
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
          if (f.hue === 'gold') {
            g.addColorStop(0, `rgba(253, 224, 71, ${0.72 * glow * intensity})`);
            g.addColorStop(1, 'rgba(253, 224, 71, 0)');
          } else {
            g.addColorStop(0, `rgba(110, 231, 183, ${0.65 * glow * intensity})`);
            g.addColorStop(1, 'rgba(110, 231, 183, 0)');
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(f.x, f.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. OCEAN (Océan — houles lentes synchronisées)
      if (levels.ocean > 0.01) {
        const intensity = Math.min(1, 0.35 + levels.ocean * 0.75);
        const swell = Math.sin(elapsed * 0.69); // ~9s wave rhythm matching audio LFO
        for (let w = 0; w < 4; w++) {
          const baseY = height * (0.72 + w * 0.065) + swell * (14 - w * 2);
          const amp = 14 + w * 4;
          const speed = (w % 2 === 0 ? 1 : -1) * (0.35 + w * 0.12);
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width; x += 24) {
            const y =
              baseY +
              Math.sin(x * 0.0055 + elapsed * speed + w * 1.4) * amp +
              Math.cos(x * 0.0025 - elapsed * 0.3) * (amp * 0.45);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(width, height);
          ctx.closePath();

          ctx.fillStyle = dark
            ? `rgba(56, 189, 248, ${(0.08 - w * 0.012) * intensity})`
            : `rgba(14, 165, 233, ${(0.07 - w * 0.01) * intensity})`;
          ctx.fill();

          ctx.strokeStyle = dark
            ? `rgba(125, 211, 252, ${(0.18 - w * 0.03) * intensity})`
            : `rgba(83, 111, 232, ${(0.14 - w * 0.02) * intensity})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // 4. WHITE NOISE (Bruit blanc — halo respirant minimaliste)
      if (levels['white-noise'] > 0.01) {
        const intensity = Math.min(1, 0.35 + levels['white-noise'] * 0.75);
        const breath = 0.5 + 0.5 * Math.sin(elapsed * 0.85);
        const cx = width * 0.5;
        const cy = height * 0.5;
        const baseR = Math.min(width, height) * (0.24 + breath * 0.08);

        for (let ring = 0; ring < 3; ring++) {
          const r = baseR + ring * 65 + breath * 18;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle = dark
            ? `rgba(226, 232, 240, ${(0.11 - ring * 0.025) * intensity})`
            : `rgba(83, 111, 232, ${(0.1 - ring * 0.025) * intensity})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, baseR * 1.6);
        aura.addColorStop(
          0,
          dark
            ? `rgba(165, 184, 255, ${0.1 * intensity})`
            : `rgba(83, 111, 232, ${0.06 * intensity})`
        );
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);
      }

      // 5. FIREPLACE (Cheminée — lueur de foyer et braises montantes)
      if (levels.fireplace > 0.01) {
        const intensity = Math.min(1, 0.35 + levels.fireplace * 0.75);
        const flicker = 0.85 + 0.15 * Math.sin(elapsed * 5.2) * Math.cos(elapsed * 3.1);
        const hearth = ctx.createRadialGradient(
          width * 0.5,
          height * 1.02,
          20,
          width * 0.5,
          height * 1.0,
          Math.max(width, height) * 0.58
        );
        hearth.addColorStop(
          0,
          `rgba(251, 146, 60, ${0.26 * flicker * intensity})`
        );
        hearth.addColorStop(
          0.45,
          `rgba(234, 88, 12, ${0.11 * flicker * intensity})`
        );
        hearth.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = hearth;
        ctx.fillRect(0, 0, width, height);

        for (let i = 0; i < embers.length; i++) {
          const e = embers[i];
          e.life += dt;
          e.y -= e.vy * dt;
          e.x += Math.sin(elapsed * 2.4 + e.phase) * e.drift * dt;

          if (e.life >= e.maxLife || e.y < -20) {
            embers[i] = spawnEmber(false);
            continue;
          }

          const progress = e.life / e.maxLife;
          const fade = Math.sin(progress * Math.PI);
          const rad = e.r * (2.5 - progress * 0.8);
          const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, rad);
          g.addColorStop(0, `rgba(254, 215, 170, ${0.9 * fade * intensity})`);
          g.addColorStop(0.45, `rgba(251, 146, 60, ${0.55 * fade * intensity})`);
          g.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(e.x, e.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. SOFT WIND (Vent doux — rubans aériens fluides)
      if (levels['soft-wind'] > 0.01) {
        const intensity = Math.min(1, 0.35 + levels['soft-wind'] * 0.75);
        ctx.lineCap = 'round';
        for (const streak of windStreaks) {
          streak.x += streak.speed * dt;
          if (streak.x - streak.len > width + 40) {
            streak.x = -40;
          }

          ctx.beginPath();
          const steps = 16;
          for (let s = 0; s <= steps; s++) {
            const px = streak.x - (s / steps) * streak.len;
            const py =
              streak.y + Math.sin(px * streak.freq + elapsed * 1.4) * streak.amp;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }

          const grad = ctx.createLinearGradient(
            streak.x - streak.len,
            streak.y,
            streak.x,
            streak.y
          );
          const colorRgb = dark ? '196, 224, 255' : '83, 111, 232';
          grad.addColorStop(0, `rgba(${colorRgb}, 0)`);
          grad.addColorStop(0.5, `rgba(${colorRgb}, ${streak.alpha * intensity})`);
          grad.addColorStop(1, `rgba(${colorRgb}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [anyVisible]);

  if (!anyVisible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[1] pointer-events-none overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block blur-[0.8px] transition-opacity duration-500"
      />
    </div>
  );
}
