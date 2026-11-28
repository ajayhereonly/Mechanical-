import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  HardDriveDownload,
  Package,
  RefreshCw,
  Smartphone,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { LanguageMode } from '../types/physics';
import { useOnlineStatus, usePWAInstall } from '../utils/usePWAInstall';
import {
  applyAppUpdate,
  auditOfflineCaches,
  refreshOfflineCache,
  useOfflineManager,
} from '../utils/offlineManager';
import {
  getAudioEngineStatus,
  setAudioEnabled,
  testOfflinePhysicsSound,
} from '../utils/physicsAudio';
import { narratorEngine, OfflineVoiceReport } from '../utils/narratorEngine';

interface OfflineInstallCenterProps {
  open: boolean;
  onClose: () => void;
  language: LanguageMode;
  onToast?: (msg: string) => void;
}

export const OfflineInstallCenterModal: React.FC<OfflineInstallCenterProps> = ({
  open,
  onClose,
  language,
  onToast,
}) => {
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();
  const offline = useOfflineManager();

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [audioResult, setAudioResult] = useState<string | null>(null);
  const [voiceReport, setVoiceReport] = useState<OfflineVoiceReport | null>(null);
  const [showApkGuide, setShowApkGuide] = useState(false);

  const appUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '';

  useEffect(() => {
    if (!open) return;
    void auditOfflineCaches();
    setVoiceReport(narratorEngine.getOfflineVoiceReport());

    if (appUrl) {
      QRCode.toDataURL(appUrl, {
        width: 176,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      })
        .then((url) => setQrDataUrl(url))
        .catch(() => setQrDataUrl(''));
    }
  }, [open, appUrl]);

  if (!open) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      onToast?.(language === 'hi' ? 'ऐप लिंक कॉपी हो गया' : 'Direct app link copied');
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onToast?.(appUrl);
    }
  };

  const handleInstallNow = async () => {
    const ok = await pwa.install();
    if (ok) {
      onToast?.(
        language === 'hi'
          ? 'MechaniLive आपके फ़ोन में इंस्टॉल हो रहा है!'
          : 'MechaniLive is installing to your phone!'
      );
      onClose();
    }
  };

  const handleTestPhysicsSound = async () => {
    setAudioEnabled(true, false);
    const res = await testOfflinePhysicsSound();
    if (res.ok) {
      setAudioResult(
        language === 'hi'
          ? `ध्वनि सक्रिय (${res.state}, ${Math.round(res.sampleRate / 1000)} kHz · 100% ऑफ़लाइन)`
          : `Working (${res.state}, ${Math.round(res.sampleRate / 1000)} kHz · 100% Offline)`
      );
    } else {
      setAudioResult(
        language === 'hi'
          ? 'ऑडियो ब्लॉक है — फ़ोन का वॉल्यूम बढ़ाएँ और फिर टैप करें'
          : 'Audio blocked — check phone media volume and tap again'
      );
    }
  };

  const handleTestNarrator = (lang: 'en' | 'hi') => {
    const rep = narratorEngine.getOfflineVoiceReport();
    setVoiceReport(rep);
    const ok = narratorEngine.testOfflineVoice(lang);
    if (!ok) {
      onToast?.(
        language === 'hi'
          ? 'इस ब्राउज़र में SpeechSynthesis उपलब्ध नहीं है'
          : 'SpeechSynthesis unavailable in this browser'
      );
    }
  };

  const audioStatus = getAudioEngineStatus();
  const pwaBuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(appUrl)}`;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Install Phone App and Offline Readiness Center"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto lab-scroll rounded-t-3xl sm:rounded-2xl border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b-2 border-black dark:border-white bg-white dark:bg-black">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
              {language === 'hi'
                ? 'फ़ोन ऐप इंस्टॉल व ऑफ़लाइन केंद्र'
                : 'Install Phone App & Offline Center'}
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
              {language === 'hi'
                ? 'होम स्क्रीन ऐप · 100% ऑफ़लाइन कैश · ऑफ़लाइन ध्वनि परीक्षण'
                : 'Normal phone app install · Full offline cache · Sound test'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Offline and Install Center"
            className="min-w-[42px] min-h-[42px] rounded-xl border-2 border-black dark:border-white flex items-center justify-center hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* SECTION 1: INSTALL LIKE A NORMAL PHONE APP */}
          <section className="rounded-2xl border-2 border-black dark:border-white p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">
                    {pwa.isInstalled
                      ? language === 'hi'
                        ? 'फ़ोन ऐप के रूप में इंस्टॉल है'
                        : 'Installed as Standalone Phone App'
                      : language === 'hi'
                        ? 'फ़ोन पर सामान्य ऐप की तरह इंस्टॉल करें'
                        : 'Install Like a Normal Phone App'}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    {pwa.isInstalled
                      ? language === 'hi'
                        ? 'फुलस्क्रीन मोड सक्रिय · बिना इंटरनेट चलता है'
                        : 'Running full-screen from your App Drawer with offline support'
                      : language === 'hi'
                        ? 'Android ऐप ड्रॉअर में आइकन · बिना ब्राउज़र बार · 100% ऑफ़लाइन'
                        : 'Adds MechaniLive to your Android App Drawer & Home Screen'}
                  </p>
                </div>
              </div>
              {pwa.isInstalled && <CheckCircle2 className="w-5 h-5 shrink-0" />}
            </div>

            {!pwa.isInstalled && (
              <>
                {pwa.isInstallable ? (
                  <button
                    type="button"
                    onClick={handleInstallNow}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-sm font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {language === 'hi'
                        ? 'अभी फ़ोन में इंस्टॉल करें (1-टैप)'
                        : 'Install MechaniLive on Phone (1-Tap)'}
                    </span>
                  </button>
                ) : (
                  <div className="rounded-xl border border-black/30 dark:border-white/30 p-3 space-y-2 text-xs leading-relaxed">
                    {pwa.isInIframe && (
                      <p className="font-extrabold">
                        {language === 'hi'
                          ? 'महत्वपूर्ण: आप अभी प्रिव्यू फ़्रेम में हैं। फ़ोन पर इंस्टॉल करने के लिए नीचे QR कोड स्कैन करें या लिंक कॉपी कर Chrome में सीधे खोलें:'
                          : 'Note: Embedded previews hide Android\'s Install button. Open the direct link below in Chrome on your phone to install it into your App Drawer:'}
                      </p>
                    )}
                    {pwa.isIOS ? (
                      <ol className="space-y-1 font-medium">
                        <li>1. Open the direct link below in <strong>Safari</strong> on iPhone/iPad.</li>
                        <li>2. Tap the <strong>Share</strong> icon → <strong>Add to Home Screen</strong>.</li>
                        <li>3. Launch <strong>MechaniLive</strong> from your Home Screen offline anytime.</li>
                      </ol>
                    ) : (
                      <ol className="space-y-1 font-medium">
                        <li>
                          1. Open this direct link in <strong>Chrome</strong> on your Android phone.
                        </li>
                        <li>
                          2. Tap Chrome&apos;s <strong>⋮ Menu → Install app</strong> (Android creates a real App Drawer app).
                        </li>
                        <li>
                          3. Open <strong>MechaniLive</strong> from your App Drawer — works 100% offline with zero browser bar!
                        </li>
                      </ol>
                    )}
                  </div>
                )}

                {/* Direct Phone Link + Scannable Offline QR Code */}
                <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                  {qrDataUrl && (
                    <div className="p-2 rounded-xl border-2 border-black bg-white shrink-0">
                      <img
                        src={qrDataUrl}
                        alt="Scan QR code on your phone to open and install MechaniLive"
                        className="w-28 h-28 block"
                      />
                    </div>
                  )}
                  <div className="flex-1 w-full space-y-2">
                    <div className="text-[11px] font-mono font-bold uppercase text-neutral-600 dark:text-neutral-400">
                      {language === 'hi'
                        ? 'फ़ोन कैमरे से स्कैन करें या Chrome में खोलें'
                        : 'Scan on phone camera or open directly in Chrome'}
                    </div>
                    <div className="px-2.5 py-1.5 rounded-lg border border-black/30 dark:border-white/30 font-mono text-[11px] break-all select-all">
                      {appUrl}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedUrl ? 'Copied!' : 'Copy Link'}</span>
                      </button>
                      <a
                        href={appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Direct</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Native Android .APK Packaging (Capacitor Project + GitHub Actions) */}
                <div className="pt-1 border-t border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setShowApkGuide((v) => !v)}
                    className="w-full py-1.5 flex items-center justify-between text-xs font-extrabold cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" />
                      {language === 'hi'
                        ? 'नेटिव Android .APK फ़ाइल (Capacitor) बनाएँ'
                        : 'Build Native Android .APK (Capacitor Project)'}
                    </span>
                    <span className="font-mono">{showApkGuide ? '−' : '+'}</span>
                  </button>
                  {showApkGuide && (
                    <div className="mt-2 p-3 rounded-xl border border-black/30 dark:border-white/30 text-xs space-y-2 leading-relaxed">
                      <p>
                        MechaniLive is pre-configured as a <strong>Capacitor Native Android App</strong> (<code className="font-mono">com.mechanilive.app</code>) with an automated GitHub Actions APK builder (<code className="font-mono">.github/workflows/build-android-apk.yml</code>):
                      </p>
                      <ol className="space-y-1 font-medium">
                        <li>1. <strong>Fastest on Phone (Zero PC)</strong>: Open the link above in Chrome → <strong>⋮ → Install app</strong> for an instant full-screen Android App Drawer app.</li>
                        <li>2. <strong>Cloud APK Build (GitHub Actions)</strong>: Export/push this project to GitHub → Actions → run <strong>Build MechaniLive Android APK</strong> → download <code className="font-mono">MechaniLive-Android-APK</code> (<code className="font-mono">.apk</code>).</li>
                        <li>3. <strong>Android Studio Local Build</strong>: Run <code className="font-mono">npx cap add android && npm run android:sync && npm run android:open</code> and build your signed APK.</li>
                      </ol>
                      <a
                        href={pwaBuilderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 border-black dark:border-white font-extrabold hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Or Generate TWA APK via PWABuilder</span>
                      </a>
                    </div>
                  )}
                </div>
              </>
            )}
          </section>

          {/* SECTION 2: OFFLINE READINESS & CACHE AUDIT */}
          <section className="rounded-2xl border-2 border-black dark:border-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDriveDownload className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-extrabold">
                  {language === 'hi' ? 'ऑफ़लाइन कैश स्थिति' : 'Offline Cache Verification'}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold">
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl border border-black/25 dark:border-white/25">
                <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
                  Service Worker
                </div>
                <div className="font-extrabold mt-0.5">
                  {offline.swRegistered
                    ? language === 'hi'
                      ? 'सक्रिय (Active)'
                      : 'Active & Ready'
                    : offline.swSupported
                      ? 'Registering...'
                      : 'Unsupported'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl border border-black/25 dark:border-white/25">
                <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
                  Cached Offline Files
                </div>
                <div className="font-extrabold font-mono tabular-nums mt-0.5">
                  {offline.cachedFileCount > 0 ? `${offline.cachedFileCount} files stored` : 'Checking...'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={offline.checking}
                onClick={() => {
                  void refreshOfflineCache().then(() => {
                    onToast?.(
                      language === 'hi'
                        ? 'ऑफ़लाइन कैश सत्यापित हो गया'
                        : 'Offline cache verified & refreshed'
                    );
                  });
                }}
                className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${offline.checking ? 'animate-spin' : ''}`} />
                <span>
                  {language === 'hi' ? 'ऑफ़लाइन कैश जांचें / सेव करें' : 'Verify & Save Offline Cache'}
                </span>
              </button>

              {offline.needRefresh && (
                <button
                  type="button"
                  onClick={() => void applyAppUpdate()}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-extrabold cursor-pointer"
                >
                  Update App
                </button>
              )}
            </div>
          </section>

          {/* SECTION 3: OFFLINE SOUND & NARRATOR VOICE TEST PAD */}
          <section className="rounded-2xl border-2 border-black dark:border-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-extrabold">
                  {language === 'hi'
                    ? 'ऑफ़लाइन सिमुलेशन ध्वनि और वाचक परीक्षण'
                    : 'Offline Simulation Sound & Voice Test'}
                </h3>
              </div>
              <span className="font-mono text-[11px] font-bold uppercase">
                {audioStatus.state}
              </span>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {language === 'hi'
                ? 'सभी सिमुलेशन की ध्वनियाँ 100% ऑफ़लाइन Web Audio से सीधे फ़ोन पर बनती हैं। नीचे टैप करके ऑफ़लाइन ध्वनि अनलॉक व टेस्ट करें:'
                : 'All mechanical engineering simulations synthesize sound 100% offline directly on your device. Tap below to unlock mobile audio and verify sound:'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleTestPhysicsSound}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>
                  {language === 'hi' ? 'सिमुलेशन ध्वनि टेस्ट करें' : 'Test Simulation Sound'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTestNarrator('en')}
                  className="min-h-[44px] px-2 py-2 rounded-xl border-2 border-black dark:border-white text-xs font-extrabold hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
                >
                  Test Voice EN
                </button>
                <button
                  type="button"
                  onClick={() => handleTestNarrator('hi')}
                  className="min-h-[44px] px-2 py-2 rounded-xl border-2 border-black dark:border-white text-xs font-extrabold hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
                >
                  हिंदी टेस्ट
                </button>
              </div>
            </div>

            {audioResult && (
              <div className="px-3 py-2 rounded-lg border border-black dark:border-white font-mono text-[11px] font-bold">
                {audioResult}
              </div>
            )}

            {voiceReport && (
              <div className="text-[11px] font-mono text-neutral-700 dark:text-neutral-300 space-y-1 pt-1">
                <div>
                  On-Device Voices: <strong>{voiceReport.localCount}</strong> offline ({voiceReport.totalVoices} total) · EN: <strong>{voiceReport.hasLocalEn ? 'Ready' : 'System Default'}</strong> · HI: <strong>{voiceReport.hasLocalHi ? 'Offline Ready' : voiceReport.hasAnyHi ? 'Online Ready' : 'AI Hindi Online / EN Offline'}</strong> · AI Cache: <strong>{voiceReport.cachedAiClips} clips</strong>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export const SmartMobileInstallBanner: React.FC<{
  language: LanguageMode;
  onOpenInstallCenter: () => void;
}> = ({ language, onOpenInstallCenter }) => {
  const pwa = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);

  if (pwa.isInstalled || dismissed) return null;

  return (
    <div className="md:hidden border-b-2 border-black dark:border-white bg-neutral-100 dark:bg-neutral-900 px-3 py-2 flex items-center justify-between gap-2 no-print">
      <button
        type="button"
        onClick={async () => {
          if (pwa.isInstallable) {
            await pwa.install();
          } else {
            onOpenInstallCenter();
          }
        }}
        className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
      >
        <div className="w-7 h-7 rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black flex items-center justify-center shrink-0">
          <Download className="w-3.5 h-3.5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-extrabold truncate">
            {language === 'hi'
              ? 'फ़ोन ऐप इंस्टॉल करें (100% ऑफ़लाइन)'
              : 'Install MechaniLive on Phone (Offline App)'}
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={onOpenInstallCenter}
        className="px-2.5 py-1.5 rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
      >
        {language === 'hi' ? 'इंस्टॉल' : 'Install'}
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install banner"
        className="p-1 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
