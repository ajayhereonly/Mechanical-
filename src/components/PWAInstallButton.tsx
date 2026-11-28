import React from 'react';
import { Download, HardDriveDownload, Smartphone, WifiOff } from 'lucide-react';
import { LanguageMode } from '../types/physics';
import { useOnlineStatus, usePWAInstall } from '../utils/usePWAInstall';

interface PWAInstallButtonProps {
  language: LanguageMode;
  variant?: 'compact' | 'row';
  onOpenCenter: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'compact',
  onOpenCenter,
}) => {
  const { isInstallable, isInstalled } = usePWAInstall();

  const label = isInstalled
    ? language === 'hi'
      ? 'ऑफ़लाइन और ध्वनि केंद्र'
      : 'Offline & Sound Center'
    : isInstallable
      ? language === 'hi'
        ? 'फ़ोन ऐप इंस्टॉल करें'
        : 'Install Phone App'
      : language === 'hi'
        ? 'फ़ोन पर इंस्टॉल व ऑफ़लाइन'
        : 'Install App & Offline';

  if (variant === 'row') {
    return (
      <button
        type="button"
        onClick={onOpenCenter}
        className="w-full min-h-[56px] px-4 py-3 rounded-xl border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black flex items-center justify-between gap-3 text-left active:scale-[0.98] transition-transform cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg border border-white/30 dark:border-black/30 flex items-center justify-center shrink-0">
            {isInstalled ? (
              <HardDriveDownload className="w-4 h-4" />
            ) : isInstallable ? (
              <Download className="w-4 h-4" />
            ) : (
              <Smartphone className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold truncate">{label}</div>
            <div className="text-xs opacity-80 truncate">
              {language === 'hi'
                ? 'QR कोड · ऐप इंस्टॉल · ऑफ़लाइन कैश व ध्वनि परीक्षण'
                : 'Phone app install · Offline cache check · Sound test'}
            </div>
          </div>
        </div>
        <span className="text-xs font-mono font-bold shrink-0">→</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenCenter}
      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {isInstalled ? <HardDriveDownload className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
      <span>{label}</span>
    </button>
  );
};

export const OfflineIndicator: React.FC<{
  language: LanguageMode;
  onOpenCenter?: () => void;
}> = ({ language, onOpenCenter }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black px-4 py-1.5 text-xs font-bold flex items-center justify-center gap-2 no-print"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">
        {language === 'hi'
          ? 'ऑफ़लाइन मोड · सभी लैब, सिमुलेशन ध्वनि और सॉल्वर सक्रिय हैं'
          : 'Offline Mode · All built-in labs, simulation audio & solvers active'}
      </span>
      {onOpenCenter && (
        <button
          type="button"
          onClick={onOpenCenter}
          className="underline underline-offset-2 font-mono text-[11px] shrink-0 cursor-pointer"
        >
          {language === 'hi' ? 'जांचें' : 'Status'}
        </button>
      )}
    </div>
  );
};
