import { AlarmItem } from '../types/clock';

export const WEEKDAY_SHORT_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
export const WEEKDAY_FULL_FR = [
  'dimanche',
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
];

export function getLocalTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function pad2(n: number): string {
  return String(Math.floor(Math.max(0, n))).padStart(2, '0');
}

export function pad3(n: number): string {
  return String(Math.floor(Math.max(0, n))).padStart(3, '0');
}

export function getFrenchGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bonjour';
  if (hour >= 12 && hour < 18) return 'Bon après-midi';
  if (hour >= 18 && hour < 22) return 'Bonsoir';
  return 'Bonne nuit';
}

export function formatWeekdayFrench(date: Date, timeZone?: string): string {
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    timeZone,
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatFullDateFrench(date: Date, timeZone?: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(date);
}

export function formatShortDateFrench(date: Date, timeZone?: string): string {
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone,
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export interface TimeParts {
  hours: string;
  minutes: string;
  seconds: string;
  period?: string;
  hour24: number;
}

export function getTimeParts(
  date: Date,
  use24Hour: boolean,
  timeZone?: string
): TimeParts {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: use24Hour ? 'h23' : 'h12',
    timeZone,
  }).formatToParts(date);

  const parts24 = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(date);

  const hours = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minutes = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const seconds = parts.find((p) => p.type === 'second')?.value ?? '00';
  const period = parts.find((p) => p.type === 'dayPeriod')?.value;
  const hour24 = Number(parts24.find((p) => p.type === 'hour')?.value ?? 0);

  return { hours, minutes, seconds, period, hour24 };
}

/**
 * Returns timezone offset in minutes relative to UTC for a given IANA timeZone at `date`.
 * Positive values are east of UTC (e.g. Paris winter = +60, summer = +120).
 */
export function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const parts = dtf.formatToParts(date);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const utcTimestamp = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour'),
      get('minute'),
      get('second')
    );
    const roundedNow = Math.floor(date.getTime() / 1000) * 1000;
    return Math.round((utcTimestamp - roundedNow) / 60000);
  } catch {
    return -date.getTimezoneOffset();
  }
}

export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  if (mins === 0) return `UTC${sign}${hours}`;
  return `UTC${sign}${hours}:${pad2(mins)}`;
}

export function formatRelativeTimeDiff(
  targetOffsetMinutes: number,
  localOffsetMinutes: number
): string {
  const diff = targetOffsetMinutes - localOffsetMinutes;
  if (diff === 0) return 'Même heure';
  const sign = diff > 0 ? '+' : '-';
  const abs = Math.abs(diff);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  if (mins === 0) return `${sign}${hours} h`;
  if (hours === 0) return `${sign}${mins} min`;
  return `${sign}${hours} h ${pad2(mins)}`;
}

export function getRelativeDayLabel(date: Date, targetTimeZone: string): string {
  const localKey = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

  const targetKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: targetTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

  if (localKey === targetKey) return "Aujourd'hui";
  return targetKey > localKey ? 'Demain' : 'Hier';
}

export function isDaytimeHour(hour24: number): boolean {
  return hour24 >= 6 && hour24 < 19;
}

export interface SolarLunarState {
  isDaytime: boolean;
  daylightBlend: number; // 0 (night) .. 1 (day) smooth transition
  phase: 'day' | 'dawn' | 'dusk' | 'night';
  progress: number; // 0 .. 1 along current day or night arc
  sunriseLabel: string;
  sunsetLabel: string;
  timeUntilTransitionMs: number;
}

export function getSolarLunarState(date: Date): SolarLunarState {
  const sunriseMin = 6 * 60 + 30; // 06:30
  const sunsetMin = 18 * 60 + 30; // 18:30
  const dayLen = sunsetMin - sunriseMin; // 720 min
  const nightLen = 1440 - dayLen; // 720 min

  const curMin =
    date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;

  const isDaytime = curMin >= sunriseMin && curMin < sunsetMin;

  const progress = isDaytime
    ? Math.max(0, Math.min(1, (curMin - sunriseMin) / dayLen))
    : curMin >= sunsetMin
    ? Math.max(0, Math.min(1, (curMin - sunsetMin) / nightLen))
    : Math.max(0, Math.min(1, (curMin + (1440 - sunsetMin)) / nightLen));

  // Smooth 45-min twilight blend around sunrise and sunset
  const twi = 45;
  let daylightBlend = isDaytime ? 1 : 0;
  let phase: SolarLunarState['phase'] = isDaytime ? 'day' : 'night';

  if (Math.abs(curMin - sunriseMin) <= twi) {
    daylightBlend = (curMin - (sunriseMin - twi)) / (twi * 2);
    phase = 'dawn';
  } else if (Math.abs(curMin - sunsetMin) <= twi) {
    daylightBlend = 1 - (curMin - (sunsetMin - twi)) / (twi * 2);
    phase = 'dusk';
  }
  daylightBlend = Math.max(0, Math.min(1, daylightBlend));

  const targetMinutes = isDaytime
    ? sunsetMin - curMin
    : curMin >= sunsetMin
    ? 1440 - curMin + sunriseMin
    : sunriseMin - curMin;

  return {
    isDaytime,
    daylightBlend,
    phase,
    progress,
    sunriseLabel: '06:30',
    sunsetLabel: '18:30',
    timeUntilTransitionMs: Math.max(60000, targetMinutes * 60000),
  };
}

export function formatStopwatchMs(ms: number): {
  hours: string;
  minutes: string;
  seconds: string;
  millis: string;
} {
  const safe = Math.max(0, Math.floor(ms));
  const hours = Math.floor(safe / 3600000);
  const minutes = Math.floor((safe % 3600000) / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const millis = safe % 1000;
  return {
    hours: pad2(hours),
    minutes: pad2(minutes),
    seconds: pad2(seconds),
    millis: pad3(millis),
  };
}

export function formatTimerSeconds(totalSeconds: number): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return {
    hours: pad2(hours),
    minutes: pad2(minutes),
    seconds: pad2(seconds),
  };
}

export function formatDurationFrench(ms: number): string {
  const totalMinutes = Math.max(1, Math.round(ms / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const mins = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} j`);
  if (hours > 0) parts.push(`${hours} h`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins} min`);
  return parts.join(' ');
}

export interface NextAlarmOccurrence {
  alarm: AlarmItem;
  triggerDate: Date;
  deltaMs: number;
  isSnooze: boolean;
}

export function getNextOccurrenceForAlarm(
  alarm: AlarmItem,
  now: Date
): { triggerDate: Date; isSnooze: boolean } | null {
  if (!alarm.enabled) return null;

  if (alarm.snoozeUntil && alarm.snoozeUntil > now.getTime()) {
    return { triggerDate: new Date(alarm.snoozeUntil), isSnooze: true };
  }

  for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + dayOffset,
      alarm.hour,
      alarm.minute,
      0,
      0
    );

    if (candidate.getTime() <= now.getTime()) {
      continue;
    }

    if (alarm.repeatMode === 'once' || alarm.repeatMode === 'daily') {
      return { triggerDate: candidate, isSnooze: false };
    }

    const dayOfWeek = candidate.getDay();
    if (alarm.repeatDays.includes(dayOfWeek)) {
      return { triggerDate: candidate, isSnooze: false };
    }
  }

  return null;
}

export function findNextAlarm(
  alarms: AlarmItem[],
  now: Date
): NextAlarmOccurrence | null {
  let best: NextAlarmOccurrence | null = null;
  for (const alarm of alarms) {
    const occ = getNextOccurrenceForAlarm(alarm, now);
    if (!occ) continue;
    const deltaMs = occ.triggerDate.getTime() - now.getTime();
    if (!best || deltaMs < best.deltaMs) {
      best = {
        alarm,
        triggerDate: occ.triggerDate,
        deltaMs,
        isSnooze: occ.isSnooze,
      };
    }
  }
  return best;
}

export function describeAlarmRepeat(alarm: AlarmItem): string {
  if (alarm.repeatMode === 'once') return 'Une seule fois';
  if (alarm.repeatMode === 'daily' || alarm.repeatDays.length === 7) {
    return 'Tous les jours';
  }
  if (alarm.repeatDays.length === 0) return 'Une seule fois';

  const sorted = [...alarm.repeatDays].sort((a, b) => {
    const order = (d: number) => (d === 0 ? 7 : d);
    return order(a) - order(b);
  });

  if (
    sorted.length === 5 &&
    sorted.every((d, idx) => d === idx + 1)
  ) {
    return 'En semaine';
  }
  if (sorted.length === 2 && sorted[0] === 6 && sorted[1] === 0) {
    return 'Week-end';
  }

  return sorted.map((d) => WEEKDAY_SHORT_FR[d]).join(', ');
}
