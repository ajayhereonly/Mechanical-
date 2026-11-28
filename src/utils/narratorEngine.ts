import { useEffect, useState } from 'react';
import {
  BilingualText,
  GeminiVoiceName,
  LanguageMode,
  LiveSimTelemetry,
  NarratorEngineMode,
  NarratorLang,
  NarratorStyle,
  PhysicsSimulation,
  SceneMode,
  SimplicityLevel,
} from '../types/physics';
import { buildWhyDidThatHappen, getRealLifeScenario } from '../data/realLifeScenarios';

export interface InstalledVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  isHindi: boolean;
  isEnglish: boolean;
}

export interface NarratorSnapshot {
  enabled: boolean;
  speaking: boolean;
  voiceLoading: boolean;
  ttsSupported: boolean;
  voiceLang: NarratorLang;
  engineMode: NarratorEngineMode;
  aiVoiceName: GeminiVoiceName;
  preferredLocalEnURI: string;
  preferredLocalHiURI: string;
  activeSource: 'ai-live' | 'ai-cache' | 'local' | 'idle';
  activeVoiceLabel: string;
  voiceNotice: string | null;
  rate: number;
  style: NarratorStyle;
  simplicityLevel: SimplicityLevel;
  aiLoading: boolean;
  aiError: string | null;
  aiAnalogyTag: string | null;
  captionEn: string;
  captionHi: string;
  captionSource: 'concept' | 'slider' | 'why' | 'ai' | 'autofix';
  activeVoiceLocal: boolean;
  cachedClipCount: number;
}

export interface OfflineVoiceReport {
  supported: boolean;
  totalVoices: number;
  localCount: number;
  hasLocalEn: boolean;
  hasLocalHi: boolean;
  hasAnyHi: boolean;
  localEnName: string | null;
  localHiName: string | null;
  cachedAiClips: number;
}

export const AI_VOICE_OPTIONS: { id: GeminiVoiceName; label: string; hintEn: string; hintHi: string }[] = [
  { id: 'Kore', label: 'Kore', hintEn: 'Warm & Clear', hintHi: 'स्पष्ट व सौम्य' },
  { id: 'Puck', label: 'Puck', hintEn: 'Bright & Energetic', hintHi: 'उत्साही व तेज़' },
  { id: 'Charon', label: 'Charon', hintEn: 'Deep & Steady', hintHi: 'गंभीर व संतुलित' },
  { id: 'Fenrir', label: 'Fenrir', hintEn: 'Crisp & Direct', hintHi: 'सटीक व स्पष्ट' },
  { id: 'Zephyr', label: 'Zephyr', hintEn: 'Calm & Gentle', hintHi: 'शांत व सरल' },
];

const PREFS_KEY = 'physicalive_narrator_prefs_v3';
const TTS_CACHE_NAME = 'physicalive-tts-cache-v1';
const MAX_CACHED_CLIPS = 45;

interface PersistedPrefs {
  voiceLang?: NarratorLang;
  aiVoiceName?: GeminiVoiceName;
  rate?: number;
  style?: NarratorStyle;
}

function loadPersistedPrefs(): PersistedPrefs {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedPrefs;
  } catch {
    return {};
  }
}

function savePersistedPrefs(prefs: PersistedPrefs) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore private-mode storage errors
  }
}

function hashString(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

const initialPrefs = loadPersistedPrefs();

const DEFAULT_SNAPSHOT: NarratorSnapshot = {
  enabled: false,
  speaking: false,
  voiceLoading: false,
  ttsSupported: true,
  voiceLang: initialPrefs.voiceLang ?? 'auto',
  engineMode: 'auto',
  aiVoiceName: initialPrefs.aiVoiceName ?? 'Kore',
  preferredLocalEnURI: '',
  preferredLocalHiURI: '',
  activeSource: 'idle',
  activeVoiceLabel: '',
  voiceNotice: null,
  rate: initialPrefs.rate ?? 1.0,
  style: initialPrefs.style ?? 'walkthrough',
  simplicityLevel: 2,
  aiLoading: false,
  aiError: null,
  aiAnalogyTag: null,
  captionEn: '',
  captionHi: '',
  captionSource: 'concept',
  activeVoiceLocal: false,
  cachedClipCount: 0,
};

/**
 * Pure Gemini API Narration Engine (gemini-3.8-flash-lite-tts via /api/narrate-tts).
 * - Tap-only playback (silent by default; never auto-speaks on slider drags)
 * - Gesture-unlocked Web Audio AudioContext playback + HTMLAudioElement backup
 * - Local WAV Cache Storage for instant repeat playback
 */
class GeminiNarratorEngine {
  private state: NarratorSnapshot = { ...DEFAULT_SNAPSHOT };
  private listeners = new Set<() => void>();

  private speechToken = 0;
  private audioEl: HTMLAudioElement | null = null;
  private currentBlobUrl: string | null = null;
  private fetchAbort: AbortController | null = null;
  private memWavCache = new Map<string, Blob>();
  private narratorAudioCtx: AudioContext | null = null;
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private gestureListenersBound = false;

  private lastSpokenPayload: {
    text: BilingualText;
    appLang: LanguageMode;
    source: NarratorSnapshot['captionSource'];
  } | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindGlobalGestureUnlock();
      void this.refreshCachedClipCount();
    }
  }

  private bindGlobalGestureUnlock() {
    if (this.gestureListenersBound || typeof window === 'undefined') return;
    this.gestureListenersBound = true;
    const onGesture = () => {
      this.unlockOnUserGesture();
    };
    window.addEventListener('pointerdown', onGesture, { passive: true, capture: true });
    window.addEventListener('touchstart', onGesture, { passive: true, capture: true });
    window.addEventListener('click', onGesture, { passive: true, capture: true });
    window.addEventListener('keydown', onGesture, { passive: true, capture: true });
  }

  private ensureNarratorAudioCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!this.narratorAudioCtx || this.narratorAudioCtx.state === 'closed') {
      try {
        this.narratorAudioCtx = new Ctor();
      } catch {
        return null;
      }
    }
    return this.narratorAudioCtx;
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    void this.refreshCachedClipCount();
    return () => {
      this.listeners.delete(fn);
    };
  }

  public getState(): NarratorSnapshot {
    return this.state;
  }

  private patch(partial: Partial<NarratorSnapshot>) {
    this.state = { ...this.state, ...partial };
    this.emit();
  }

  private persistSettings() {
    savePersistedPrefs({
      voiceLang: this.state.voiceLang,
      aiVoiceName: this.state.aiVoiceName,
      rate: this.state.rate,
      style: this.state.style,
    });
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'auto';
      this.audioEl = el;
    }
    return this.audioEl;
  }

  /**
   * Synchronously primes Web Audio AudioContext inside a user gesture so
   * mobile Chrome / iOS Safari / embedded iframes never block async Gemini TTS WAV playback.
   */
  public unlockOnUserGesture() {
    const ctx = this.ensureNarratorAudioCtx();
    if (ctx) {
      const st = ctx.state as string;
      if (st === 'suspended' || st === 'interrupted') {
        ctx
          .resume()
          .then(() => {
            try {
              const buf = ctx.createBuffer(1, 1, 22050);
              const src = ctx.createBufferSource();
              src.buffer = buf;
              src.connect(ctx.destination);
              src.start(0);
            } catch {
              // Ignore silent unlock error
            }
          })
          .catch(() => {});
      }
    }
  }

  public getInstalledVoices(): InstalledVoiceInfo[] {
    return [];
  }

  public getOfflineVoiceReport(): OfflineVoiceReport {
    return {
      supported: true,
      totalVoices: AI_VOICE_OPTIONS.length,
      localCount: this.state.cachedClipCount,
      hasLocalEn: true,
      hasLocalHi: true,
      hasAnyHi: true,
      localEnName: `Gemini ${this.state.aiVoiceName}`,
      localHiName: `Gemini ${this.state.aiVoiceName}`,
      cachedAiClips: this.state.cachedClipCount,
    };
  }

  private resolveTargetLang(appLang: LanguageMode): 'en' | 'hi' {
    if (this.state.voiceLang === 'hi') return 'hi';
    if (this.state.voiceLang === 'en') return 'en';
    return appLang === 'hi' ? 'hi' : 'en';
  }

  private cleanForSpeech(text: string, lang: 'en' | 'hi'): string {
    let s = text
      .replace(/\|/g, ', ')
      .replace(/→/g, lang === 'hi' ? ' से ' : ' to ')
      .replace(/≈/g, lang === 'hi' ? ' लगभग ' : ' approximately ')
      .replace(/≠/g, lang === 'hi' ? ' बराबर नहीं ' : ' not equal to ')
      .replace(/≤/g, lang === 'hi' ? ' कम या बराबर ' : ' less than or equal to ')
      .replace(/≥/g, lang === 'hi' ? ' अधिक या बराबर ' : ' greater than or equal to ')
      .replace(/×/g, lang === 'hi' ? ' गुना ' : ' times ')
      .replace(/÷/g, lang === 'hi' ? ' भाग ' : ' divided by ')
      .replace(/√/g, lang === 'hi' ? ' वर्गमूल ' : ' square root of ')
      .replace(/²/g, lang === 'hi' ? ' वर्ग ' : ' squared ')
      .replace(/³/g, lang === 'hi' ? ' घन ' : ' cubed ')
      .replace(/π/g, lang === 'hi' ? ' पाई ' : ' pi ')
      .replace(/θ/g, lang === 'hi' ? ' थीटा ' : ' theta ')
      .replace(/ω/g, lang === 'hi' ? ' ओमेगा ' : ' omega ')
      .replace(/λ/g, lang === 'hi' ? ' लैम्ब्डा ' : ' lambda ')
      .replace(/μ/g, lang === 'hi' ? ' म्यू ' : ' mu ')
      .replace(/Δ/g, lang === 'hi' ? ' डेल्टा ' : ' delta ')
      .replace(/°/g, lang === 'hi' ? ' डिग्री ' : ' degrees ')
      .replace(/·/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();

    if (lang === 'en') {
      s = s
        .replace(/\bm\/s²\b/g, 'meters per second squared')
        .replace(/\bm\/s\b/g, 'meters per second')
        .replace(/\bHz\b/g, 'Hertz')
        .replace(/\bΩ\b/g, 'ohms');
    }

    return s;
  }

  private stopAudioElement() {
    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.onended = null;
        this.activeBufferSource.stop();
        this.activeBufferSource.disconnect();
      } catch {
        // Ignore stop errors
      }
      this.activeBufferSource = null;
    }

    if (this.audioEl) {
      try {
        this.audioEl.onplay = null;
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore pause errors
      }
    }
    if (this.currentBlobUrl) {
      try {
        URL.revokeObjectURL(this.currentBlobUrl);
      } catch {
        // Ignore revoke errors
      }
      this.currentBlobUrl = null;
    }
  }

  public stopSpeaking() {
    this.speechToken += 1;

    if (this.fetchAbort) {
      try {
        this.fetchAbort.abort();
      } catch {
        // Ignore abort errors
      }
      this.fetchAbort = null;
    }

    this.stopAudioElement();

    if (this.state.speaking || this.state.voiceLoading || this.state.activeSource !== 'idle') {
      this.patch({ speaking: false, voiceLoading: false, activeSource: 'idle' });
    }
  }

  public setEnabled(enabled: boolean) {
    this.unlockOnUserGesture();
    if (!enabled) {
      this.stopSpeaking();
    }
    this.patch({ enabled, aiError: null, voiceNotice: null });
  }

  public toggleEnabled(
    sim?: PhysicsSimulation,
    params?: Record<string, number>,
    telemetry?: LiveSimTelemetry | null,
    sceneMode: SceneMode = 'lab',
    appLang: LanguageMode = 'en'
  ) {
    this.unlockOnUserGesture();
    const next = !this.state.enabled;
    this.setEnabled(next);
    if (next && sim && params) {
      // Explicit user tap on Narrator button -> speak once via Gemini TTS
      this.narrateCurrent(sim, params, telemetry ?? null, sceneMode, appLang, true);
    }
  }

  private replayIfActive() {
    if (this.lastSpokenPayload && (this.state.speaking || this.state.voiceLoading)) {
      const { text, appLang, source } = this.lastSpokenPayload;
      this.speakBilingual(text, appLang, source, true);
    }
  }

  public setVoiceLang(voiceLang: NarratorLang) {
    this.unlockOnUserGesture();
    this.patch({ voiceLang, voiceNotice: null });
    this.persistSettings();
    this.replayIfActive();
  }

  public setEngineMode(_engineMode: NarratorEngineMode) {
    // Pure Gemini API narration mode
    this.patch({ engineMode: 'auto', voiceNotice: null });
  }

  public setAiVoiceName(aiVoiceName: GeminiVoiceName) {
    this.unlockOnUserGesture();
    this.patch({ aiVoiceName, voiceNotice: null });
    this.persistSettings();
    this.replayIfActive();
  }

  public setPreferredLocalVoice(_lang: 'en' | 'hi', _voiceURI: string) {
    // No-op: pure Gemini API narration
  }

  public setRate(rate: number) {
    this.unlockOnUserGesture();
    const clamped = Math.max(0.75, Math.min(1.5, rate));
    this.patch({ rate: clamped });
    this.persistSettings();
    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.playbackRate.value = clamped;
      } catch {
        // Ignore
      }
    } else if (this.audioEl && !this.audioEl.paused) {
      try {
        this.audioEl.playbackRate = clamped;
      } catch {
        // Ignore
      }
    }
  }

  public setStyle(style: NarratorStyle) {
    this.patch({ style });
    this.persistSettings();
  }

  public setSimplicityLevel(
    level: SimplicityLevel,
    sim?: PhysicsSimulation,
    params?: Record<string, number>,
    telemetry?: LiveSimTelemetry | null,
    sceneMode: SceneMode = 'lab',
    appLang: LanguageMode = 'en'
  ) {
    this.unlockOnUserGesture();
    this.patch({ simplicityLevel: level, aiAnalogyTag: null, aiError: null });
    if (sim && params) {
      this.narrateCurrent(sim, params, telemetry ?? null, sceneMode, appLang, true);
    }
  }

  public stepSimpler(
    sim: PhysicsSimulation,
    params: Record<string, number>,
    telemetry: LiveSimTelemetry | null,
    sceneMode: SceneMode,
    appLang: LanguageMode
  ) {
    this.unlockOnUserGesture();
    const nextLevel: SimplicityLevel =
      this.state.simplicityLevel === 1 ? 2 : this.state.simplicityLevel === 2 ? 3 : 3;
    this.patch({ simplicityLevel: nextLevel, aiAnalogyTag: null, aiError: null });
    this.narrateCurrent(sim, params, telemetry, sceneMode, appLang, true);
  }

  private makeCacheKey(text: string, lang: 'en' | 'hi', voiceName: GeminiVoiceName): string {
    return `/__tts_cache/${lang}_${voiceName}_${hashString(`${lang}|${voiceName}|${text}`)}.wav`;
  }

  private async refreshCachedClipCount() {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    try {
      const cache = await caches.open(TTS_CACHE_NAME);
      const keys = await cache.keys();
      if (keys.length !== this.state.cachedClipCount) {
        this.patch({ cachedClipCount: keys.length });
      }
    } catch {
      // Ignore cache API errors
    }
  }

  private async getCachedWav(cacheKey: string): Promise<Blob | null> {
    const inMem = this.memWavCache.get(cacheKey);
    if (inMem) return inMem;
    if (typeof window === 'undefined' || !('caches' in window)) return null;
    try {
      const cache = await caches.open(TTS_CACHE_NAME);
      const matched = await cache.match(cacheKey);
      if (!matched) return null;
      const blob = await matched.blob();
      if (blob && blob.size > 256) {
        this.memWavCache.set(cacheKey, blob);
        return blob;
      }
    } catch {
      // Ignore cache read error
    }
    return null;
  }

  private async storeCachedWav(cacheKey: string, blob: Blob) {
    this.memWavCache.set(cacheKey, blob);
    if (this.memWavCache.size > MAX_CACHED_CLIPS) {
      const firstKey = this.memWavCache.keys().next().value;
      if (firstKey) this.memWavCache.delete(firstKey);
    }
    if (typeof window === 'undefined' || !('caches' in window)) return;
    try {
      const cache = await caches.open(TTS_CACHE_NAME);
      await cache.put(
        cacheKey,
        new Response(blob, {
          headers: { 'Content-Type': 'audio/wav' },
        })
      );
      const keys = await cache.keys();
      if (keys.length > MAX_CACHED_CLIPS) {
        const toRemove = keys.slice(0, keys.length - MAX_CACHED_CLIPS);
        await Promise.all(toRemove.map((k) => cache.delete(k)));
      }
      this.patch({ cachedClipCount: Math.min(keys.length, MAX_CACHED_CLIPS) });
    } catch {
      // Ignore quota errors
    }
  }

  public async clearCachedVoices(): Promise<void> {
    this.memWavCache.clear();
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        await caches.delete(TTS_CACHE_NAME);
      } catch {
        // Ignore
      }
    }
    this.patch({ cachedClipCount: 0 });
  }

  private async playWavBlob(
    blob: Blob,
    token: number,
    sourceKind: 'ai-live' | 'ai-cache',
    voiceLabel: string
  ) {
    if (token !== this.speechToken) return;

    // Primary path: Gesture-unlocked Web Audio AudioContext
    const ctx = this.ensureNarratorAudioCtx();
    if (ctx) {
      try {
        if ((ctx.state as string) !== 'running') {
          await ctx.resume();
        }
        if (token !== this.speechToken) return;
        const arrayBuf = await blob.arrayBuffer();
        if (token !== this.speechToken) return;
        const audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
        if (token !== this.speechToken) return;

        if (this.activeBufferSource) {
          try {
            this.activeBufferSource.onended = null;
            this.activeBufferSource.stop();
            this.activeBufferSource.disconnect();
          } catch {
            // Ignore
          }
          this.activeBufferSource = null;
        }

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = this.state.rate;
        source.connect(ctx.destination);
        this.activeBufferSource = source;

        source.onended = () => {
          if (this.activeBufferSource === source) {
            this.activeBufferSource = null;
          }
          if (token !== this.speechToken) return;
          this.patch({ speaking: false, voiceLoading: false, activeSource: 'idle' });
        };

        this.patch({
          speaking: true,
          voiceLoading: false,
          activeSource: sourceKind,
          activeVoiceLabel: voiceLabel,
          activeVoiceLocal: sourceKind === 'ai-cache',
          voiceNotice: null,
        });

        source.start(0);
        return;
      } catch {
        // Fall through to HTMLAudioElement backup below
      }
    }

    // Secondary path: HTMLAudioElement backup
    if (token !== this.speechToken) return;
    const audio = this.ensureAudioElement();
    if (!audio) {
      this.patch({
        speaking: false,
        voiceLoading: false,
        activeSource: 'idle',
        voiceNotice: 'Browser audio playback is unavailable on this device.',
      });
      return;
    }

    if (this.currentBlobUrl) {
      try {
        URL.revokeObjectURL(this.currentBlobUrl);
      } catch {
        // Ignore
      }
    }

    const url = URL.createObjectURL(blob);
    this.currentBlobUrl = url;
    audio.src = url;
    audio.playbackRate = this.state.rate;

    audio.onplay = () => {
      if (token !== this.speechToken) return;
      this.patch({
        speaking: true,
        voiceLoading: false,
        activeSource: sourceKind,
        activeVoiceLabel: voiceLabel,
        activeVoiceLocal: sourceKind === 'ai-cache',
        voiceNotice: null,
      });
    };

    audio.onended = () => {
      if (token !== this.speechToken) return;
      this.patch({ speaking: false, voiceLoading: false, activeSource: 'idle' });
    };

    audio.onerror = () => {
      if (token !== this.speechToken) return;
      this.patch({
        speaking: false,
        voiceLoading: false,
        activeSource: 'idle',
        voiceNotice: 'Could not decode Gemini narration audio. Tap Speak to try again.',
      });
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (token !== this.speechToken) return;
        this.patch({
          speaking: false,
          voiceLoading: false,
          activeSource: 'idle',
          voiceNotice: 'Audio playback was blocked by the browser. Tap Speak once to allow audio.',
        });
      });
    }
  }

  private async speakWithGemini(spokenText: string, targetLang: 'en' | 'hi', token: number) {
    const voiceName = this.state.aiVoiceName;
    const cacheKey = this.makeCacheKey(spokenText, targetLang, voiceName);

    // 1. Instant replay from cached Gemini WAV clip if already generated
    const cached = await this.getCachedWav(cacheKey);
    if (token !== this.speechToken) return;
    if (cached) {
      await this.playWavBlob(cached, token, 'ai-cache', `Gemini ${voiceName}`);
      return;
    }

    // 2. Call server-side Gemini 3.8 TTS (/api/narrate-tts)
    const controller = new AbortController();
    this.fetchAbort = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);

    this.patch({ voiceLoading: true, voiceNotice: null });

    try {
      const res = await fetch('/api/narrate-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          text: spokenText.slice(0, 600),
          lang: targetLang,
          voiceName,
        }),
      });
      window.clearTimeout(timeoutId);

      if (token !== this.speechToken) return;

      if (!res.ok) {
        let serverError = `Gemini voice error (HTTP ${res.status}).`;
        try {
          const data = (await res.json()) as { error?: string };
          if (data?.error) serverError = data.error;
        } catch {
          // Non-JSON error response
        }
        this.patch({
          speaking: false,
          voiceLoading: false,
          activeSource: 'idle',
          voiceNotice: serverError,
        });
        return;
      }

      const blob = await res.blob();
      if (token !== this.speechToken) return;
      if (!blob || blob.size < 256) {
        this.patch({
          speaking: false,
          voiceLoading: false,
          activeSource: 'idle',
          voiceNotice: 'Gemini returned an empty audio clip. Please try again.',
        });
        return;
      }

      void this.storeCachedWav(cacheKey, blob);
      await this.playWavBlob(
        blob,
        token,
        'ai-live',
        `Gemini ${voiceName} (${targetLang === 'hi' ? 'हिंदी' : 'EN'})`
      );
    } catch (err: unknown) {
      window.clearTimeout(timeoutId);
      if (token !== this.speechToken) return;
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      this.patch({
        speaking: false,
        voiceLoading: false,
        activeSource: 'idle',
        voiceNotice: isAbort
          ? 'Gemini voice request timed out. Please check your connection and tap Speak again.'
          : 'Could not reach the Gemini voice server. Check your internet connection or Settings > Secrets.',
      });
    }
  }

  public testOfflineVoice(lang: 'en' | 'hi'): boolean {
    this.unlockOnUserGesture();
    const sample: BilingualText =
      lang === 'hi'
        ? {
            en: 'MechaniLive Hindi voice check is working clearly.',
            hi: 'मैकेनी लाइव की हिंदी आवाज़ स्पष्ट रूप से काम कर रही है।',
          }
        : {
            en: 'MechaniLive narrator voice is working loud and clear.',
            hi: 'मैकेनी लाइव की आवाज़ स्पष्ट रूप से काम कर रही है।',
          };

    this.stopSpeaking();
    const token = this.speechToken;
    const spoken = this.cleanForSpeech(lang === 'hi' ? sample.hi : sample.en, lang);
    void this.speakWithGemini(spoken, lang, token);
    return true;
  }

  public speakBilingual(
    text: BilingualText,
    appLang: LanguageMode,
    source: NarratorSnapshot['captionSource'],
    forceSpeak = false
  ) {
    this.lastSpokenPayload = { text, appLang, source };
    this.patch({
      enabled: forceSpeak ? true : this.state.enabled,
      captionEn: text.en,
      captionHi: text.hi,
      captionSource: source,
      aiError: null,
      voiceNotice: null,
    });

    if (!forceSpeak) return;

    const targetLang = this.resolveTargetLang(appLang);
    const rawPrimary = targetLang === 'hi' ? text.hi || text.en : text.en;
    const spoken = this.cleanForSpeech(rawPrimary, targetLang);
    if (!spoken) return;

    this.stopSpeaking();
    const token = this.speechToken;
    void this.speakWithGemini(spoken, targetLang, token);
  }

  public narrateCurrent(
    sim: PhysicsSimulation,
    params: Record<string, number>,
    telemetry: LiveSimTelemetry | null,
    sceneMode: SceneMode,
    appLang: LanguageMode,
    forceSpeak = false
  ) {
    const scenario = getRealLifeScenario(sim);
    const levelText = scenario.levels[this.state.simplicityLevel];
    const primary = telemetry?.readouts?.[0];
    let text: BilingualText;

    if (sceneMode === 'reallife') {
      text = {
        en: `${scenario.realLifeStory.en} ${levelText.en}`,
        hi: `${scenario.realLifeStory.hi} ${levelText.hi}`,
      };
    } else {
      text = {
        en: `${sim.title.en}. ${levelText.en}${primary ? ` Right now, ${primary.label.en} is ${primary.value} ${primary.unit}.` : ''}`,
        hi: `${sim.title.hi}। ${levelText.hi}${primary ? ` अभी ${primary.label.hi} का मान ${primary.value} ${primary.unit} है।` : ''}`,
      };
    }

    this.speakBilingual(text, appLang, 'concept', forceSpeak);
  }

  /**
   * Tap-only Narrator policy: dragging sliders never auto-triggers speech.
   */
  public narrateSliderChange(
    _sim: PhysicsSimulation,
    _changedKey: string,
    _newValue: number,
    _params: Record<string, number>,
    _telemetry: LiveSimTelemetry | null,
    _sceneMode: SceneMode,
    _appLang: LanguageMode
  ) {
    // Intentionally silent on slider changes; user taps Speak to narrate.
  }

  public narrateWhyDidThatHappen(
    sim: PhysicsSimulation,
    params: Record<string, number>,
    telemetry: LiveSimTelemetry | null,
    sceneMode: SceneMode,
    appLang: LanguageMode,
    lastChangedVarKey?: string | null
  ) {
    this.unlockOnUserGesture();
    const why = buildWhyDidThatHappen(sim, params, telemetry, sceneMode, lastChangedVarKey);
    this.speakBilingual(why, appLang, 'why', true);
  }

  public async requestAiSimpler(
    sim: PhysicsSimulation,
    params: Record<string, number>,
    telemetry: LiveSimTelemetry | null,
    sceneMode: SceneMode,
    appLang: LanguageMode
  ) {
    this.unlockOnUserGesture();
    this.patch({ aiLoading: true, aiError: null, voiceNotice: null });
    const paramsSummary = sim.variables
      .map((v) => `${v.label.en} (${v.symbol}) = ${params[v.key] ?? v.defaultValue} ${v.unit}`)
      .join(', ');
    try {
      const res = await fetch('/api/narrate-simpler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          simTitle: sim.title.en,
          formula: sim.formulaDisplay,
          telemetryFormula: telemetry?.substitutedFormula || sim.formulaDisplay,
          paramsSummary,
          sceneMode,
          currentLevel: this.state.simplicityLevel,
          previousText: this.state.captionEn,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.narration) {
        throw new Error(data?.error || 'Could not generate simpler explanation right now.');
      }
      const { explanationEn, explanationHi, analogyTag } = data.narration;
      this.patch({
        aiLoading: false,
        simplicityLevel: 3,
        aiAnalogyTag: analogyTag || 'Everyday Analogy',
      });
      this.speakBilingual(
        { en: explanationEn, hi: explanationHi || explanationEn },
        appLang,
        'ai',
        true
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not reach Gemini.';
      this.patch({
        aiLoading: false,
        aiError: msg,
        voiceNotice: msg,
      });
    }
  }
}

export const narratorEngine = new GeminiNarratorEngine();

export function useNarrator(): NarratorSnapshot {
  const [snap, setSnap] = useState<NarratorSnapshot>(() => narratorEngine.getState());
  useEffect(() => {
    return narratorEngine.subscribe(() => setSnap(narratorEngine.getState()));
  }, []);
  return snap;
}
