import { CheckCircle2, Download, Monitor, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'header' | 'settings';
  collapsed?: boolean;
}

export function PWAInstallButton({
  variant = 'sidebar',
  collapsed = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress button in sidebar/header when already running as installed standalone app
  if (isInstalled && variant !== 'settings') {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuide(true);
  };

  if (variant === 'settings') {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Installer Soft Clock (Windows & Android)
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {isInstalled
                ? 'Application installée en mode autonome sur cet appareil.'
                : 'Utilisez Soft Clock comme une application native avec fonctionnement hors ligne.'}
            </div>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500">
              <CheckCircle2 className="w-4 h-4" />
              Installée
            </span>
          ) : (
            <button
              type="button"
              onClick={handleClick}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {isInstallable ? "Installer l'application" : 'Guide d’installation'}
            </button>
          )}
        </div>

        {showGuide && <InstallGuideModal platform={platform} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  if (variant === 'header') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          aria-label="Installer l'application"
          className="min-h-[36px] px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span className="hidden xs:inline">Installer</span>
        </button>
        {showGuide && <InstallGuideModal platform={platform} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Installer Soft Clock sur Windows ou Android"
        className={`w-full min-h-[40px] px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors ${
          collapsed ? 'justify-center' : 'justify-center'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
        {!collapsed && <span className="truncate">Installer l'app</span>}
      </button>

      {showGuide && <InstallGuideModal platform={platform} onClose={() => setShowGuide(false)} />}
    </>
  );
}

function InstallGuideModal({
  platform,
  onClose,
}: {
  platform: 'android' | 'windows' | 'ios' | 'other';
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3
            id="pwa-guide-title"
            className="text-base font-semibold text-[var(--text-primary)]"
          >
            Installer Soft Clock
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs sm:text-sm text-[var(--text-secondary)]">
          <div
            className={`rounded-2xl border p-4 ${
              platform === 'windows'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)]'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)] mb-1.5">
              <Monitor className="w-4 h-4 text-[var(--accent)]" />
              Sur Windows (Edge ou Chrome)
            </div>
            <p className="leading-relaxed">
              Ouvrez le lien direct de l’application dans Edge ou Chrome, puis cliquez sur l’icône d’installation dans la barre d’adresse ou dans le menu <strong>··· → Applications → Installer Soft Clock</strong>.
            </p>
          </div>

          <div
            className={`rounded-2xl border p-4 ${
              platform === 'android'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)]'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)] mb-1.5">
              <Smartphone className="w-4 h-4 text-[var(--accent)]" />
              Sur Android (Chrome)
            </div>
            <p className="leading-relaxed">
              Touchez le menu <strong>⋮</strong> en haut à droite dans Chrome puis sélectionnez <strong>Ajouter à l’écran d’accueil</strong> ou <strong>Installer l’application</strong>.
            </p>
          </div>

          {platform === 'ios' && (
            <div className="rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-4">
              <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)] mb-1.5">
                <Smartphone className="w-4 h-4 text-[var(--accent)]" />
                Sur iPhone / iPad (Safari)
              </div>
              <p className="leading-relaxed">
                Touchez le bouton <strong>Partager</strong> dans la barre Safari puis choisissez <strong>Sur l’écran d’accueil</strong>.
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold hover:opacity-90"
        >
          Compris
        </button>
      </div>
    </div>
  );
}
