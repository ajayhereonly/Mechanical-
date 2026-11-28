export type LiveTutorStatus = 'idle' | 'connecting' | 'live' | 'error';

export interface LiveTranscriptEntry {
  id: string;
  role: 'user' | 'tutor';
  text: string;
}

export interface LiveTutorContext {
  simTitle: string;
  formula: string;
  paramsSummary: string;
  language: string;
  voiceName?: string;
}

interface LiveTutorCallbacks {
  onStatus: (status: LiveTutorStatus, error?: string | null) => void;
  onSpeaking: (speaking: boolean) => void;
  onTranscript: (role: 'user' | 'tutor', delta: string) => void;
  onTurnComplete: () => void;
}

function floatTo16BitPcmBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToFloat32Pcm(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

function downsampleTo16k(input: Float32Array, inputRate: number): Float32Array {
  if (inputRate === 16000) return input;
  const ratio = inputRate / 16000;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const idx = Math.min(input.length - 1, Math.floor(i * ratio));
    result[i] = input[idx];
  }
  return result;
}

export class LiveTutorClient {
  private ws: WebSocket | null = null;
  private micStream: MediaStream | null = null;
  private inputCtx: AudioContext | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private playbackCtx: AudioContext | null = null;
  private nextStartTime = 0;
  private scheduledSources = new Set<AudioBufferSourceNode>();
  private muted = false;
  private callbacks: LiveTutorCallbacks;

  constructor(callbacks: LiveTutorCallbacks) {
    this.callbacks = callbacks;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public async connect(ctxInfo: LiveTutorContext): Promise<void> {
    this.disconnect();
    this.callbacks.onStatus('connecting', null);

    try {
      // Unlock 24kHz playback AudioContext synchronously inside click gesture
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) {
        throw new Error('Web Audio is not supported in this browser.');
      }

      this.playbackCtx = new AudioCtor({ sampleRate: 24000 });
      if (this.playbackCtx.state === 'suspended') {
        await this.playbackCtx.resume();
      }
      this.nextStartTime = this.playbackCtx.currentTime;

      // Capture microphone audio
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/live-tutor`;
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'init',
            simTitle: ctxInfo.simTitle,
            formula: ctxInfo.formula,
            paramsSummary: ctxInfo.paramsSummary,
            language: ctxInfo.language,
            voiceName: ctxInfo.voiceName || 'Zephyr',
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            data?: string;
            text?: string;
            message?: string;
          };

          if (msg.type === 'ready') {
            this.startMicStreaming();
            this.callbacks.onStatus('live', null);
          } else if (msg.type === 'audio' && msg.data) {
            this.schedulePcm24k(msg.data);
          } else if (msg.type === 'interrupted') {
            this.stopPlayback();
          } else if (msg.type === 'inputTranscript' && msg.text) {
            this.callbacks.onTranscript('user', msg.text);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            this.callbacks.onTranscript('tutor', msg.text);
          } else if (msg.type === 'turnComplete') {
            this.callbacks.onTurnComplete();
          } else if (msg.type === 'error') {
            this.callbacks.onStatus('error', msg.message || 'Live Tutor error.');
            this.disconnect(false);
          } else if (msg.type === 'closed') {
            this.disconnect();
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        this.callbacks.onStatus('error', 'Could not reach the Live AI Physics Tutor server.');
        this.disconnect(false);
      };

      ws.onclose = () => {
        this.cleanupAudioOnly();
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.name === 'NotAllowedError'
            ? 'Microphone access was blocked. Allow microphone permission to talk with the Live Tutor.'
            : err.message
          : 'Could not start Live Tutor.';
      this.callbacks.onStatus('error', msg);
      this.disconnect(false);
    }
  }

  public sendTextQuestion(text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const clean = text.trim();
    if (!clean) return;
    this.ws.send(JSON.stringify({ type: 'text', text: clean }));
    this.callbacks.onTranscript('user', clean);
    this.callbacks.onTurnComplete();
  }

  private startMicStreaming() {
    if (!this.micStream) return;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;

    const inputCtx = new AudioCtor({ sampleRate: 16000 });
    this.inputCtx = inputCtx;
    const source = inputCtx.createMediaStreamSource(this.micStream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    this.processorNode = processor;

    processor.onaudioprocess = (ev) => {
      if (this.muted || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const channelData = ev.inputBuffer.getChannelData(0);
      const pcm16k = downsampleTo16k(channelData, inputCtx.sampleRate);
      const b64 = floatTo16BitPcmBase64(pcm16k);
      this.ws.send(JSON.stringify({ type: 'audio', audio: b64 }));
    };

    source.connect(processor);
    processor.connect(inputCtx.destination);
  }

  private schedulePcm24k(base64Pcm: string) {
    if (!this.playbackCtx) return;
    const ctx = this.playbackCtx;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const float32 = base64ToFloat32Pcm(base64Pcm);
    if (float32.length === 0) return;

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime + 0.015, this.nextStartTime);
    this.nextStartTime = startTime + buffer.duration;

    this.scheduledSources.add(source);
    this.callbacks.onSpeaking(true);

    source.onended = () => {
      this.scheduledSources.delete(source);
      if (this.scheduledSources.size === 0) {
        this.callbacks.onSpeaking(false);
      }
    };

    source.start(startTime);
  }

  private stopPlayback() {
    this.scheduledSources.forEach((src) => {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Ignore
      }
    });
    this.scheduledSources.clear();
    if (this.playbackCtx) {
      this.nextStartTime = this.playbackCtx.currentTime;
    }
    this.callbacks.onSpeaking(false);
  }

  private cleanupAudioOnly() {
    this.stopPlayback();
    if (this.processorNode) {
      try {
        this.processorNode.onaudioprocess = null;
        this.processorNode.disconnect();
      } catch {}
      this.processorNode = null;
    }
    if (this.inputCtx) {
      this.inputCtx.close().catch(() => {});
      this.inputCtx = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.playbackCtx) {
      this.playbackCtx.close().catch(() => {});
      this.playbackCtx = null;
    }
  }

  public disconnect(emitIdle = true) {
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.onmessage = null;
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    this.cleanupAudioOnly();
    if (emitIdle) {
      this.callbacks.onStatus('idle', null);
    }
  }
}
