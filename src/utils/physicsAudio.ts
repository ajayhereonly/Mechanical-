import { useSyncExternalStore } from 'react';
import { BilingualText } from '../types/physics';

export type ExamCueType = 'correct' | 'wrong' | 'tick' | 'warning' | 'submit' | 'flip';

export interface AudioProfileMeta {
  kind: 'continuous' | 'event';
  label: BilingualText;
}

const STORAGE_AUDIO_KEY = 'mechanilive_audio_v1';

export const AUDIO_CAPABLE_SIMS: Record<string, AudioProfileMeta> = {
  'otto-diesel-cycle': {
    kind: 'continuous',
    label: { en: '4-Stroke Engine Firing & RPM', hi: '4-स्ट्रोक इंजन फायरिंग व RPM ध्वनि' },
  },
  'polytropic-pv': {
    kind: 'event',
    label: { en: 'Piston Compression Stroke Pulse', hi: 'पिस्टन संपीड़न स्ट्रोक ध्वनि' },
  },
  'carnot-cycle': {
    kind: 'event',
    label: { en: '4-Stage Carnot Cycle Ticks', hi: 'कार्नोट चक्र चरण टिक' },
  },
  'rankine-cycle': {
    kind: 'continuous',
    label: { en: 'Steam Turbine Whine & Boiler Hum', hi: 'स्टीम टर्बाइन व बॉयलर ध्वनि' },
  },
  'venturi-bernoulli': {
    kind: 'continuous',
    label: { en: 'Venturi Throat Jet Rush', hi: 'वेंचुरी कंठ प्रवाह ध्वनि' },
  },
  'pipe-darcy-friction': {
    kind: 'continuous',
    label: { en: 'Pipeline Turbulent Flow Hum', hi: 'पाइपलाइन प्रवाह ध्वनि' },
  },
  'reynolds-boundary': {
    kind: 'continuous',
    label: { en: 'Laminar vs Turbulent Flow Tone', hi: 'स्तरीय बनाम प्रक्षुब्ध ध्वनि' },
  },
  'pelton-turbine': {
    kind: 'continuous',
    label: { en: 'Pelton High-Head Jet & Runner', hi: 'पेल्टन जल जेट व रनर ध्वनि' },
  },
  'centrifugal-pump': {
    kind: 'continuous',
    label: { en: 'Centrifugal Impeller Motor Hum', hi: 'अपकेंद्री पंप मोटर ध्वनि' },
  },
  'francis-reaction': {
    kind: 'continuous',
    label: { en: 'Hydro Turbine Runner Resonance', hi: 'फ्रांसिस टर्बाइन अनुनाद' },
  },
  'composite-conduction': {
    kind: 'continuous',
    label: { en: 'Thermal Flux Harmonic Tone', hi: 'ऊष्मा प्रवाह स्वर' },
  },
  'heat-exchanger-lmtd': {
    kind: 'continuous',
    label: { en: 'Counter-Flow Exchange Hum', hi: 'ऊष्मा विनिमयक प्रवाह स्वर' },
  },
  'radiation-stefan': {
    kind: 'continuous',
    label: { en: 'Furnace T⁴ Radiation Pitch', hi: 'भट्टी विकिरण आवृत्ति स्वर' },
  },
  'vcr-refrigeration': {
    kind: 'continuous',
    label: { en: 'AC Compressor & Chiller Hum', hi: 'AC कंप्रेसर ध्वनि' },
  },
  'psychrometry-ac': {
    kind: 'continuous',
    label: { en: 'HVAC Air Handling Blower', hi: 'HVAC एयर ब्लोअर स्वर' },
  },
  'belt-drive-friction': {
    kind: 'continuous',
    label: { en: 'Pulley & Belt Drive Whir', hi: 'बेल्ट-पुली ड्राइव ध्वनि' },
  },
  'truss-equilibrium': {
    kind: 'event',
    label: { en: 'Structural Tension Ping', hi: 'ट्रस तनाव संकेत' },
  },
  'flywheel-energy': {
    kind: 'continuous',
    label: { en: 'Heavy Flywheel Spin Hum', hi: 'फ्लाईव्हील घूर्णन ध्वनि' },
  },
  'beam-sfd-bmd': {
    kind: 'event',
    label: { en: 'Beam Load Stress Cue', hi: 'बीम भार प्रतिबल संकेत' },
  },
  'mohrs-circle': {
    kind: 'event',
    label: { en: 'Principal Stress Rotation Cue', hi: 'मुख्य प्रतिबल घूर्णन संकेत' },
  },
  'shaft-torsion': {
    kind: 'continuous',
    label: { en: 'Rotating Drive Shaft Hum', hi: 'घूमते शाफ्ट की ध्वनि' },
  },
  'euler-buckling': {
    kind: 'event',
    label: { en: 'Column Buckling Flex Tick', hi: 'स्तंभ बकलिंग संकेत' },
  },
  'pressure-vessel': {
    kind: 'continuous',
    label: { en: 'Pressurized Steam Drum Hum', hi: 'दाब पात्र स्टीम ध्वनि' },
  },
  'helical-spring': {
    kind: 'event',
    label: { en: 'Spring Coil Bounce Tick', hi: 'स्प्रिंग दोलन टिक' },
  },
  'journal-bearing': {
    kind: 'continuous',
    label: { en: 'Hydrodynamic Journal Spin', hi: 'जर्नल बेयरिंग घूर्णन ध्वनि' },
  },
  'four-bar-slider': {
    kind: 'event',
    label: { en: 'TDC / BDC Crank Stroke Ticks', hi: 'TDC / BDC क्रैंक टिक' },
  },
  'spur-gear-train': {
    kind: 'event',
    label: { en: 'Involute Gear Tooth Mesh Clicks', hi: 'गियर दाँता मेशिंग क्लिक' },
  },
  'damped-vibration': {
    kind: 'continuous',
    label: { en: 'Resonance & Isolation Frequency', hi: 'कंपन अनुनाद आवृत्ति ध्वनि' },
  },
  'merchant-cutting': {
    kind: 'continuous',
    label: { en: 'CNC Lathe Cutting Tool Whine', hi: 'लेथ मशीन कटिंग ध्वनि' },
  },
  'rolling-sheetmetal': {
    kind: 'continuous',
    label: { en: 'Steel Rolling Mill Rumble', hi: 'स्टील रोलिंग मिल ध्वनि' },
  },
  'casting-welding': {
    kind: 'continuous',
    label: { en: 'Arc Welding Crackle & Buzz', hi: 'आर्क वेल्डिंग ध्वनि' },
  },
};

export function getAudioProfile(simId: string): AudioProfileMeta {
  return (
    AUDIO_CAPABLE_SIMS[simId] ?? {
      kind: 'continuous',
      label: { en: 'Live Mechanical Simulation Sound', hi: 'लाइव यांत्रिक सिमुलेशन ध्वनि' },
    }
  );
}

export function hasPhysicsAudio(_simId: string): boolean {
  return true;
}

export interface AudioSettingsSnapshot {
  enabled: boolean;
  volume: number;
  unlocked: boolean;
  contextState: string;
}

function loadSavedAudioSettings(): { enabled: boolean; volume: number } {
  if (typeof window === 'undefined') return { enabled: false, volume: 0.6 };
  try {
    const raw = localStorage.getItem(STORAGE_AUDIO_KEY);
    if (!raw) return { enabled: false, volume: 0.6 };
    const parsed = JSON.parse(raw);
    return {
      enabled: false,
      volume: typeof parsed?.volume === 'number' ? Math.max(0.05, Math.min(1, parsed.volume)) : 0.6,
    };
  } catch {
    return { enabled: false, volume: 0.6 };
  }
}

function saveAudioSettings(_enabled: boolean, volume: number) {
  try {
    localStorage.setItem(STORAGE_AUDIO_KEY, JSON.stringify({ enabled: false, volume }));
  } catch {
    // Ignore storage errors
  }
}

const initialSaved = loadSavedAudioSettings();

let snapshot: AudioSettingsSnapshot = {
  enabled: initialSaved.enabled,
  volume: initialSaved.volume,
  unlocked: false,
  contextState: 'idle',
};

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((fn) => fn());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AudioSettingsSnapshot {
  return snapshot;
}

export function usePhysicsAudio(): AudioSettingsSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let unlockBound = false;
let lastSliderCueMs = 0;

interface ContinuousNodes {
  simId: string;
  osc1: OscillatorNode;
  osc2: OscillatorNode | null;
  lfo: OscillatorNode | null;
  lfoGain: GainNode | null;
  gain1: GainNode;
  gain2: GainNode | null;
  filter: BiquadFilterNode;
  outGain: GainNode;
}

let activeCont: ContinuousNodes | null = null;

const eventMem = {
  simId: '',
  lastSign: 0,
  lastBucket: -1,
  lastClickTime: -10,
};

function syncContextStateMeta() {
  const nextState = audioCtx ? (audioCtx.state as string) : 'idle';
  const nextUnlocked = nextState === 'running';
  if (snapshot.contextState !== nextState || snapshot.unlocked !== nextUnlocked) {
    snapshot = { ...snapshot, contextState: nextState, unlocked: nextUnlocked };
    emitChange();
  }
}

function ensureAudioContext(forceCreate = false): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx && (forceCreate || snapshot.enabled)) {
    audioCtx = new Ctor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = snapshot.enabled ? snapshot.volume * 0.36 : 0;
    masterGain.connect(audioCtx.destination);
    audioCtx.onstatechange = () => syncContextStateMeta();
    syncContextStateMeta();
  }

  if (audioCtx) {
    const st = audioCtx.state as string;
    if ((st === 'suspended' || st === 'interrupted') && (forceCreate || snapshot.enabled)) {
      audioCtx
        .resume()
        .then(() => syncContextStateMeta())
        .catch(() => syncContextStateMeta());
    }
  }
  return audioCtx;
}

export function unlockAudioOnGesture() {
  const ctx = ensureAudioContext(snapshot.enabled);
  if (!ctx) return;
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
          // Ignore
        }
        if (masterGain && snapshot.enabled) {
          masterGain.gain.setTargetAtTime(snapshot.volume * 0.36, ctx.currentTime, 0.02);
        }
        syncContextStateMeta();
      })
      .catch(() => {});
  } else {
    syncContextStateMeta();
  }
}

export function installGlobalAudioUnlock() {
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;

  const onGesture = () => {
    if (snapshot.enabled || audioCtx) unlockAudioOnGesture();
  };

  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('touchstart', onGesture, { passive: true });
  window.addEventListener('click', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && snapshot.enabled) {
      unlockAudioOnGesture();
    } else if (document.visibilityState === 'hidden') {
      stopPhysicsAudio();
    }
  });
}

function triggerTick(freq = 780, dur = 0.032, level = 0.42) {
  if (!snapshot.enabled) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.65), now + dur);
  g.gain.setValueAtTime(0.0008, now);
  g.gain.linearRampToValueAtTime(level, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(now);
  osc.stop(now + dur + 0.015);
}

function triggerConfirmChime() {
  triggerTick(660, 0.055, 0.35);
}

export function setAudioEnabled(nextEnabled: boolean, playConfirm = true) {
  const changed = snapshot.enabled !== nextEnabled;
  snapshot = { ...snapshot, enabled: nextEnabled };
  saveAudioSettings(snapshot.enabled, snapshot.volume);
  emitChange();

  if (nextEnabled) {
    const ctx = ensureAudioContext(true);
    if (ctx && masterGain) {
      const st = ctx.state as string;
      if (st === 'suspended' || st === 'interrupted') {
        ctx.resume().then(() => syncContextStateMeta()).catch(() => {});
      }
      masterGain.gain.setTargetAtTime(snapshot.volume * 0.36, ctx.currentTime, 0.025);
      if (changed && playConfirm) triggerConfirmChime();
    }
  } else {
    stopPhysicsAudio();
    if (audioCtx && masterGain) {
      masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.025);
    }
  }
}

export function toggleAudio() {
  setAudioEnabled(!snapshot.enabled, true);
}

export function setAudioVolume(nextVol: number) {
  const clamped = Math.max(0, Math.min(1, nextVol));
  snapshot = { ...snapshot, volume: clamped };
  saveAudioSettings(snapshot.enabled, snapshot.volume);
  emitChange();
  if (audioCtx && masterGain && snapshot.enabled) {
    masterGain.gain.setTargetAtTime(clamped * 0.36, audioCtx.currentTime, 0.03);
  }
}

export function getAudioEngineStatus() {
  return {
    supported:
      typeof window !== 'undefined' &&
      Boolean(
        window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      ),
    enabled: snapshot.enabled,
    volume: snapshot.volume,
    state: audioCtx ? (audioCtx.state as string) : 'idle',
    sampleRate: audioCtx ? audioCtx.sampleRate : 0,
  };
}

export async function testOfflinePhysicsSound(): Promise<{
  ok: boolean;
  state: string;
  sampleRate: number;
}> {
  const ctx = ensureAudioContext(true);
  if (!ctx || !masterGain) {
    return { ok: false, state: 'unsupported', sampleRate: 0 };
  }
  try {
    if ((ctx.state as string) !== 'running') {
      await ctx.resume();
    }
    syncContextStateMeta();

    const now = ctx.currentTime;
    const testGain = ctx.createGain();
    testGain.gain.value = Math.max(0.22, snapshot.volume * 0.42);
    testGain.connect(ctx.destination);

    const freqs = [330, 440, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.linearRampToValueAtTime(0.45, now + idx * 0.07 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.07 + 0.24);
      osc.connect(g);
      g.connect(testGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.26);
    });

    return { ok: true, state: ctx.state, sampleRate: ctx.sampleRate };
  } catch {
    return { ok: false, state: ctx.state, sampleRate: ctx.sampleRate };
  }
}

export function playSliderStepCue(normalizedVal: number) {
  if (!snapshot.enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastSliderCueMs < 85) return;
  lastSliderCueMs = nowMs;
  const clamped = Math.max(0, Math.min(1, normalizedVal));
  triggerTick(300 + clamped * 460, 0.022, 0.16);
}

export function stopPhysicsAudio() {
  if (!activeCont) return;
  const nodes = activeCont;
  activeCont = null;
  try {
    const now = audioCtx ? audioCtx.currentTime : 0;
    nodes.outGain.gain.cancelScheduledValues(now);
    nodes.outGain.gain.setTargetAtTime(0.0001, now, 0.02);
    window.setTimeout(() => {
      try {
        nodes.osc1.stop();
        nodes.osc1.disconnect();
        if (nodes.osc2) { nodes.osc2.stop(); nodes.osc2.disconnect(); }
        if (nodes.lfo) { nodes.lfo.stop(); nodes.lfo.disconnect(); }
        if (nodes.lfoGain) nodes.lfoGain.disconnect();
        nodes.gain1.disconnect();
        if (nodes.gain2) nodes.gain2.disconnect();
        nodes.filter.disconnect();
        nodes.outGain.disconnect();
      } catch {
        // Already stopped
      }
    }, 90);
  } catch {
    // Ignore
  }
}

function startContinuousForSim(simId: string): ContinuousNodes | null {
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return null;
  if ((ctx.state as string) !== 'running') ctx.resume().catch(() => {});

  if (activeCont && activeCont.simId === simId) return activeCont;
  stopPhysicsAudio();

  const outGain = ctx.createGain();
  outGain.gain.value = 0.0001;
  outGain.connect(masterGain);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 950;
  filter.connect(outGain);

  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  gain1.gain.value = 0.45;
  osc1.connect(gain1);
  gain1.connect(filter);

  let osc2: OscillatorNode | null = null;
  let gain2: GainNode | null = null;
  let lfo: OscillatorNode | null = null;
  let lfoGain: GainNode | null = null;

  if (simId === 'otto-diesel-cycle' || simId === 'rolling-sheetmetal' || simId === 'casting-welding') {
    // Rich mechanical engine/machining sawtooth + rhythmic firing LFO
    osc1.type = 'sawtooth';
    filter.frequency.value = simId === 'casting-welding' ? 1400 : 420;
    lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.22;
    lfo.connect(lfoGain);
    lfoGain.connect(gain1.gain);
    lfo.start();
  } else if (simId === 'pelton-turbine' || simId === 'venturi-bernoulli' || simId === 'rankine-cycle' || simId === 'centrifugal-pump' || simId === 'francis-reaction') {
    // Smooth dual-harmonic turbine/pump hum
    osc1.type = 'triangle';
    osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    gain2 = ctx.createGain();
    gain2.gain.value = 0.28;
    osc2.connect(gain2);
    gain2.connect(filter);
    osc2.start();
  } else if (simId === 'merchant-cutting') {
    osc1.type = 'sawtooth';
    filter.frequency.value = 1150;
  } else {
    osc1.type = 'triangle';
    filter.frequency.value = 780;
  }

  osc1.start();

  activeCont = { simId, osc1, osc2, lfo, lfoGain, gain1, gain2, filter, outGain };
  return activeCont;
}

export function syncPhysicsAudioFrame(
  simId: string,
  t: number,
  _dt: number,
  params: Record<string, number>,
  isPlaying: boolean,
  simSpeed: number
) {
  if (!snapshot.enabled || !isPlaying) {
    if (activeCont) stopPhysicsAudio();
    return;
  }

  if (eventMem.simId !== simId) {
    eventMem.simId = simId;
    eventMem.lastSign = 0;
    eventMem.lastBucket = -1;
    eventMem.lastClickTime = -10;
  }

  const profile = getAudioProfile(simId);

  if (profile.kind === 'continuous') {
    const nodes = startContinuousForSim(simId);
    if (!nodes || !audioCtx) return;
    const now = audioCtx.currentTime;

    if (simId === 'otto-diesel-cycle') {
      const rpm = params.rpm ?? 2400;
      const r = params.r ?? 9;
      const baseFreq = 52 + (rpm / 6000) * 125 + r * 1.4;
      nodes.osc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
      if (nodes.lfo) {
        nodes.lfo.frequency.setTargetAtTime(Math.max(4, (rpm / 60) * 0.4 * simSpeed), now, 0.05);
      }
      nodes.outGain.gain.setTargetAtTime(0.26, now, 0.05);
      return;
    }

    if (simId === 'pelton-turbine' || simId === 'centrifugal-pump' || simId === 'francis-reaction' || simId === 'rankine-cycle') {
      const speedVal = params.N ?? params.H ?? params.Pb ?? 400;
      const freq = Math.min(480, Math.max(95, 110 + (speedVal / 800) * 210));
      nodes.osc1.frequency.setTargetAtTime(freq, now, 0.05);
      if (nodes.osc2) nodes.osc2.frequency.setTargetAtTime(freq * 1.5, now, 0.05);
      nodes.outGain.gain.setTargetAtTime(0.22, now, 0.05);
      return;
    }

    if (simId === 'damped-vibration') {
      const r = params.r ?? 1.0;
      const zeta = params.zeta ?? 0.2;
      const mag = Math.min(4, 1 / Math.max(0.15, Math.hypot(1 - r * r, 2 * zeta * r)));
      const freq = 90 + r * 165;
      nodes.osc1.frequency.setTargetAtTime(freq, now, 0.04);
      nodes.outGain.gain.setTargetAtTime(Math.min(0.35, 0.1 + mag * 0.06), now, 0.05);
      return;
    }

    if (simId === 'merchant-cutting') {
      const V = params.V ?? 80;
      nodes.osc1.frequency.setTargetAtTime(160 + V * 1.9, now, 0.05);
      nodes.outGain.gain.setTargetAtTime(0.18, now, 0.05);
      return;
    }

    // Generic continuous mechanical hum scaled to primary parameter
    const vals = Object.values(params);
    const p0 = vals.length > 0 ? Math.abs(vals[0]) : 50;
    const freq = Math.min(440, Math.max(105, 125 + Math.log10(1 + p0) * 95 + Math.sin(t * 2) * 10));
    nodes.osc1.frequency.setTargetAtTime(freq, now, 0.05);
    if (nodes.osc2) nodes.osc2.frequency.setTargetAtTime(freq * 1.25, now, 0.05);
    nodes.outGain.gain.setTargetAtTime(0.2, now, 0.05);
    return;
  }

  // Event-driven mechanical ticks (gears, slider-crank TDC/BDC, spring bounce, Carnot stages)
  if (activeCont) stopPhysicsAudio();

  if (simId === 'spur-gear-train') {
    const N1 = params.N1 ?? 600;
    const rate = Math.min(18, Math.max(3, (N1 / 90) * simSpeed));
    const bucket = Math.floor(t * rate);
    if (eventMem.lastBucket !== -1 && bucket !== eventMem.lastBucket) {
      triggerTick(960 + (bucket % 2) * 140, 0.018, 0.22);
    }
    eventMem.lastBucket = bucket;
    return;
  }

  if (simId === 'four-bar-slider' || simId === 'helical-spring' || simId === 'euler-buckling') {
    const speed = simId === 'four-bar-slider' ? Math.min(8, ((params.rpm ?? 600) / 140) * simSpeed) : 3.2 * simSpeed;
    const sgn = Math.cos(t * speed) >= 0 ? 1 : -1;
    if (eventMem.lastSign !== 0 && sgn !== eventMem.lastSign) {
      triggerTick(sgn > 0 ? 740 : 540, 0.028, 0.3);
    }
    eventMem.lastSign = sgn;
    return;
  }

  if (simId === 'polytropic-pv' || simId === 'carnot-cycle') {
    const bucket = Math.floor(t * 1.8) % 4;
    if (eventMem.lastBucket !== -1 && bucket !== eventMem.lastBucket) {
      triggerTick(480 + bucket * 90, 0.03, 0.26);
    }
    eventMem.lastBucket = bucket;
  }
}

export function playExamCue(type: ExamCueType) {
  if (!snapshot.enabled) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;

  const playNote = (
    freq: number,
    startOffset: number,
    dur: number,
    wave: OscillatorType,
    level: number
  ) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    g.gain.setValueAtTime(0.0008, now + startOffset);
    g.gain.linearRampToValueAtTime(level, now + startOffset + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + startOffset + dur);
    osc.connect(g);
    g.connect(masterGain!);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + dur + 0.015);
  };

  switch (type) {
    case 'correct':
      playNote(587.33, 0, 0.11, 'sine', 0.36);
      playNote(880.0, 0.085, 0.18, 'sine', 0.4);
      break;
    case 'wrong':
      playNote(260, 0, 0.1, 'triangle', 0.32);
      playNote(215, 0.095, 0.14, 'triangle', 0.28);
      break;
    case 'tick':
      playNote(980, 0, 0.028, 'triangle', 0.22);
      break;
    case 'warning':
      playNote(660, 0, 0.12, 'sine', 0.34);
      playNote(660, 0.16, 0.14, 'sine', 0.34);
      break;
    case 'submit':
      playNote(523.25, 0, 0.14, 'sine', 0.32);
      playNote(659.25, 0.08, 0.16, 'sine', 0.32);
      playNote(783.99, 0.16, 0.24, 'sine', 0.36);
      break;
    case 'flip':
      playNote(620, 0, 0.025, 'sine', 0.18);
      break;
  }
}

export function getPhysicsAudioProfile(simId: string): AudioProfileMeta | undefined {
  return AUDIO_CAPABLE_SIMS[simId];
}

