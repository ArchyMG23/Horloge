import { AlarmRingingOverlay } from './components/AlarmRingingOverlay';
import { AlarmsView } from './components/AlarmsView';
import { ClockView } from './components/ClockView';
import { DeskClockView } from './components/DeskClockView';
import { MiniClockOverlay } from './components/MiniClockOverlay';
import { SettingsView } from './components/SettingsView';
import { SidebarAndMobileNav } from './components/Sidebar';
import { StopwatchView } from './components/StopwatchView';
import { TimerView } from './components/TimerView';
import { AmbientVisualLayer } from './components/AmbientVisualLayer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { WorldClockView } from './components/WorldClockView';
import { WorldMapBackdrop } from './components/WorldMapBackdrop';
import { ClockProvider, useClock } from './context/ClockContext';
import { AppSection } from './types/clock';

const SECTION_TITLES: Record<AppSection, { title: string; subtitle: string }> = {
  clock: {
    title: 'Horloge',
    subtitle: 'Heure locale en temps réel et studio d’ambiance',
  },
  stopwatch: {
    title: 'Chronomètre',
    subtitle: 'Mesure haute précision et temps intermédiaires',
  },
  timer: {
    title: 'Minuteur',
    subtitle: 'Décompte personnalisé avec préréglages rapides',
  },
  alarms: {
    title: 'Alarmes',
    subtitle: 'Réveils programmés, répétitions et rappels',
  },
  'world-clock': {
    title: 'Horloge mondiale',
    subtitle: 'Fuseaux horaires internationaux et heure d’été automatique',
  },
  settings: {
    title: 'Réglages',
    subtitle: 'Apparence, affichage, sons et mode bureau',
  },
};

function SoftClockShell() {
  const { activeSection } = useClock();
  const meta = SECTION_TITLES[activeSection];

  return (
    <div className="relative min-h-screen overflow-x-hidden flex flex-col md:flex-row text-[var(--text-primary)]">
      <WorldMapBackdrop variant="app" />
      <AmbientVisualLayer variant="app" />

      <SidebarAndMobileNav />

      <main className="relative z-10 flex-1 min-w-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8">
          <header className="mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              {meta.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {meta.subtitle}
            </p>
          </header>

          {activeSection === 'clock' && <ClockView />}
          {activeSection === 'stopwatch' && <StopwatchView />}
          {activeSection === 'timer' && <TimerView />}
          {activeSection === 'alarms' && <AlarmsView />}
          {activeSection === 'world-clock' && <WorldClockView />}
          {activeSection === 'settings' && <SettingsView />}
        </div>
      </main>

      <DeskClockView />
      <MiniClockOverlay />
      <AlarmRingingOverlay />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ClockProvider>
      <SoftClockShell />
    </ClockProvider>
  );
}
