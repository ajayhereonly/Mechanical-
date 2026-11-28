import React, { useRef } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  Contrast,
  FileSpreadsheet,
  FlaskConical,
  HelpCircle,
  LogIn,
  LogOut,
  Maximize2,
  MoreHorizontal,
  Plane,
  Smartphone,
  Sparkles,
  Sun,
  User,
  Vibrate,
  X,
} from 'lucide-react';
import { AppView, LanguageMode, ThemeMode } from '../types/physics';
import { LandscapePref } from '../utils/useMobileLandscape';
import { PWAInstallButton } from './PWAInstallButton';
import { useFirebaseSync } from '../contexts/FirebaseContext';

interface AndroidBottomNavProps {
  view: AppView;
  language: LanguageMode;
  theme: ThemeMode;
  isPresenterMode: boolean;
  hideBottomBar?: boolean;
  moreOpen: boolean;
  hapticsEnabled: boolean;
  wakeLockEnabled: boolean;
  wakeLockSupported: boolean;
  landscapePref: LandscapePref;
  onSelectView: (view: AppView) => void;
  onSetMoreOpen: (open: boolean) => void;
  onToggleTheme: () => void;
  onLanguageChange: (lang: LanguageMode) => void;
  onToggleHaptics: () => void;
  onToggleWakeLock: () => void;
  onTogglePresenter: () => void;
  onLandscapePrefChange: (pref: LandscapePref) => void;
  onOpenInstallCenter: () => void;
  onHapticTap: () => void;
}

export const AndroidBottomNav: React.FC<AndroidBottomNavProps> = ({
  view,
  language,
  theme,
  isPresenterMode,
  hideBottomBar = false,
  moreOpen,
  hapticsEnabled,
  wakeLockEnabled,
  wakeLockSupported,
  landscapePref,
  onSelectView,
  onSetMoreOpen,
  onToggleTheme,
  onLanguageChange,
  onToggleHaptics,
  onToggleWakeLock,
  onTogglePresenter,
  onLandscapePrefChange,
  onOpenInstallCenter,
  onHapticTap,
}) => {
  const sheetTouchStartY = useRef<number | null>(null);
  const { user, signingIn, signInWithGoogle, signOutUser } = useFirebaseSync();

  if (isPresenterMode) return null;

  const isSecondaryViewActive = view === 'airforce' || view === 'custom' || view === 'sheet';

  const tabs: {
    id: AppView | 'more';
    labelEn: string;
    labelHi: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'simulation', labelEn: 'Lab', labelHi: 'लैब', icon: Atom },
    { id: 'chapters', labelEn: 'Subjects', labelHi: 'विषय', icon: BookOpen },
    { id: 'solver', labelEn: 'Solver', labelHi: 'सॉल्वर', icon: Calculator },
    { id: 'practice', labelEn: 'Practice', labelHi: 'अभ्यास', icon: HelpCircle },
    { id: 'more', labelEn: 'More', labelHi: 'अधिक', icon: MoreHorizontal },
  ];

  return (
    <>
      {/* Fixed Android Bottom Tab Bar (Portrait Mobile Only, 64px + safe-area) */}
      {!hideBottomBar && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t-2 border-black dark:border-white bg-white/95 dark:bg-black/95 backdrop-blur-md pb-safe no-print"
        >
          <div className="grid grid-cols-5 h-16 items-center">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.id === 'more' ? moreOpen || isSecondaryViewActive : view === tab.id && !moreOpen;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onHapticTap();
                    if (tab.id === 'more') {
                      onSetMoreOpen(!moreOpen);
                    } else {
                      onSetMoreOpen(false);
                      onSelectView(tab.id);
                    }
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-black dark:text-white active:bg-neutral-100 dark:active:bg-neutral-900'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="text-[11px] font-extrabold tracking-tight whitespace-nowrap leading-none mt-0.5">
                    {language === 'hi' ? tab.labelHi : tab.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Android More & Device Controls Bottom Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm no-print"
          role="dialog"
          aria-modal="true"
          aria-label="More Tools and Device Settings"
          onClick={() => onSetMoreOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto lab-scroll rounded-t-3xl border-t-2 border-x-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white pb-safe shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              sheetTouchStartY.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              if (sheetTouchStartY.current === null) return;
              const endY = e.changedTouches[0]?.clientY ?? sheetTouchStartY.current;
              if (endY - sheetTouchStartY.current > 68) {
                onSetMoreOpen(false);
              }
              sheetTouchStartY.current = null;
            }}
          >
            {/* Drag Handle */}
            <div className="pt-3 pb-1 flex justify-center">
              <div className="w-11 h-1.5 rounded-full bg-neutral-400 dark:bg-neutral-600" />
            </div>

            <div className="px-5 pb-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight">
                    {language === 'hi' ? 'अधिक टूल्स और फ़ोन सेटिंग्स' : 'More Tools & Phone Controls'}
                  </h2>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    {language === 'hi'
                      ? 'ऑफ़लाइन ऐप इंस्टॉल, लैंडस्केप और डिवाइस विकल्प'
                      : 'Phone app install · Offline sound · Landscape layout'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSetMoreOpen(false)}
                  aria-label="Close More menu"
                  className="min-w-[44px] min-h-[44px] rounded-xl border-2 border-black dark:border-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Offline & Phone App Install Row */}
              <PWAInstallButton
                language={language}
                variant="row"
                onOpenCenter={() => {
                  onSetMoreOpen(false);
                  onOpenInstallCenter();
                }}
              />

              {/* Google Account & Cloud Sync Row */}
              <div className="rounded-2xl border-2 border-black dark:border-white p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg border-2 border-black dark:border-white flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">
                      {user
                        ? user.displayName || user.email || 'Signed In'
                        : language === 'hi'
                          ? 'Google क्लाउड सिंक'
                          : 'Google Cloud Sync'}
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                      {user
                        ? language === 'hi'
                          ? 'कस्टम लैब, बुकमार्क व क्विज़ सिंक सक्रिय'
                          : 'Labs, bookmarks, quizzes & settings synced'
                        : language === 'hi'
                          ? 'लैब, क्विज़ स्कोर व सेटिंग्स सहेजने के लिए साइन इन करें'
                          : 'Sync custom labs, quiz progress & bookmarks'}
                    </div>
                  </div>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      onHapticTap();
                      void signOutUser();
                    }}
                    className="min-h-[40px] px-3 rounded-lg border-2 border-black dark:border-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{language === 'hi' ? 'साइन आउट' : 'Sign Out'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => {
                      onHapticTap();
                      void signInWithGoogle();
                    }}
                    className="min-h-[40px] px-3 rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>
                      {signingIn
                        ? '...'
                        : language === 'hi'
                          ? 'साइन इन'
                          : 'Sign In'}
                    </span>
                  </button>
                )}
              </div>

              {/* Extra Modules List */}
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border-2 border-black dark:border-white rounded-2xl overflow-hidden">
                {(
                  [
                    {
                      id: 'airforce' as AppView,
                      titleEn: 'JE & GATE Exam Hub',
                      titleHi: 'JE व GATE परीक्षा हब',
                      subEn: 'RVUNL JE · GATE ME · SSC JE · RRB JE mocks & PYQs',
                      subHi: 'RVUNL JE · GATE · SSC JE · RRB JE मॉक व PYQ',
                      icon: Plane,
                    },
                    {
                      id: 'custom' as AppView,
                      titleEn: 'Custom AI Formula Lab',
                      titleHi: 'कस्टम AI फ़ॉर्मूला लैब',
                      subEn: 'Generate any live mechanical simulation from text',
                      subHi: 'किसी भी ME सूत्र से नया लाइव सिमुलेशन बनाएँ',
                      icon: Sparkles,
                    },
                    {
                      id: 'sheet' as AppView,
                      titleEn: 'Complete Formula Sheet',
                      titleHi: 'संपूर्ण फ़ॉर्मूला शीट',
                      subEn: '10 Core ME Subjects printable revision sheet',
                      subHi: '10 मुख्य ME विषय प्रिंट योग्य सूत्र तालिका',
                      icon: FileSpreadsheet,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = view === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onHapticTap();
                        onSetMoreOpen(false);
                        onSelectView(item.id);
                      }}
                      className={`w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'bg-white dark:bg-black hover:bg-neutral-100 dark:hover:bg-neutral-900'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg border border-current/25 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold truncate">
                            {language === 'hi' ? item.titleHi : item.titleEn}
                          </div>
                          <div className="text-xs opacity-75 truncate">
                            {language === 'hi' ? item.subHi : item.subEn}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold shrink-0">→</span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Landscape Layout Mode Selector */}
              <div className="space-y-2">
                <div className="text-xs font-mono font-bold text-neutral-600 dark:text-neutral-400">
                  {language === 'hi' ? 'मोबाइल लैंडस्केप स्टूडियो मोड' : 'Mobile Landscape Split Mode'}
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border-2 border-black dark:border-white">
                  {(
                    [
                      { id: 'auto', label: language === 'hi' ? 'ऑटो (Auto)' : 'Auto' },
                      { id: 'force-landscape', label: language === 'hi' ? 'लैंडस्केप' : 'Split Studio' },
                      { id: 'force-portrait', label: language === 'hi' ? 'पोर्ट्रेट' : 'Standard' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onHapticTap();
                        onLandscapePrefChange(opt.id);
                      }}
                      className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        landscapePref === opt.id
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'text-black dark:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Language & Polarity Controls */}
              <div className="space-y-3">
                <div className="text-xs font-mono font-bold text-neutral-600 dark:text-neutral-400">
                  {language === 'hi' ? 'भाषा और डिस्प्ले सेटिंग्स' : 'Language & Device Controls'}
                </div>

                {/* Language segmented control */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border-2 border-black dark:border-white">
                  {(
                    [
                      { id: 'en', label: 'EN' },
                      { id: 'hi', label: 'हिंदी' },
                      { id: 'dual', label: 'EN + हिंदी' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onHapticTap();
                        onLanguageChange(opt.id);
                      }}
                      className={`min-h-[42px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        language === opt.id
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'text-black dark:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onHapticTap();
                      onToggleTheme();
                    }}
                    className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-black dark:border-white flex items-center justify-center gap-2 text-xs font-extrabold cursor-pointer"
                  >
                    <Contrast className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {theme === 'dark' ? 'White Board' : 'Black Board'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onHapticTap();
                      onSetMoreOpen(false);
                      onTogglePresenter();
                    }}
                    className="min-h-[48px] px-3 py-2 rounded-xl border-2 border-black dark:border-white flex items-center justify-center gap-2 text-xs font-extrabold cursor-pointer"
                  >
                    <Maximize2 className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {language === 'hi' ? 'प्रेज़ेंटर मोड' : 'Presenter'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleHaptics();
                    }}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border-2 border-black dark:border-white flex items-center justify-center gap-2 text-xs font-extrabold cursor-pointer ${
                      hapticsEnabled
                        ? 'bg-black text-white dark:bg-white dark:text-black'
                        : 'bg-white dark:bg-black text-black dark:text-white'
                    }`}
                  >
                    <Vibrate className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {language === 'hi'
                        ? hapticsEnabled
                          ? 'वाइब्रेशन चालू'
                          : 'वाइब्रेशन बंद'
                        : hapticsEnabled
                          ? 'Haptics On'
                          : 'Haptics Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!wakeLockSupported}
                    onClick={() => {
                      onHapticTap();
                      onToggleWakeLock();
                    }}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border-2 border-black dark:border-white flex items-center justify-center gap-2 text-xs font-extrabold cursor-pointer disabled:opacity-45 ${
                      wakeLockEnabled
                        ? 'bg-black text-white dark:bg-white dark:text-black'
                        : 'bg-white dark:bg-black text-black dark:text-white'
                    }`}
                  >
                    {wakeLockEnabled ? (
                      <Sun className="w-4 h-4 shrink-0" />
                    ) : (
                      <Smartphone className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {language === 'hi'
                        ? wakeLockEnabled
                          ? 'स्क्रीन जागृत'
                          : 'स्क्रीन वेक'
                        : wakeLockEnabled
                          ? 'Awake On'
                          : 'Keep Awake'}
                    </span>
                  </button>
                </div>

                {/* Gesture Tip */}
                <div className="pt-1 flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                  <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {language === 'hi'
                      ? 'जेस्चर: स्टेज पर पिंच ज़ूम · डबल-टैप प्ले/पॉज़ · हेडर स्वाइप अगला/पिछला लैब'
                      : 'Touch: Pinch to zoom stage · Double-tap Play/Pause · Swipe header Next/Prev'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
