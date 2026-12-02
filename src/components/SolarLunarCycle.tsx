import { Moon, Sun, Sunrise, Sunset } from 'lucide-react';
import { useId } from 'react';
import { useClock } from '../context/ClockContext';
import { formatDurationFrench } from '../utils/time';

interface SolarLunarCycleProps {
  variant?: 'embedded' | 'card' | 'desk';
  forceDarkSurface?: boolean;
}

export function SolarLunarCycle({
  variant = 'embedded',
  forceDarkSurface,
}: SolarLunarCycleProps) {
  const uid = useId().replace(/:/g, '');
  const { solarState, settings, updateSettings, resolvedDark } = useClock();
  const darkSurface = forceDarkSurface ?? resolvedDark;

  const {
    isDaytime,
    daylightBlend,
    progress,
    phase,
    sunriseLabel,
    sunsetLabel,
    timeUntilTransitionMs,
  } = solarState;

  const isSolarThemeActive = settings.theme === 'solar';
  const isDesk = variant === 'desk';

  // Dome geometry in viewBox 0 0 640 154
  const startX = 46;
  const endX = 594;
  const horizonY = 124;
  const peakHeight = 88;

  const evalCurve = (t: number) => {
    const clamped = Math.max(0, Math.min(1, t));
    const x = startX + (endX - startX) * clamped;
    const y = horizonY - Math.sin(clamped * Math.PI) * peakHeight;
    return { x, y };
  };

  // Full celestial trajectory
  const fullCurvePoints = Array.from({ length: 49 }, (_, i) => {
    const p = evalCurve(i / 48);
    return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');

  // Progress trail up to current position
  const safeProgress = Math.max(0.015, Math.min(0.985, progress));
  const steps = Math.max(4, Math.round(safeProgress * 48));
  const progressPoints = Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * safeProgress;
    const p = evalCurve(t);
    return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ');

  const bodyPos = evalCurve(safeProgress);
  const zenithPos = evalCurve(0.5);

  // Shaded area under traveled curve down to horizon
  const shadedAreaPath = `${progressPoints} L ${bodyPos.x.toFixed(1)} ${horizonY} L ${startX} ${horizonY} Z`;

  const isDawnOrDusk = phase === 'dawn' || phase === 'dusk';
  const phaseLabel =
    phase === 'day'
      ? 'Course du soleil'
      : phase === 'dawn'
      ? 'Aube · Lever du soleil'
      : phase === 'dusk'
      ? 'Crépuscule · Coucher du soleil'
      : 'Course de la lune';

  const statusText = isDaytime
    ? `Coucher dans ${formatDurationFrench(timeUntilTransitionMs)}`
    : `Lever dans ${formatDurationFrench(timeUntilTransitionMs)}`;

  const arcStartColor = isDaytime ? '#F59E0B' : '#6366F1';
  const arcEndColor = isDaytime
    ? isDawnOrDusk
      ? '#FB7185'
      : '#FFD54F'
    : '#93C5FD';

  const trackColor = isDaytime
    ? darkSurface
      ? 'rgba(251, 191, 36, 0.34)'
      : 'rgba(217, 119, 6, 0.30)'
    : darkSurface
    ? 'rgba(147, 197, 253, 0.32)'
    : 'rgba(99, 102, 241, 0.30)';

  const horizonColor = isDaytime
    ? darkSurface
      ? 'rgba(251, 191, 36, 0.28)'
      : 'rgba(217, 119, 6, 0.28)'
    : 'rgba(148, 163, 184, 0.32)';

  // Rich sky backdrop inside the solar widget
  const skyDomeBackground =
    phase === 'dawn' || phase === 'dusk'
      ? darkSurface
        ? 'linear-gradient(180deg, rgba(99, 102, 241, 0.22) 0%, rgba(249, 115, 22, 0.24) 75%, rgba(251, 191, 36, 0.14) 100%)'
        : 'linear-gradient(180deg, rgba(165, 180, 252, 0.28) 0%, rgba(253, 186, 116, 0.38) 78%, rgba(254, 243, 199, 0.35) 100%)'
      : isDaytime
      ? darkSurface
        ? 'linear-gradient(180deg, rgba(14, 165, 233, 0.16) 0%, rgba(245, 158, 11, 0.18) 85%, rgba(245, 158, 11, 0.08) 100%)'
        : 'linear-gradient(180deg, rgba(125, 211, 252, 0.28) 0%, rgba(254, 240, 138, 0.34) 85%, rgba(253, 230, 138, 0.24) 100%)'
      : darkSurface
      ? 'linear-gradient(180deg, rgba(15, 23, 42, 0.65) 0%, rgba(49, 46, 129, 0.26) 80%, rgba(30, 41, 59, 0.18) 100%)'
      : 'linear-gradient(180deg, rgba(30, 41, 59, 0.14) 0%, rgba(99, 102, 241, 0.14) 85%, rgba(199, 210, 254, 0.18) 100%)';

  const containerClasses =
    variant === 'embedded'
      ? 'w-full rounded-2xl border border-[var(--border-subtle)] px-4 py-3.5 sm:px-5 sm:py-4 relative overflow-hidden text-left'
      : isDesk
      ? `w-full max-w-xl rounded-2xl border px-4 py-2.5 relative overflow-hidden text-left backdrop-blur-md ${
          darkSurface
            ? 'border-white/12 text-[#F5F5F7]'
            : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
        }`
      : 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6 overflow-hidden relative';

  return (
    <div
      aria-label="Progression du soleil et de la lune"
      className={containerClasses}
      style={{
        background: skyDomeBackground,
        boxShadow: variant === 'card' ? 'var(--shadow-soft)' : undefined,
      }}
    >
      {/* Header Row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-1">
        <div
          className={`flex items-center gap-2 text-xs font-semibold ${
            isDesk && darkSurface ? 'text-[#F5F5F7]' : 'text-[var(--text-primary)]'
          }`}
        >
          {isDaytime ? (
            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-400 shrink-0" />
          )}
          <span>{phaseLabel}</span>
          <span
            className={`font-medium tabular-nums ${
              isDesk && darkSurface ? 'text-[#A0A4B0]' : 'text-[var(--text-secondary)]'
            }`}
          >
            · {Math.round(progress * 100)} %
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] sm:text-xs font-medium tabular-nums ${
              isDesk && darkSurface ? 'text-[#A0A4B0]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {statusText}
          </span>
          {!isDesk && (
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  theme: isSolarThemeActive
                    ? isDaytime
                      ? 'light'
                      : 'dark'
                    : 'solar',
                })
              }
              aria-pressed={isSolarThemeActive}
              title="Synchroniser le thème et l'arrière-plan avec le cycle jour/nuit"
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                isSolarThemeActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isSolarThemeActive ? 'Thème Jour/Nuit actif' : 'Activer thème Jour/Nuit'}
            </button>
          )}
        </div>
      </div>

      {/* Celestial Sky Curve */}
      <div className="relative z-10 w-full">
        <svg
          viewBox="0 0 640 144"
          className={`w-full h-auto overflow-visible select-none ${
            isDesk ? 'max-h-[104px]' : 'max-h-[132px]'
          }`}
          role="img"
          aria-label={`${phaseLabel} à ${Math.round(progress * 100)} pour cent`}
        >
          <defs>
            <linearGradient id={`celestial-arc-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={arcStartColor} stopOpacity="0.85" />
              <stop offset="100%" stopColor={arcEndColor} stopOpacity="1" />
            </linearGradient>

            <linearGradient id={`celestial-fill-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop
                offset="0%"
                stopColor={isDaytime ? '#F59E0B' : '#818CF8'}
                stopOpacity={isDaytime ? '0.26' : '0.22'}
              />
              <stop
                offset="100%"
                stopColor={isDaytime ? '#F59E0B' : '#818CF8'}
                stopOpacity="0.02"
              />
            </linearGradient>

            <radialGradient id={`sun-glow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
              <stop offset="38%" stopColor="#FBBF24" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`moon-glow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EEF2FF" stopOpacity="1" />
              <stop offset="45%" stopColor="#93C5FD" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
            </radialGradient>

            <filter id={`curve-glow-${uid}`} x="-10%" y="-30%" width="120%" height="160%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="3"
                floodColor={isDaytime ? '#F59E0B' : '#818CF8'}
                floodOpacity="0.55"
              />
            </filter>
          </defs>

          {/* Twinkling Night / Twilight Stars */}
          {daylightBlend < 0.75 &&
            [
              [96, 36],
              [162, 22],
              [246, 16],
              [394, 18],
              [480, 28],
              [552, 42],
              [320, 12],
            ].map(([sx, sy], i) => (
              <circle
                key={i}
                cx={sx}
                cy={sy}
                r={i % 2 === 0 ? 1.8 : 1.2}
                fill={darkSurface ? '#E0E7FF' : '#4F46E5'}
                opacity={(1 - daylightBlend) * 0.78}
              />
            ))}

          {/* Horizon Baseline */}
          <line
            x1={22}
            y1={horizonY}
            x2={618}
            y2={horizonY}
            stroke={horizonColor}
            strokeWidth="1.5"
          />

          {/* Zenith subtle noon/midnight vertical tick */}
          <line
            x1={zenithPos.x}
            y1={zenithPos.y - 6}
            x2={zenithPos.x}
            y2={zenithPos.y + 4}
            stroke={trackColor}
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Shaded Atmospheric Area under the Traveled Curve */}
          <path d={shadedAreaPath} fill={`url(#celestial-fill-${uid})`} />

          {/* Full Upcoming Trajectory Curve */}
          <path
            d={fullCurvePoints}
            fill="none"
            stroke={trackColor}
            strokeWidth="2.6"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />

          {/* Illuminated Progress Arc */}
          <path
            d={progressPoints}
            fill="none"
            stroke={`url(#celestial-arc-${uid})`}
            strokeWidth="4.8"
            strokeLinecap="round"
            filter={`url(#curve-glow-${uid})`}
          />

          {/* Horizon Endpoint Dots */}
          <circle
            cx={startX}
            cy={horizonY}
            r="4.5"
            fill={isDaytime ? '#F59E0B' : '#818CF8'}
          />
          <circle
            cx={endX}
            cy={horizonY}
            r="4"
            fill="var(--surface)"
            stroke={isDaytime ? '#F59E0B' : '#818CF8'}
            strokeWidth="2"
          />

          {/* Moving Celestial Body (Smoothly crossfaded Sun <-> Moon) */}
          <g transform={`translate(${bodyPos.x}, ${bodyPos.y})`}>
            {/* Sun with glowing corona and crisp rays */}
            <g style={{ opacity: daylightBlend, transition: 'opacity 900ms ease' }}>
              <circle cx={0} cy={0} r={28} fill={`url(#sun-glow-${uid})`} />
              {Array.from({ length: 8 }).map((_, idx) => {
                const angle = (idx * 45 * Math.PI) / 180;
                return (
                  <line
                    key={idx}
                    x1={Math.cos(angle) * 12}
                    y1={Math.sin(angle) * 12}
                    x2={Math.cos(angle) * 16.5}
                    y2={Math.sin(angle) * 16.5}
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                );
              })}
              <circle
                cx={0}
                cy={0}
                r={9.5}
                fill="#FBBF24"
                stroke="#FFFBEB"
                strokeWidth="2"
              />
            </g>

            {/* Crescent Moon with soft atmospheric halo */}
            <g style={{ opacity: 1 - daylightBlend, transition: 'opacity 900ms ease' }}>
              <circle cx={0} cy={0} r={25} fill={`url(#moon-glow-${uid})`} />
              <circle cx={0} cy={0} r={9.5} fill="#E0E7FF" />
              <circle
                cx={3.8}
                cy={-2.2}
                r={7.8}
                fill={darkSurface ? '#182038' : '#4338CA'}
              />
            </g>
          </g>
        </svg>

        {/* Horizon Sunrise / Sunset Markers */}
        <div
          className={`flex items-center justify-between text-[11px] sm:text-xs font-medium px-1 -mt-1 tabular-nums ${
            isDesk && darkSurface ? 'text-[#A0A4B0]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {isDaytime ? (
              <Sunrise className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <Sunset className="w-3.5 h-3.5 text-indigo-400" />
            )}
            {isDaytime ? `Lever · ${sunriseLabel}` : `Coucher · ${sunsetLabel}`}
          </span>

          <span className="text-[10px] uppercase tracking-wider opacity-75">
            {isDaytime ? 'Zénith · 12:30' : 'Minuit · 00:30'}
          </span>

          <span className="inline-flex items-center gap-1.5">
            {isDaytime ? `Coucher · ${sunsetLabel}` : `Lever · ${sunriseLabel}`}
            {isDaytime ? (
              <Sunset className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            ) : (
              <Sunrise className="w-3.5 h-3.5 text-indigo-300" />
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
