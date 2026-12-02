export type AppSection =
  | 'clock'
  | 'stopwatch'
  | 'timer'
  | 'alarms'
  | 'world-clock'
  | 'settings';

export type ThemeMode = 'solar' | 'dark' | 'light' | 'system';

export type ClockDisplayMode = 'digital' | 'analog';

export type MiniClockMode = 'digital' | 'analog' | 'compact';

export type AlertSoundId = 'carillon' | 'cristal' | 'horizon' | 'impulsion';

export type AmbientTrackId =
  | 'rain'
  | 'forest'
  | 'ocean'
  | 'white-noise'
  | 'fireplace'
  | 'soft-wind';

export interface AmbientTrackConfig {
  id: AmbientTrackId;
  label: string;
  description: string;
}

export interface DeskClockPreferences {
  showSeconds: boolean;
  showDate: boolean;
  showWeekday: boolean;
  showTimezone: boolean;
  showWorldClocks: boolean;
  showSolarArc?: boolean;
  pureBlack: boolean;
  displayMode: ClockDisplayMode;
}

export interface MiniClockPreferences {
  open: boolean;
  mode: MiniClockMode;
  size: 'sm' | 'md';
  x: number;
  y: number;
}

export interface AppSettings {
  theme: ThemeMode;
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  showGreeting: boolean;
  clockMode: ClockDisplayMode;
  adaptiveDayNightDial: boolean;
  masterVolume: number; // 0..1
  isMuted: boolean;
  alarmSound: AlertSoundId;
  timerSound: AlertSoundId;
  timerSoundEnabled: boolean;
  defaultTimerSeconds: number;
  snoozeDurationMinutes: number;
  showWorldMapBackground: boolean;
  showAmbientVisuals: boolean;
  deskClock: DeskClockPreferences;
  miniClock: MiniClockPreferences;
}

export interface StopwatchLap {
  id: string;
  lapNumber: number;
  lapTimeMs: number;
  totalTimeMs: number;
}

export type AlarmRepeatMode = 'once' | 'daily' | 'custom';

export interface AlarmItem {
  id: string;
  hour: number; // 0..23
  minute: number; // 0..59
  label: string;
  enabled: boolean;
  repeatMode: AlarmRepeatMode;
  repeatDays: number[]; // 0 (Dim) .. 6 (Sam)
  sound: AlertSoundId;
  snoozeUntil?: number | null; // epoch ms if currently snoozed
  lastTriggeredKey?: string; // YYYY-MM-DD-HH-mm to avoid double trigger within same minute
}

export interface WorldCity {
  id: string;
  name: string;
  country: string;
  timeZone: string;
}

export interface AmbientState {
  activeTracks: Record<AmbientTrackId, boolean>;
  volumes: Record<AmbientTrackId, number>; // 0..1
}
