import {
  AlarmClock,
  Clock,
  Globe,
  Hourglass,
  Maximize2,
  PanelLeftClose,
  PanelLeftOpen,
  PictureInPicture2,
  Settings,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { useClock } from '../context/ClockContext';
import { AppSection } from '../types/clock';
import { AmbientPlayer } from './AmbientPlayer';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItem {
  id: AppSection;
  label: string;
  mobileLabel: string;
  icon: typeof Clock;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'clock', label: 'Horloge', mobileLabel: 'Horloge', icon: Clock },
  { id: 'stopwatch', label: 'Chronomètre', mobileLabel: 'Chrono', icon: Timer },
  { id: 'timer', label: 'Minuteur', mobileLabel: 'Minuteur', icon: Hourglass },
  { id: 'alarms', label: 'Alarmes', mobileLabel: 'Alarmes', icon: AlarmClock },
  { id: 'world-clock', label: 'Horloge mondiale', mobileLabel: 'Monde', icon: Globe },
  { id: 'settings', label: 'Réglages', mobileLabel: 'Réglages', icon: Settings },
];

export function SidebarAndMobileNav() {
  const {
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    enterDeskClock,
    activeAmbientCount,
    settings,
    updateMiniClockPrefs,
    alarms,
  } = useClock();

  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const enabledAlarmsCount = alarms.filter((a) => a.enabled).length;

  return (
    <>
      {/* Desktop Vertical Sidebar */}
      <aside
        aria-label="Navigation principale"
        className={`relative z-10 hidden md:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--surface)] backdrop-blur-md transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[244px]'
        }`}
      >
        {/* Brand Row */}
        <div
          className={`h-16 flex items-center border-b border-[var(--border-subtle)] px-4 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!sidebarCollapsed && (
            <span className="text-base font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Soft Clock
            </span>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={
              sidebarCollapsed ? 'Déplier la barre latérale' : 'Replier la barre latérale'
            }
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                aria-current={active ? 'page' : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  sidebarCollapsed ? 'justify-center' : ''
                } ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && (
                  <span className="truncate flex-1 text-left">{item.label}</span>
                )}
                {!sidebarCollapsed &&
                  item.id === 'alarms' &&
                  enabledAlarmsCount > 0 && (
                    <span className="text-xs tabular-nums text-[var(--accent)] font-semibold">
                      {enabledAlarmsCount}
                    </span>
                  )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Persistent Controls: Ambient Audio & Desk Clock */}
        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          <button
            type="button"
            onClick={() => setAudioSheetOpen(true)}
            title="Sons ambiants"
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex items-center gap-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors ${
              sidebarCollapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              {settings.isMuted ? (
                <VolumeX className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              ) : (
                <Volume2
                  className={`w-4 h-4 shrink-0 ${
                    activeAmbientCount > 0
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                />
              )}
              {!sidebarCollapsed && (
                <span className="truncate">
                  {activeAmbientCount > 0
                    ? `Ambiance (${activeAmbientCount})`
                    : 'Sons ambiants'}
                </span>
              )}
            </span>
          </button>

          <PWAInstallButton variant="sidebar" collapsed={sidebarCollapsed} />

          <button
            type="button"
            onClick={() =>
              updateMiniClockPrefs({ open: !settings.miniClock.open })
            }
            aria-pressed={settings.miniClock.open}
            title="Mini horloge flottante"
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-medium transition-colors ${
              sidebarCollapsed ? 'justify-center' : 'justify-start'
            } ${
              settings.miniClock.open
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]'
            }`}
          >
            <PictureInPicture2 className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span className="truncate">Mini horloge</span>}
          </button>

          <button
            type="button"
            onClick={enterDeskClock}
            title="Horloge de bureau (F)"
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] flex items-center gap-2 text-xs font-semibold hover:opacity-90 transition-opacity ${
              sidebarCollapsed ? 'justify-center' : 'justify-center'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Mode bureau (F)</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header (< 52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[50px] px-4 border-b border-[var(--border-subtle)] bg-[var(--surface)] backdrop-blur-md flex items-center justify-between gap-3">
        <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
          Soft Clock
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={() => setAudioSheetOpen(true)}
            aria-label="Sons ambiants"
            className={`min-h-[36px] min-w-[36px] px-2.5 rounded-xl border border-[var(--border-subtle)] flex items-center gap-1.5 text-xs font-medium ${
              activeAmbientCount > 0
                ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {settings.isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
            {activeAmbientCount > 0 && (
              <span className="tabular-nums">{activeAmbientCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              updateMiniClockPrefs({ open: !settings.miniClock.open })
            }
            aria-label="Basculer la mini horloge"
            aria-pressed={settings.miniClock.open}
            className={`min-h-[36px] min-w-[36px] px-2 rounded-xl border flex items-center justify-center transition-colors ${
              settings.miniClock.open
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <PictureInPicture2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={enterDeskClock}
            aria-label="Ouvrir l'horloge de bureau"
            className="min-h-[36px] px-3 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Bureau
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 min-h-[60px] pb-[env(safe-area-inset-bottom)] border-t border-[var(--border-subtle)] bg-[var(--surface)] backdrop-blur-md grid grid-cols-6 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                active
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium tracking-tight truncate max-w-full px-0.5">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Persistent Ambient Sound Modal / Drawer */}
      {audioSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Contrôle des sons ambiants"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAudioSheetOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-t-3xl sm:rounded-3xl bg-[var(--bg)] border border-[var(--border-subtle)] p-4 sm:p-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                Studio sonore continu
              </span>
              <button
                type="button"
                onClick={() => setAudioSheetOpen(false)}
                className="min-h-[36px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] text-xs font-medium text-[var(--text-primary)]"
              >
                Fermer
              </button>
            </div>
            <AmbientPlayer compact />
          </div>
        </div>
      )}
    </>
  );
}
