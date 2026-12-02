import {
  Clock,
  ExternalLink,
  GripHorizontal,
  Moon,
  PictureInPicture2,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { useClock } from '../context/ClockContext';
import { MiniClockMode } from '../types/clock';
import {
  findNextAlarm,
  formatShortDateFrench,
  getSolarLunarState,
  getTimeParts,
  pad2,
} from '../utils/time';
import { AnalogClock } from './AnalogClock';

interface DocumentPictureInPictureApi {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
}

function MiniClockContent({
  mode,
  size,
  onCycleMode,
}: {
  mode: MiniClockMode;
  size: 'sm' | 'md';
  onCycleMode?: () => void;
}) {
  const { now, settings, alarms, resolvedDark } = useClock();
  const parts = getTimeParts(now, settings.use24Hour);
  const solar = getSolarLunarState(now);
  const nextAlarm = findNextAlarm(alarms, now);
  const isLit = settings.adaptiveDayNightDial ? solar.isDaytime : !resolvedDark;

  if (mode === 'analog') {
    const px = size === 'sm' ? 124 : 164;
    return (
      <div className="flex flex-col items-center gap-1.5">
        <AnalogClock
          size={px}
          showSeconds={settings.showSeconds}
          minimal={size === 'sm'}
          onDarkSurface={resolvedDark}
          adaptiveDayNight={settings.adaptiveDayNightDial}
          nextAlarmDate={nextAlarm?.triggerDate ?? null}
        />
        <div className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
          {parts.hours}:{parts.minutes}
          {settings.showSeconds ? `:${parts.seconds}` : ''}
        </div>
      </div>
    );
  }

  if (mode === 'compact') {
    return (
      <button
        type="button"
        onClick={onCycleMode}
        className="text-left flex items-center gap-2.5 px-1"
      >
        <span
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
            isLit
              ? 'bg-amber-500/15 text-amber-500'
              : 'bg-[var(--accent-soft)] text-[var(--accent)]'
          }`}
        >
          {solar.isDaytime ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </span>
        <span className="text-2xl font-light tracking-tight tabular-nums text-[var(--text-primary)]">
          {parts.hours}:{parts.minutes}
          {settings.showSeconds && (
            <span className="text-sm text-[var(--text-secondary)] ml-0.5">
              :{parts.seconds}
            </span>
          )}
        </span>
      </button>
    );
  }

  // Digital form
  return (
    <div className="flex flex-col items-center text-center py-1 px-2">
      <div
        className={`font-clock-mono font-light tracking-tight tabular-nums text-[var(--text-primary)] leading-none ${
          size === 'sm' ? 'text-2xl' : 'text-3xl'
        }`}
      >
        {parts.hours}:{parts.minutes}
        {settings.showSeconds && (
          <span className="text-[var(--text-secondary)] text-lg ml-0.5">
            :{parts.seconds}
          </span>
        )}
      </div>
      <div className="mt-1.5 text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
        <span>{formatShortDateFrench(now)}</span>
        {nextAlarm && (
          <>
            <span>·</span>
            <span className="tabular-nums text-[var(--accent)]">
              {pad2(nextAlarm.triggerDate.getHours())}:
              {pad2(nextAlarm.triggerDate.getMinutes())}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export function MiniClockOverlay() {
  const {
    now,
    settings,
    updateMiniClockPrefs,
    resolvedDark,
    isDeskClockOpen,
    alarms,
  } = useClock();

  const prefs = settings.miniClock;
  const [pipActive, setPipActive] = useState(false);
  const [pipNotice, setPipNotice] = useState<string | null>(null);
  const draggingRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const pipWindowRef = useRef<Window | null>(null);
  const pipRootRef = useRef<Root | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasLoopRef = useRef<number | null>(null);

  // Sync live state into Document Picture-in-Picture window if open
  useEffect(() => {
    const pipWin = pipWindowRef.current;
    const pipRoot = pipRootRef.current;
    if (!pipActive || !pipWin || !pipRoot) return;

    const parts = getTimeParts(now, settings.use24Hour);
    const solar = getSolarLunarState(now);
    const isLit = settings.adaptiveDayNightDial ? solar.isDaytime : !resolvedDark;
    const nextAlarm = findNextAlarm(alarms, now);

    const bg = isLit ? '#F5F6FA' : '#0E1015';
    const fg = isLit ? '#17181C' : '#F5F5F7';
    const muted = isLit ? '#666A75' : '#92949B';
    const accent = isLit ? '#D97706' : '#FFB800';

    pipRoot.render(
      <div
        style={{
          margin: 0,
          width: '100%',
          height: '100%',
          minHeight: '100vh',
          background: bg,
          color: fg,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px',
          boxSizing: 'border-box',
          userSelect: 'none',
        }}
      >
        {prefs.mode === 'analog' ? (
          <AnalogClock
            size={158}
            showSeconds={settings.showSeconds}
            minimal
            onDarkSurface={!isLit}
            adaptiveDayNight={settings.adaptiveDayNightDial}
            nextAlarmDate={nextAlarm?.triggerDate ?? null}
          />
        ) : (
          <div
            style={{
              fontSize: prefs.mode === 'compact' ? '2.1rem' : '2.75rem',
              fontWeight: 300,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
              lineHeight: 1,
            }}
          >
            {parts.hours}:{parts.minutes}
            {settings.showSeconds && (
              <span style={{ color: muted, fontSize: '0.58em', marginLeft: 3 }}>
                :{parts.seconds}
              </span>
            )}
          </div>
        )}

        <div
          style={{
            marginTop: 8,
            fontSize: 12,
            color: muted,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span>{formatShortDateFrench(now)}</span>
          {nextAlarm && (
            <span style={{ color: accent }}>
              · {pad2(nextAlarm.triggerDate.getHours())}:
              {pad2(nextAlarm.triggerDate.getMinutes())}
            </span>
          )}
        </div>

        <div
          style={{
            marginTop: 10,
            display: 'flex',
            gap: 6,
          }}
        >
          {(['digital', 'analog', 'compact'] as MiniClockMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateMiniClockPrefs({ mode: m })}
              style={{
                border: `1px solid ${
                  prefs.mode === m ? accent : 'rgba(128,128,128,0.28)'
                }`,
                background:
                  prefs.mode === m ? 'rgba(255, 184, 0, 0.14)' : 'transparent',
                color: prefs.mode === m ? accent : muted,
                borderRadius: 8,
                padding: '3px 8px',
                fontSize: 11,
                cursor: 'pointer',
              }}
            >
              {m === 'digital' ? 'Num.' : m === 'analog' ? 'Analog.' : 'Mini'}
            </button>
          ))}
        </div>
      </div>
    );
  }, [
    pipActive,
    now,
    prefs.mode,
    settings.use24Hour,
    settings.showSeconds,
    settings.adaptiveDayNightDial,
    resolvedDark,
    alarms,
    updateMiniClockPrefs,
  ]);

  const closeAllPiP = () => {
    if (pipWindowRef.current) {
      try {
        pipWindowRef.current.close();
      } catch {}
      pipWindowRef.current = null;
      pipRootRef.current = null;
    }
    if (canvasLoopRef.current !== null) {
      cancelAnimationFrame(canvasLoopRef.current);
      canvasLoopRef.current = null;
    }
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    }
    setPipActive(false);
  };

  const launchAlwaysOnTopPiP = async () => {
    setPipNotice(null);
    if (pipActive) {
      closeAllPiP();
      return;
    }

    // Path A: Document Picture-in-Picture (Windows Chrome / Edge 116+)
    const docPiP = (window as unknown as {
      documentPictureInPicture?: DocumentPictureInPictureApi;
    }).documentPictureInPicture;

    if (docPiP && typeof docPiP.requestWindow === 'function') {
      try {
        const pipWin = await docPiP.requestWindow({
          width: 260,
          height: 250,
        });
        pipWin.document.body.style.margin = '0';
        const container = pipWin.document.createElement('div');
        pipWin.document.body.appendChild(container);
        pipWindowRef.current = pipWin;
        pipRootRef.current = createRoot(container);
        setPipActive(true);

        pipWin.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          pipRootRef.current = null;
          setPipActive(false);
        });
        return;
      } catch {
        // Fallback to Canvas Video PiP below
      }
    }

    // Path B: Canvas-to-Video Picture-in-Picture (Android Chrome + Desktop fallback)
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof canvas.captureStream !== 'function') {
        throw new Error('PiP non supporté');
      }

      const drawCanvasClock = () => {
        const current = new Date();
        const parts = getTimeParts(current, settings.use24Hour);
        const solar = getSolarLunarState(current);
        const isLit = settings.adaptiveDayNightDial ? solar.isDaytime : !resolvedDark;

        ctx.fillStyle = isLit ? '#F5F6FA' : '#0E1015';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (prefs.mode === 'analog') {
          const cx = 240;
          const cy = 175;
          const r = 112;
          ctx.beginPath();
          ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
          ctx.strokeStyle = isLit ? '#E2E6F0' : '#1E2028';
          ctx.lineWidth = 18;
          ctx.stroke();

          const sec = current.getSeconds() + current.getMilliseconds() / 1000;
          const min = current.getMinutes() + sec / 60;
          const hr = (current.getHours() % 12) + min / 60;

          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            r + 14,
            -Math.PI / 2,
            -Math.PI / 2 + (sec / 60) * Math.PI * 2
          );
          ctx.strokeStyle = '#FFB300';
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fillStyle = isLit ? '#FFFFFF' : '#121318';
          ctx.fill();

          const drawHand = (angleDeg: number, len: number, width: number, color: string) => {
            const rad = ((angleDeg - 90) * Math.PI) / 180;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(rad) * len, cy + Math.sin(rad) * len);
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.stroke();
          };
          drawHand(hr * 30, 56, 7, isLit ? '#17181C' : '#F5F5F7');
          drawHand(min * 6, 86, 4.5, isLit ? '#17181C' : '#F5F5F7');
          if (settings.showSeconds) {
            drawHand(sec * 6, 94, 2.5, '#FF9F0A');
          }
        } else {
          ctx.fillStyle = isLit ? '#17181C' : '#F5F5F7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '300 84px system-ui, -apple-system, sans-serif';
          const text = settings.showSeconds
            ? `${parts.hours}:${parts.minutes}:${parts.seconds}`
            : `${parts.hours}:${parts.minutes}`;
          ctx.fillText(text, 240, 165);

          ctx.fillStyle = isLit ? '#666A75' : '#92949B';
          ctx.font = '400 22px system-ui, -apple-system, sans-serif';
          ctx.fillText(formatShortDateFrench(current), 240, 242);
        }

        canvasLoopRef.current = requestAnimationFrame(drawCanvasClock);
      };

      drawCanvasClock();
      const stream = canvas.captureStream(20);
      const video = videoRef.current || document.createElement('video');
      videoRef.current = video;
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      await video.requestPictureInPicture();
      setPipActive(true);

      video.addEventListener(
        'leavepictureinpicture',
        () => {
          if (canvasLoopRef.current !== null) {
            cancelAnimationFrame(canvasLoopRef.current);
            canvasLoopRef.current = null;
          }
          setPipActive(false);
        },
        { once: true }
      );
    } catch {
      setPipNotice(
        'Votre navigateur actuel bloque la fenêtre flottante système (PiP). Ouvrez l’application directement dans Chrome ou Edge (hors aperçu intégré) pour superposer la mini horloge à toutes vos applications.'
      );
    }
  };

  useEffect(() => {
    return () => {
      if (canvasLoopRef.current !== null) {
        cancelAnimationFrame(canvasLoopRef.current);
      }
      if (pipWindowRef.current) {
        try {
          pipWindowRef.current.close();
        } catch {}
      }
    };
  }, []);

  if (!prefs.open || isDeskClockOpen) return null;

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: prefs.x,
      origY: prefs.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - draggingRef.current.startX;
    const dy = e.clientY - draggingRef.current.startY;
    const maxX = Math.max(12, window.innerWidth - 260);
    const maxY = Math.max(12, window.innerHeight - 180);
    const nextX = Math.max(8, Math.min(maxX, draggingRef.current.origX + dx));
    const nextY = Math.max(8, Math.min(maxY, draggingRef.current.origY + dy));
    updateMiniClockPrefs({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const cycleMode = () => {
    const order: MiniClockMode[] = ['analog', 'digital', 'compact'];
    const idx = order.indexOf(prefs.mode);
    updateMiniClockPrefs({ mode: order[(idx + 1) % order.length] });
  };

  return (
    <aside
      aria-label="Mini horloge flottante"
      style={{
        left: `${Math.min(prefs.x, typeof window !== 'undefined' ? Math.max(12, window.innerWidth - 250) : prefs.x)}px`,
        top: `${Math.min(prefs.y, typeof window !== 'undefined' ? Math.max(12, window.innerHeight - 180) : prefs.y)}px`,
        boxShadow: 'var(--shadow-card)',
      }}
      className="fixed z-40 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] backdrop-blur-xl p-3 select-none min-w-[180px] max-w-[260px]"
    >
      {/* Drag Handle & Controls */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--border-subtle)] cursor-grab active:cursor-grabbing touch-none"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
          <GripHorizontal className="w-3.5 h-3.5" />
          <span>Mini</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={launchAlwaysOnTopPiP}
            title="Superposer sur toutes vos applications (Picture-in-Picture)"
            aria-label="Superposer sur tout l'écran"
            className={`h-7 px-2 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors ${
              pipActive
                ? 'bg-[var(--accent)] text-white dark:text-[#101114]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
            }`}
          >
            {pipActive ? (
              <ExternalLink className="w-3 h-3" />
            ) : (
              <PictureInPicture2 className="w-3 h-3" />
            )}
            <span>{pipActive ? 'Actif' : 'Sur-écran'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateMiniClockPrefs({ open: false })}
            aria-label="Fermer la mini horloge"
            className="h-7 w-7 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Clock Body */}
      <div className="flex justify-center">
        <MiniClockContent
          mode={prefs.mode}
          size={prefs.size}
          onCycleMode={cycleMode}
        />
      </div>

      {/* Form & Size Switcher */}
      <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'analog', label: 'Analog.' },
              { id: 'digital', label: 'Num.' },
              { id: 'compact', label: 'Mini' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => updateMiniClockPrefs({ mode: item.id })}
              className={`px-2 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                prefs.mode === item.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            updateMiniClockPrefs({ size: prefs.size === 'sm' ? 'md' : 'sm' })
          }
          title="Changer la taille"
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1"
        >
          <Clock className="w-2.5 h-2.5" />
          {prefs.size === 'sm' ? 'S' : 'M'}
        </button>
      </div>

      {pipNotice && (
        <p className="mt-2 text-[10px] leading-snug text-amber-500">
          {pipNotice}
        </p>
      )}
    </aside>
  );
}
