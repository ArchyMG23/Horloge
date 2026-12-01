import { useEffect, useId, useState } from 'react';

interface AnalogClockProps {
  size?: number;
  showSeconds?: boolean;
  minimal?: boolean;
  onDarkSurface?: boolean;
  nextAlarmDate?: Date | null;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeClockwiseArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  let sweep = (endAngle - startAngle + 360) % 360;
  if (sweep < 0.5) sweep = 0.5;
  if (sweep > 359.5) sweep = 359.5;
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, startAngle + sweep);
  const largeArcFlag = sweep > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

export function AnalogClock({
  size = 290,
  showSeconds = true,
  minimal = false,
  onDarkSurface = false,
  nextAlarmDate = null,
}: AnalogClockProps) {
  const uid = useId().replace(/:/g, '');
  const [smoothDate, setSmoothDate] = useState<Date>(() => new Date());

  useEffect(() => {
    let rafId: number;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !showSeconds) {
      setSmoothDate(new Date());
      const interval = window.setInterval(() => setSmoothDate(new Date()), 500);
      return () => window.clearInterval(interval);
    }

    const loop = () => {
      setSmoothDate(new Date());
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [showSeconds]);

  const ms = smoothDate.getMilliseconds();
  const seconds = smoothDate.getSeconds() + ms / 1000;
  const minutes = smoothDate.getMinutes() + seconds / 60;
  const hours = (smoothDate.getHours() % 12) + minutes / 60;

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6;
  const hourAngle = hours * 30;

  const center = 170;
  const ringRadius = 142;
  const ringWidth = 28;
  const innerFaceRadius = 128;

  // Determine orbital arc endpoints
  const hasAlarm = Boolean(nextAlarmDate);
  const startAngle = hasAlarm ? hourAngle : 0;
  const endAngle = hasAlarm
    ? (((nextAlarmDate!.getHours() % 12) + nextAlarmDate!.getMinutes() / 60) * 30)
    : showSeconds
    ? secondAngle
    : minuteAngle;

  const arcPath = describeClockwiseArc(
    center,
    center,
    ringRadius,
    startAngle,
    endAngle
  );
  const startPos = polarToCartesian(center, center, ringRadius, startAngle);
  const endPos = polarToCartesian(center, center, ringRadius, endAngle);

  const isNight = smoothDate.getHours() >= 19 || smoothDate.getHours() < 6;

  // Theme-aware futuristic palette
  const outerTrackColor = onDarkSurface
    ? '#1B1C20'
    : 'var(--surface-muted)';
  const innerFaceColor = onDarkSurface ? '#111215' : 'var(--surface)';
  const innerRimStroke = onDarkSurface
    ? 'rgba(255, 255, 255, 0.08)'
    : 'var(--border-subtle)';
  const handPrimary = onDarkSurface ? '#F5F5F7' : 'var(--text-primary)';
  const tickPrimary = onDarkSurface ? '#B5B8C2' : 'var(--text-primary)';
  const tickSecondary = onDarkSurface ? 'rgba(255,255,255,0.28)' : 'var(--text-secondary)';
  const numeralColor = onDarkSurface ? '#9EA2AE' : 'var(--text-secondary)';
  const badgeFill = onDarkSurface ? '#16171B' : 'var(--surface)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 340 340"
      className="select-none shrink-0 max-w-full h-auto"
      role="img"
      aria-label={`Horloge analogique futuriste indiquant ${smoothDate.getHours()} heures ${smoothDate.getMinutes()}`}
    >
      <defs>
        <linearGradient
          id={`orbital-grad-${uid}`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FF9200" />
          <stop offset="55%" stopColor="#FFB300" />
          <stop offset="100%" stopColor="#FFD400" />
        </linearGradient>

        <filter
          id={`orbital-glow-${uid}`}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="3"
            floodColor="#FFA800"
            floodOpacity="0.32"
          />
        </filter>
      </defs>

      {/* Outer Orbital Track */}
      <circle
        cx={center}
        cy={center}
        r={ringRadius}
        fill="none"
        stroke={outerTrackColor}
        strokeWidth={ringWidth}
      />

      {/* Illuminated Futuristic Amber-Gold Orbital Arc */}
      <path
        d={arcPath}
        fill="none"
        stroke={`url(#orbital-grad-${uid})`}
        strokeWidth={ringWidth}
        strokeLinecap="round"
        filter={`url(#orbital-glow-${uid})`}
      />

      {/* Inner Precision Dial Face */}
      <circle
        cx={center}
        cy={center}
        r={innerFaceRadius}
        fill={innerFaceColor}
        stroke={innerRimStroke}
        strokeWidth="1"
      />

      {/* 60 Tick Marks */}
      {Array.from({ length: 60 }).map((_, idx) => {
        const isHour = idx % 5 === 0;
        if (minimal && !isHour) return null;
        const angle = idx * 6;
        const rOuter = 121;
        const rInner = isHour ? 114 : 116;
        return (
          <line
            key={idx}
            x1={center}
            y1={center - rOuter}
            x2={center}
            y2={center - rInner}
            stroke={isHour ? tickPrimary : tickSecondary}
            strokeOpacity={isHour ? 0.85 : 0.48}
            strokeWidth={isHour ? 2.2 : 1.1}
            strokeLinecap="round"
            transform={`rotate(${angle} ${center} ${center})`}
          />
        );
      })}

      {/* Numerals 1..12 */}
      {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num, idx) => {
        const pos = polarToCartesian(center, center, 95, idx * 30);
        return (
          <text
            key={num}
            x={pos.x}
            y={pos.y}
            textAnchor="middle"
            dominantBaseline="central"
            fill={numeralColor}
            fontSize="15"
            fontWeight="400"
            className="tabular-nums"
          >
            {num}
          </text>
        );
      })}

      {/* Start Orbital Badge (Moon/Sun icon) */}
      <g transform={`translate(${startPos.x}, ${startPos.y})`}>
        <circle
          cx={0}
          cy={0}
          r={13.5}
          fill={badgeFill}
          stroke="#FF9500"
          strokeWidth="1.5"
        />
        {isNight || hasAlarm ? (
          /* Crescent moon + subtle zzz feel */
          <g fill="#FF9F0A" transform="translate(-0.5, 0.5)">
            <path d="M1.5 -5.5A5.5 5.5 0 1 0 5.8 3.2A4.3 4.3 0 0 1 1.5 -5.5Z" />
            <text
              x="2.2"
              y="-2.2"
              fontSize="4.2"
              fontWeight="700"
              fill="#FF9F0A"
            >
              z
            </text>
          </g>
        ) : (
          /* Crisp sun glyph */
          <g stroke="#FF9F0A" strokeWidth="1.4" strokeLinecap="round" fill="none">
            <circle cx="0" cy="0" r="3" fill="#FF9F0A" />
            <line x1="0" y1="-6" x2="0" y2="-4.6" />
            <line x1="0" y1="4.6" x2="0" y2="6" />
            <line x1="-6" y1="0" x2="-4.6" y2="0" />
            <line x1="4.6" y1="0" x2="6" y2="0" />
          </g>
        )}
      </g>

      {/* End Orbital Badge (Bell when alarm active, glowing orbital node otherwise) */}
      <g transform={`translate(${endPos.x}, ${endPos.y})`}>
        <circle
          cx={0}
          cy={0}
          r={hasAlarm ? 13.5 : 10}
          fill={badgeFill}
          stroke="#FFD000"
          strokeWidth="1.6"
        />
        {hasAlarm ? (
          <g fill="#FFD000">
            <path d="M0 -6.2C-2.5 -6.2 -4.2 -4.4 -4.2 -1.8V1.8L-5.6 3.5V4.2H5.6V3.5L4.2 1.8V-1.8C4.2 -4.4 2.5 -6.2 0 -6.2Z" />
            <circle cx="0" cy="5.4" r="1.25" />
          </g>
        ) : (
          <circle cx={0} cy={0} r={3.8} fill="#FFD000" />
        )}
      </g>

      {/* Hour Hand */}
      <line
        x1={center}
        y1={center + 14}
        x2={center}
        y2={center - 64}
        stroke={handPrimary}
        strokeWidth="5.5"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} ${center} ${center})`}
      />

      {/* Minute Hand */}
      <line
        x1={center}
        y1={center + 18}
        x2={center}
        y2={center - 96}
        stroke={handPrimary}
        strokeWidth="3.5"
        strokeLinecap="round"
        transform={`rotate(${minuteAngle} ${center} ${center})`}
      />

      {/* Second Hand (Amber-Gold) */}
      {showSeconds && (
        <g transform={`rotate(${secondAngle} ${center} ${center})`}>
          <line
            x1={center}
            y1={center + 24}
            x2={center}
            y2={center - 108}
            stroke="#FFB800"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx={center} cy={center} r="5" fill="#FFB800" />
        </g>
      )}

      {/* Center Cap */}
      <circle cx={center} cy={center} r="2.3" fill={innerFaceColor} />
    </svg>
  );
}
