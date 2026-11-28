import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../firebase';
import {
  GeminiVoiceName,
  LanguageMode,
  NarratorEngineMode,
  NarratorLang,
  PhysicsSimulation,
  ThemeMode,
} from '../types/physics';
import { LandscapePref } from '../utils/useMobileLandscape';

export interface SyncedPreferences {
  theme: ThemeMode;
  language: LanguageMode;
  landscapeMode: LandscapePref;
  narratorEngineMode: NarratorEngineMode;
  narratorVoice: GeminiVoiceName;
  narratorLang: NarratorLang;
  narratorRate: number;
}

export interface BookmarkItem {
  simId: string;
  titleEn: string;
  titleHi: string;
  chapterId: string;
}

export interface QuizProgressItem {
  id: string;
  mode: 'practice' | 'airforce';
  chapterId: string;
  score: number;
  total: number;
  accuracy: number;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  syncedPrefs: SyncedPreferences | null;
  syncedCustomLabs: PhysicsSimulation[];
  bookmarks: BookmarkItem[];
  quizHistory: QuizProgressItem[];
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  savePreferences: (prefs: SyncedPreferences) => Promise<void>;
  saveCustomLab: (sim: PhysicsSimulation) => Promise<void>;
  deleteCustomLab: (simId: string) => Promise<void>;
  toggleBookmark: (sim: PhysicsSimulation) => Promise<boolean>;
  isBookmarked: (simId: string) => boolean;
  recordQuizResult: (entry: Omit<QuizProgressItem, 'id'>) => Promise<void>;
}

const LOCAL_BOOKMARKS_KEY = 'physicalive_bookmarks_v1';
const LOCAL_QUIZ_KEY = 'physicalive_quiz_history_v1';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  return cleaned || `item_${Date.now()}`;
}

function loadLocalBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLocalQuizHistory(): QuizProgressItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_QUIZ_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [syncedPrefs, setSyncedPrefs] = useState<SyncedPreferences | null>(null);
  const [syncedCustomLabs, setSyncedCustomLabs] = useState<PhysicsSimulation[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(loadLocalBookmarks);
  const [quizHistory, setQuizHistory] = useState<QuizProgressItem[]>(loadLocalQuizHistory);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Upsert private user profile + subscribe to owner-scoped Firestore collections on sign-in
  useEffect(() => {
    if (!user || !user.emailVerified) {
      setSyncedPrefs(null);
      setSyncedCustomLabs([]);
      setBookmarks(loadLocalBookmarks());
      setQuizHistory(loadLocalQuizHistory());
      return;
    }

    const uid = user.uid;
    const profilePath = `users/${uid}/private/profile`;
    const profileRef = doc(db, 'users', uid, 'private', 'profile');

    // Sync private profile strictly adhering to firestore.rules create/update contract
    void (async () => {
      try {
        const snap = await getDoc(profileRef);
        const safeEmail = (user.email || 'user@physicalive.app').slice(0, 254);
        const safeName = (user.displayName || '').slice(0, 100);
        const safePhoto = (user.photoURL || '').slice(0, 500);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            uid,
            email: safeEmail,
            displayName: safeName,
            photoURL: safePhoto,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(profileRef, {
            email: safeEmail,
            displayName: safeName,
            photoURL: safePhoto,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn(`Profile sync skipped (${profilePath}):`, err);
      }
    })();

    // 1. Preferences listener
    const prefsPath = `users/${uid}/settings/preferences`;
    const unsubPrefs = onSnapshot(
      doc(db, 'users', uid, 'settings', 'preferences'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        if (
          (d.theme === 'light' || d.theme === 'dark') &&
          (d.language === 'en' || d.language === 'hi' || d.language === 'dual')
        ) {
          setSyncedPrefs({
            theme: d.theme,
            language: d.language,
            landscapeMode:
              d.landscapeMode === 'force-portrait' || d.landscapeMode === 'force-landscape'
                ? d.landscapeMode
                : 'auto',
            narratorEngineMode: d.narratorEngineMode === 'local' ? 'local' : 'auto',
            narratorVoice: ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].includes(d.narratorVoice)
              ? d.narratorVoice
              : 'Kore',
            narratorLang: d.narratorLang === 'en' || d.narratorLang === 'hi' ? d.narratorLang : 'auto',
            narratorRate:
              typeof d.narratorRate === 'number'
                ? Math.max(0.75, Math.min(1.5, d.narratorRate))
                : 1.0,
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, prefsPath);
      }
    );

    // 2. Custom Labs listener
    const labsPath = `users/${uid}/customLabs`;
    const unsubLabs = onSnapshot(
      query(collection(db, 'users', uid, 'customLabs'), orderBy('updatedAt', 'desc')),
      (snap) => {
        const list: PhysicsSimulation[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          if (typeof data.blueprintJson === 'string') {
            try {
              const sim = JSON.parse(data.blueprintJson) as PhysicsSimulation;
              if (sim && sim.id && sim.title) {
                list.push(sim);
              }
            } catch {
              // Ignore malformed record
            }
          }
        });
        setSyncedCustomLabs(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, labsPath);
      }
    );

    // 3. Bookmarks listener
    const bmPath = `users/${uid}/bookmarks`;
    const unsubBookmarks = onSnapshot(
      query(collection(db, 'users', uid, 'bookmarks'), orderBy('createdAt', 'desc')),
      (snap) => {
        const items: BookmarkItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          items.push({
            simId: String(d.simId || docSnap.id),
            titleEn: String(d.titleEn || ''),
            titleHi: String(d.titleHi || ''),
            chapterId: String(d.chapterId || ''),
          });
        });
        setBookmarks(items);
        try {
          localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify(items));
        } catch {}
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, bmPath);
      }
    );

    // 4. Quiz Progress listener
    const quizPath = `users/${uid}/quizProgress`;
    const unsubQuiz = onSnapshot(
      query(collection(db, 'users', uid, 'quizProgress'), orderBy('createdAt', 'desc')),
      (snap) => {
        const items: QuizProgressItem[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          items.push({
            id: String(d.id || docSnap.id),
            mode: d.mode === 'airforce' ? 'airforce' : 'practice',
            chapterId: String(d.chapterId || 'all'),
            score: Number(d.score || 0),
            total: Math.max(1, Number(d.total || 1)),
            accuracy: Number(d.accuracy || 0),
          });
        });
        setQuizHistory(items);
        try {
          localStorage.setItem(LOCAL_QUIZ_KEY, JSON.stringify(items));
        } catch {}
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, quizPath);
      }
    );

    return () => {
      unsubPrefs();
      unsubLabs();
      unsubBookmarks();
      unsubQuiz();
    };
  }, [user]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setSigningIn(false);
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg.includes('popup-closed-by-user') ? null : msg);
      setSigningIn(false);
      return false;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out error
    }
  }, []);

  const savePreferences = useCallback(
    async (prefs: SyncedPreferences) => {
      if (!user || !user.emailVerified) return;
      const uid = user.uid;
      const path = `users/${uid}/settings/preferences`;
      const ref = doc(db, 'users', uid, 'settings', 'preferences');
      try {
        const snap = await getDoc(ref);
        const payload = {
          uid,
          theme: prefs.theme,
          language: prefs.language,
          landscapeMode: prefs.landscapeMode,
          narratorEngineMode: prefs.narratorEngineMode,
          narratorVoice: prefs.narratorVoice,
          narratorLang: prefs.narratorLang,
          narratorRate: Math.max(0.75, Math.min(1.5, Number(prefs.narratorRate) || 1.0)),
          updatedAt: serverTimestamp(),
        };
        if (!snap.exists()) {
          await setDoc(ref, payload);
        } else {
          await updateDoc(ref, {
            theme: payload.theme,
            language: payload.language,
            landscapeMode: payload.landscapeMode,
            narratorEngineMode: payload.narratorEngineMode,
            narratorVoice: payload.narratorVoice,
            narratorLang: payload.narratorLang,
            narratorRate: payload.narratorRate,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn(`Preferences save warning (${path}):`, err);
      }
    },
    [user]
  );

  const saveCustomLab = useCallback(
    async (sim: PhysicsSimulation) => {
      if (!user || !user.emailVerified) return;
      const uid = user.uid;
      const labId = sanitizeId(sim.id);
      const path = `users/${uid}/customLabs/${labId}`;
      const ref = doc(db, 'users', uid, 'customLabs', labId);
      const blueprintJson = JSON.stringify(sim).slice(0, 15900);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            id: labId,
            uid,
            titleEn: (sim.title.en || 'Custom Lab').slice(0, 120),
            titleHi: (sim.title.hi || sim.title.en || 'कस्टम लैब').slice(0, 160),
            formulaDisplay: (sim.formulaDisplay || 'y = f(x)').slice(0, 160),
            visualTemplate: (sim.visualTemplate || 'linear-force').slice(0, 40),
            blueprintJson,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            titleEn: (sim.title.en || 'Custom Lab').slice(0, 120),
            titleHi: (sim.title.hi || sim.title.en || 'कस्टम लैब').slice(0, 160),
            formulaDisplay: (sim.formulaDisplay || 'y = f(x)').slice(0, 160),
            visualTemplate: (sim.visualTemplate || 'linear-force').slice(0, 40),
            blueprintJson,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user]
  );

  const deleteCustomLab = useCallback(
    async (simId: string) => {
      if (!user || !user.emailVerified) return;
      const uid = user.uid;
      const labId = sanitizeId(simId);
      const path = `users/${uid}/customLabs/${labId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'customLabs', labId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  const isBookmarked = useCallback(
    (simId: string) => bookmarks.some((b) => b.simId === simId),
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    async (sim: PhysicsSimulation): Promise<boolean> => {
      const bmId = sanitizeId(sim.id);
      const exists = bookmarks.some((b) => b.simId === bmId || b.simId === sim.id);

      if (!user || !user.emailVerified) {
        // Offline / Guest local bookmarks
        const next = exists
          ? bookmarks.filter((b) => b.simId !== bmId && b.simId !== sim.id)
          : [
              {
                simId: bmId,
                titleEn: sim.title.en,
                titleHi: sim.title.hi,
                chapterId: sim.chapterId || 'custom',
              },
              ...bookmarks,
            ];
        setBookmarks(next);
        try {
          localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify(next));
        } catch {}
        return !exists;
      }

      const uid = user.uid;
      const path = `users/${uid}/bookmarks/${bmId}`;
      const ref = doc(db, 'users', uid, 'bookmarks', bmId);
      try {
        if (exists) {
          await deleteDoc(ref);
          return false;
        }
        await setDoc(ref, {
          simId: bmId,
          uid,
          titleEn: (sim.title.en || 'Physics Lab').slice(0, 120),
          titleHi: (sim.title.hi || sim.title.en || 'भौतिकी लैब').slice(0, 160),
          chapterId: (sim.chapterId || 'custom').slice(0, 80),
          createdAt: serverTimestamp(),
        });
        return true;
      } catch (err) {
        handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, path);
      }
    },
    [bookmarks, user]
  );

  const recordQuizResult = useCallback(
    async (entry: Omit<QuizProgressItem, 'id'>) => {
      const recId = sanitizeId(`quiz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const safeTotal = Math.max(1, Math.min(200, Math.round(entry.total)));
      const safeScore = Math.max(0, Math.min(safeTotal, Math.round(entry.score)));
      const safeAcc = Math.max(0, Math.min(100, Number(entry.accuracy.toFixed(1))));

      const nextRecord: QuizProgressItem = {
        id: recId,
        mode: entry.mode,
        chapterId: (entry.chapterId || 'all').slice(0, 80),
        score: safeScore,
        total: safeTotal,
        accuracy: safeAcc,
      };

      if (!user || !user.emailVerified) {
        setQuizHistory((prev) => {
          const updated = [nextRecord, ...prev].slice(0, 50);
          try {
            localStorage.setItem(LOCAL_QUIZ_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
        return;
      }

      const uid = user.uid;
      const path = `users/${uid}/quizProgress/${recId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'quizProgress', recId), {
          ...nextRecord,
          uid,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user]
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        syncedPrefs,
        syncedCustomLabs,
        bookmarks,
        quizHistory,
        signInWithGoogle,
        signOutUser,
        savePreferences,
        saveCustomLab,
        deleteCustomLab,
        toggleBookmark,
        isBookmarked,
        recordQuizResult,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebaseSync(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebaseSync must be used within FirebaseProvider');
  }
  return ctx;
}
