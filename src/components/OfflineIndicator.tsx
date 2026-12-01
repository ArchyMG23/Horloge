import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-40 rounded-xl border border-amber-500/30 bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] shadow-lg backdrop-blur-md flex items-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
      <span>Hors ligne · Horloge et alarmes actives</span>
    </div>
  );
}
