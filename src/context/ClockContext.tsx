import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { soundEngine } from '../audio/soundEngine';
import { INITIAL_WORLD_CITIES } from '../data/cities';
import {
  AlarmItem,
  AmbientState,
  AmbientTrackId,
  AppSection,
  AppSettings,
  StopwatchLap,
  WorldCity,
} from '../types/clock';
import { getLocalTimeZone, getSolarLunarState, pad2, SolarLunarState } from '../utils/time';

const SETTINGS_KEY = 'soft-clock-settings-v1';
const ALARMS_KEY = 'soft-clock-alarms-v1';
const CITIES_KEY = 'soft-clock-cities-v1';
const AMBIENT_VOLUMES_KEY = 'soft-clock-ambient-volumes-v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'solar',
  use24Hour: true,
  showSeconds: true,
  showDate: true,
  showGreeting: true,
  clockMode: 'digital',
  adaptiveDayNightDial: true,
  masterVolume: 0.75,
  isMuted: false,
  alarmSound: 'carillon',
  timerSound: 'cristal',
  timerSoundEnabled: true,
  defaultTimerSeconds: 300, // 5 min
  snoozeDurationMinutes: 9,
  showWorldMapBackground: true,
  showAmbientVisuals: true,
  deskClock: {
    showSeconds: true,
    showDate: true,
    showWeekday: true,
    showTimezone: true,
    showWorldClocks: true,
    pureBlack: true,
    displayMode: 'digital',
  },
  miniClock: {
    open: false,
    mode: 'analog',
    size: 'md',
    x: 24,
    y: 24,
  },
};

const DEFAULT_ALARMS: AlarmItem[] = [
  {
    id: 'alarm-default-1',
    hour: 7,
    minute: 0,
    label: 'Réveil matin',
    enabled: false,
    repeatMode: 'custom',
    repeatDays: [1, 2, 3, 4, 5],
    sound: 'carillon',
  },
  {
    id: 'alarm-default-2',
    hour: 8,
    minute: 30,
    label: 'Session de concentration',
    enabled: false,
    repeatMode: 'once',
    repeatDays: [],
    sound: 'cristal',
  },
];

const DEFAULT_AMBIENT_VOLUMES: Record<AmbientTrackId, number> = {
  rain: 0.65,
  forest: 0.55,
  ocean: 0.6,
  'white-noise': 0.45,
  fireplace: 0.6,
  'soft-wind': 0.55,
};

const INITIAL_ACTIVE_TRACKS: Record<AmbientTrackId, boolean> = {
  rain: false,
  forest: false,
  ocean: false,
  'white-noise': false,
  fireplace: false,
  'soft-wind': false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ClockContextValue {
  now: Date;
  localTimeZone: string;
  activeSection: AppSection;
  setActiveSection: (section: AppSection) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;

  // Settings
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateDeskClockPrefs: (patch: Partial<AppSettings['deskClock']>) => void;
  updateMiniClockPrefs: (patch: Partial<AppSettings['miniClock']>) => void;
  resetAllSettings: () => void;
  resolvedDark: boolean;
  solarState: SolarLunarState;

  // Stopwatch
  swRunning: boolean;
  getStopwatchElapsedMs: () => number;
  swLaps: StopwatchLap[];
  startStopwatch: () => void;
  pauseStopwatch: () => void;
  resetStopwatch: () => void;
  recordLap: () => void;

  // Timer
  timerDurationSec: number;
  timerRemainingMs: number;
  timerRunning: boolean;
  timerCompleted: boolean;
  setTimerPreset: (seconds: number) => void;
  setCustomTimerSeconds: (seconds: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  dismissTimerCompleted: () => void;

  // Alarms
  alarms: AlarmItem[];
  addAlarm: (alarm: Omit<AlarmItem, 'id'>) => void;
  updateAlarm: (id: string, patch: Partial<AlarmItem>) => void;
  deleteAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;
  ringingAlarm: AlarmItem | null;
  snoozeRingingAlarm: () => void;
  dismissRingingAlarm: () => void;

  // World Clock
  worldCities: WorldCity[];
  addWorldCity: (city: WorldCity) => void;
  removeWorldCity: (id: string) => void;
  moveWorldCity: (id: string, direction: 'up' | 'down') => void;

  // Ambient Sound
  ambient: AmbientState;
  toggleAmbientTrack: (trackId: AmbientTrackId) => void;
  setAmbientTrackVolume: (trackId: AmbientTrackId, volume: number) => void;
  stopAllAmbient: () => void;
  activeAmbientCount: number;

  // Desk Clock
  isDeskClockOpen: boolean;
  enterDeskClock: () => void;
  exitDeskClock: () => void;
}

const ClockContext = createContext<ClockContextValue | null>(null);

export function ClockProvider({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState<Date>(() => new Date());
  const localTimeZone = useMemo(() => getLocalTimeZone(), []);
  const [activeSection, setActiveSection] = useState<AppSection>('clock');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  // Settings
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = readStorage<Partial<AppSettings> & { solarThemeInit?: boolean }>(
      SETTINGS_KEY,
      {}
    );
    const shouldInitSolar = !saved.solarThemeInit;
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      theme: shouldInitSolar ? 'solar' : saved.theme ?? 'solar',
      deskClock: {
        ...DEFAULT_SETTINGS.deskClock,
        ...(saved.deskClock ?? {}),
      },
      miniClock: {
        ...DEFAULT_SETTINGS.miniClock,
        ...(saved.miniClock ?? {}),
      },
    };
  });

  // System dark preference
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const solarState = useMemo(() => getSolarLunarState(now), [now]);

  const resolvedDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && systemPrefersDark) ||
    (settings.theme === 'solar' && !solarState.isDaytime);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.solarPhase = solarState.phase;
  }, [resolvedDark, solarState.phase]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ...settings, solarThemeInit: true })
      );
    } catch {}
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateDeskClockPrefs = useCallback(
    (patch: Partial<AppSettings['deskClock']>) => {
      setSettings((prev) => ({
        ...prev,
        deskClock: { ...prev.deskClock, ...patch },
      }));
    },
    []
  );

  const updateMiniClockPrefs = useCallback(
    (patch: Partial<AppSettings['miniClock']>) => {
      setSettings((prev) => ({
        ...prev,
        miniClock: { ...prev.miniClock, ...patch },
      }));
    },
    []
  );

  const resetAllSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  // Second-aligned live clock tick
  useEffect(() => {
    let timeoutId: number;
    const tick = () => {
      const current = new Date();
      setNow(current);
      const msToNextSecond = 1000 - current.getMilliseconds() + 4;
      timeoutId = window.setTimeout(tick, msToNextSecond);
    };
    tick();
    return () => window.clearTimeout(timeoutId);
  }, []);

  // ================= STOPWATCH =================
  const [swRunning, setSwRunning] = useState(false);
  const [swAccumulatedMs, setSwAccumulatedMs] = useState(0);
  const [swStartPerf, setSwStartPerf] = useState<number | null>(null);
  const [swLaps, setSwLaps] = useState<StopwatchLap[]>([]);

  const getStopwatchElapsedMs = useCallback(() => {
    if (swRunning && swStartPerf !== null) {
      return swAccumulatedMs + (performance.now() - swStartPerf);
    }
    return swAccumulatedMs;
  }, [swRunning, swStartPerf, swAccumulatedMs]);

  const startStopwatch = useCallback(() => {
    if (swRunning) return;
    setSwStartPerf(performance.now());
    setSwRunning(true);
  }, [swRunning]);

  const pauseStopwatch = useCallback(() => {
    if (!swRunning || swStartPerf === null) return;
    const elapsed = swAccumulatedMs + (performance.now() - swStartPerf);
    setSwAccumulatedMs(elapsed);
    setSwStartPerf(null);
    setSwRunning(false);
  }, [swRunning, swStartPerf, swAccumulatedMs]);

  const resetStopwatch = useCallback(() => {
    setSwRunning(false);
    setSwAccumulatedMs(0);
    setSwStartPerf(null);
    setSwLaps([]);
  }, []);

  const recordLap = useCallback(() => {
    const total = getStopwatchElapsedMs();
    if (total <= 0) return;
    setSwLaps((prev) => {
      const prevTotal = prev.length > 0 ? prev[0].totalTimeMs : 0;
      const lapTimeMs = Math.max(0, total - prevTotal);
      const nextLap: StopwatchLap = {
        id: `lap-${Date.now()}-${prev.length + 1}`,
        lapNumber: prev.length + 1,
        lapTimeMs,
        totalTimeMs: total,
      };
      return [nextLap, ...prev];
    });
  }, [getStopwatchElapsedMs]);

  // ================= TIMER =================
  const [timerDurationSec, setTimerDurationSec] = useState<number>(
    settings.defaultTimerSeconds || 300
  );
  const [timerRemainingMs, setTimerRemainingMs] = useState<number>(
    (settings.defaultTimerSeconds || 300) * 1000
  );
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [timerCompleted, setTimerCompleted] = useState<boolean>(false);
  const timerEndPerfRef = useRef<number | null>(null);

  const completeTimer = useCallback(() => {
    timerEndPerfRef.current = null;
    setTimerRunning(false);
    setTimerRemainingMs(0);
    setTimerCompleted(true);
    if (settings.timerSoundEnabled) {
      soundEngine.startRingingLoop(
        settings.timerSound,
        settings.masterVolume,
        settings.isMuted
      );
    }
    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('Soft Clock — Minuteur terminé', {
          body: 'Votre minuteur est arrivé à expiration.',
        });
      } catch {}
    }
  }, [settings.timerSoundEnabled, settings.timerSound, settings.masterVolume, settings.isMuted]);

  useEffect(() => {
    if (!timerRunning) return;

    const updateRemaining = () => {
      if (timerEndPerfRef.current === null) return;
      const rem = timerEndPerfRef.current - performance.now();
      if (rem <= 0) {
        completeTimer();
      } else {
        setTimerRemainingMs(rem);
      }
    };

    const interval = window.setInterval(updateRemaining, 100);
    const onVis = () => {
      if (document.visibilityState === 'visible') updateRemaining();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [timerRunning, completeTimer]);

  const setTimerPreset = useCallback((seconds: number) => {
    soundEngine.stopRingingLoop();
    timerEndPerfRef.current = null;
    setTimerRunning(false);
    setTimerCompleted(false);
    setTimerDurationSec(seconds);
    setTimerRemainingMs(seconds * 1000);
  }, []);

  const setCustomTimerSeconds = useCallback((seconds: number) => {
    const clamped = Math.max(1, Math.min(86400, seconds));
    soundEngine.stopRingingLoop();
    timerEndPerfRef.current = null;
    setTimerRunning(false);
    setTimerCompleted(false);
    setTimerDurationSec(clamped);
    setTimerRemainingMs(clamped * 1000);
  }, []);

  const startTimer = useCallback(() => {
    if (timerRemainingMs <= 0) return;
    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      void Notification.requestPermission().catch(() => {});
    }
    setTimerCompleted(false);
    timerEndPerfRef.current = performance.now() + timerRemainingMs;
    setTimerRunning(true);
  }, [timerRemainingMs]);

  const pauseTimer = useCallback(() => {
    if (!timerRunning || timerEndPerfRef.current === null) return;
    const rem = Math.max(0, timerEndPerfRef.current - performance.now());
    timerEndPerfRef.current = null;
    setTimerRemainingMs(rem);
    setTimerRunning(false);
  }, [timerRunning]);

  const resetTimer = useCallback(() => {
    soundEngine.stopRingingLoop();
    timerEndPerfRef.current = null;
    setTimerRunning(false);
    setTimerCompleted(false);
    setTimerRemainingMs(timerDurationSec * 1000);
  }, [timerDurationSec]);

  const dismissTimerCompleted = useCallback(() => {
    soundEngine.stopRingingLoop();
    setTimerCompleted(false);
    setTimerRemainingMs(timerDurationSec * 1000);
  }, [timerDurationSec]);

  // ================= ALARMS =================
  const [alarms, setAlarms] = useState<AlarmItem[]>(() =>
    readStorage<AlarmItem[]>(ALARMS_KEY, DEFAULT_ALARMS)
  );
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
    } catch {}
  }, [alarms]);

  // Check alarms on every tick
  useEffect(() => {
    const currentMs = now.getTime();
    const curHour = now.getHours();
    const curMin = now.getMinutes();
    const curDay = now.getDay();
    const minuteKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(
      now.getDate()
    )}-${pad2(curHour)}-${pad2(curMin)}`;

    let triggered: AlarmItem | null = null;

    for (const alarm of alarms) {
      if (!alarm.enabled) continue;

      if (alarm.snoozeUntil && currentMs >= alarm.snoozeUntil) {
        triggered = alarm;
        break;
      }

      if (
        alarm.hour === curHour &&
        alarm.minute === curMin &&
        now.getSeconds() < 10 &&
        alarm.lastTriggeredKey !== minuteKey
      ) {
        const matchesDay =
          alarm.repeatMode === 'once' ||
          alarm.repeatMode === 'daily' ||
          alarm.repeatDays.includes(curDay);

        if (matchesDay) {
          triggered = alarm;
          break;
        }
      }
    }

    if (triggered && (!ringingAlarm || ringingAlarm.id !== triggered.id)) {
      const firedId = triggered.id;
      const isOnce = triggered.repeatMode === 'once';
      setAlarms((prev) =>
        prev.map((a) =>
          a.id === firedId
            ? {
                ...a,
                lastTriggeredKey: minuteKey,
                snoozeUntil: null,
                enabled: isOnce ? false : a.enabled,
              }
            : a
        )
      );
      setRingingAlarm(triggered);
      soundEngine.startRingingLoop(
        triggered.sound || settings.alarmSound,
        settings.masterVolume,
        settings.isMuted
      );

      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(
            `Soft Clock — ${pad2(triggered.hour)}:${pad2(triggered.minute)}`,
            {
              body: triggered.label || 'Alarme',
            }
          );
        } catch {}
      }
    }
  }, [now, alarms, ringingAlarm, settings.alarmSound, settings.masterVolume, settings.isMuted]);

  const addAlarm = useCallback((alarm: Omit<AlarmItem, 'id'>) => {
    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      void Notification.requestPermission().catch(() => {});
    }
    setAlarms((prev) => [
      ...prev,
      {
        ...alarm,
        id: `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      },
    ]);
  }, []);

  const updateAlarm = useCallback((id: string, patch: Partial<AlarmItem>) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch, snoozeUntil: null } : a))
    );
  }, []);

  const deleteAlarm = useCallback((id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const toggleAlarm = useCallback((id: string) => {
    setAlarms((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled, snoozeUntil: null } : a
      )
    );
  }, []);

  const snoozeRingingAlarm = useCallback(() => {
    if (!ringingAlarm) return;
    soundEngine.stopRingingLoop();
    const snoozeMs = settings.snoozeDurationMinutes * 60 * 1000;
    const targetId = ringingAlarm.id;
    setAlarms((prev) =>
      prev.map((a) =>
        a.id === targetId
          ? {
              ...a,
              enabled: true,
              snoozeUntil: Date.now() + snoozeMs,
            }
          : a
      )
    );
    setRingingAlarm(null);
  }, [ringingAlarm, settings.snoozeDurationMinutes]);

  const dismissRingingAlarm = useCallback(() => {
    soundEngine.stopRingingLoop();
    setRingingAlarm(null);
  }, []);

  // ================= WORLD CLOCK =================
  const [worldCities, setWorldCities] = useState<WorldCity[]>(() =>
    readStorage<WorldCity[]>(CITIES_KEY, INITIAL_WORLD_CITIES)
  );

  useEffect(() => {
    try {
      localStorage.setItem(CITIES_KEY, JSON.stringify(worldCities));
    } catch {}
  }, [worldCities]);

  const addWorldCity = useCallback((city: WorldCity) => {
    setWorldCities((prev) => {
      if (prev.some((c) => c.id === city.id)) return prev;
      return [...prev, city];
    });
  }, []);

  const removeWorldCity = useCallback((id: string) => {
    setWorldCities((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const moveWorldCity = useCallback((id: string, direction: 'up' | 'down') => {
    setWorldCities((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  }, []);

  // ================= AMBIENT SOUNDS =================
  const [ambient, setAmbient] = useState<AmbientState>(() => ({
    activeTracks: { ...INITIAL_ACTIVE_TRACKS },
    volumes: {
      ...DEFAULT_AMBIENT_VOLUMES,
      ...readStorage<Partial<Record<AmbientTrackId, number>>>(
        AMBIENT_VOLUMES_KEY,
        {}
      ),
    },
  }));

  useEffect(() => {
    try {
      localStorage.setItem(AMBIENT_VOLUMES_KEY, JSON.stringify(ambient.volumes));
    } catch {}
  }, [ambient.volumes]);

  useEffect(() => {
    soundEngine.syncAmbientState(
      ambient.activeTracks,
      ambient.volumes,
      settings.masterVolume,
      settings.isMuted
    );
  }, [ambient, settings.masterVolume, settings.isMuted]);

  useEffect(() => {
    return () => {
      soundEngine.dispose();
    };
  }, []);

  const toggleAmbientTrack = useCallback((trackId: AmbientTrackId) => {
    setAmbient((prev) => ({
      ...prev,
      activeTracks: {
        ...prev.activeTracks,
        [trackId]: !prev.activeTracks[trackId],
      },
    }));
  }, []);

  const setAmbientTrackVolume = useCallback(
    (trackId: AmbientTrackId, volume: number) => {
      const clamped = Math.max(0, Math.min(1, volume));
      setAmbient((prev) => ({
        ...prev,
        volumes: {
          ...prev.volumes,
          [trackId]: clamped,
        },
      }));
    },
    []
  );

  const stopAllAmbient = useCallback(() => {
    setAmbient((prev) => ({
      ...prev,
      activeTracks: { ...INITIAL_ACTIVE_TRACKS },
    }));
  }, []);

  const activeAmbientCount = useMemo(
    () => Object.values(ambient.activeTracks).filter(Boolean).length,
    [ambient.activeTracks]
  );

  // ================= DESK CLOCK =================
  const [isDeskClockOpen, setIsDeskClockOpen] = useState(false);

  const enterDeskClock = useCallback(() => {
    setIsDeskClockOpen(true);
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const exitDeskClock = useCallback(() => {
    setIsDeskClockOpen(false);
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isDeskClockOpen) {
        // Keep Desk Clock open if user pressed Esc only to exit browser fullscreen?
        // Prompt says "Escape to exit fullscreen", so exiting fullscreen also exits Desk Clock cleanly.
        setIsDeskClockOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [isDeskClockOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) return;

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (isDeskClockOpen) {
          exitDeskClock();
        } else {
          enterDeskClock();
        }
      } else if (e.key === 'Escape' && isDeskClockOpen) {
        e.preventDefault();
        exitDeskClock();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDeskClockOpen, enterDeskClock, exitDeskClock]);

  const value: ClockContextValue = {
    now,
    localTimeZone,
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    settings,
    updateSettings,
    updateDeskClockPrefs,
    updateMiniClockPrefs,
    resetAllSettings,
    resolvedDark,
    solarState,
    swRunning,
    getStopwatchElapsedMs,
    swLaps,
    startStopwatch,
    pauseStopwatch,
    resetStopwatch,
    recordLap,
    timerDurationSec,
    timerRemainingMs,
    timerRunning,
    timerCompleted,
    setTimerPreset,
    setCustomTimerSeconds,
    startTimer,
    pauseTimer,
    resetTimer,
    dismissTimerCompleted,
    alarms,
    addAlarm,
    updateAlarm,
    deleteAlarm,
    toggleAlarm,
    ringingAlarm,
    snoozeRingingAlarm,
    dismissRingingAlarm,
    worldCities,
    addWorldCity,
    removeWorldCity,
    moveWorldCity,
    ambient,
    toggleAmbientTrack,
    setAmbientTrackVolume,
    stopAllAmbient,
    activeAmbientCount,
    isDeskClockOpen,
    enterDeskClock,
    exitDeskClock,
  };

  return <ClockContext.Provider value={value}>{children}</ClockContext.Provider>;
}

export function useClock() {
  const ctx = useContext(ClockContext);
  if (!ctx) {
    throw new Error('useClock must be used within a ClockProvider');
  }
  return ctx;
}
