import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiApiKey(): string | null {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.API_KEY,
    process.env.GOOGLE_API_KEY,
  ];
  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (
      trimmed.length >= 10 &&
      !trimmed.startsWith('MY_') &&
      !trimmed.includes('YOUR_API_KEY')
    ) {
      return trimmed;
    }
  }
  return null;
}

function createGeminiClient() {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function ensureWavBuffer(rawBuffer: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  if (
    rawBuffer.length >= 12 &&
    rawBuffer.toString('ascii', 0, 4) === 'RIFF' &&
    rawBuffer.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return rawBuffer;
  }
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + rawBuffer.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(rawBuffer.length, 40);
  return Buffer.concat([header, rawBuffer]);
}

const SIMULATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    titleEn: { type: Type.STRING, description: 'Clear English mechanical engineering simulation title (e.g. Brayton Gas Turbine Cycle).' },
    titleHi: { type: Type.STRING, description: 'Accurate Hindi Devanagari title (e.g. ब्रेटन गैस टर्बाइन चक्र).' },
    subtitleEn: { type: Type.STRING, description: 'Short 1-line English engineering subtitle.' },
    subtitleHi: { type: Type.STRING, description: 'Short 1-line Hindi Devanagari engineering subtitle.' },
    chapterEn: { type: Type.STRING, description: 'Mechanical Engineering subject name in English (e.g. Thermodynamics, SOM, Fluid Mechanics, TOM, Heat Transfer, Manufacturing).' },
    chapterHi: { type: Type.STRING, description: 'Mechanical Engineering subject name in Hindi.' },
    formulaDisplay: { type: Type.STRING, description: 'Standard readable symbolic formula, e.g. η_Brayton = 1 − 1 / r_p^((γ−1)/γ).' },
    visualTemplate: {
      type: Type.STRING,
      enum: [
        'orbital',
        'projectile',
        'linear-force',
        'oscillator',
        'wave',
        'field-particles',
        'thermal-gas',
        'fluid-flow',
      ],
      description: 'Best matching interactive engineering animation engine template (orbital for rotors/gears/flywheels, linear-force for beams/belts/cutting/rolling, oscillator for springs/vibrations/cams, thermal-gas for thermodynamic cycles/IC engines/boilers/heat transfer, fluid-flow for pipes/pumps/turbines/venturi).',
    },
    variables: {
      type: Type.ARRAY,
      description: '2 to 4 controllable slider variables used in the math expressions.',
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING, description: 'Short ASCII variable key used in expressions, e.g. P, r, D, L, T, k, N, mu.' },
          symbol: { type: Type.STRING, description: 'Display symbol, e.g. r_p, σ, τ, η, θ, ω, ΔT.' },
          labelEn: { type: Type.STRING, description: 'English parameter name.' },
          labelHi: { type: Type.STRING, description: 'Hindi Devanagari parameter name.' },
          unit: { type: Type.STRING, description: 'Engineering unit symbol, e.g. kN, MPa, kW, bar, K, RPM, mm, m/s, W/m·K.' },
          min: { type: Type.NUMBER },
          max: { type: Type.NUMBER },
          step: { type: Type.NUMBER },
          defaultValue: { type: Type.NUMBER },
        },
        required: ['key', 'symbol', 'labelEn', 'labelHi', 'unit', 'min', 'max', 'step', 'defaultValue'],
      },
    },
    primaryOutput: {
      type: Type.OBJECT,
      properties: {
        symbol: { type: Type.STRING, description: 'Output symbol e.g. η, σ_max, P_cr, h_f, Q, COP.' },
        labelEn: { type: Type.STRING },
        labelHi: { type: Type.STRING },
        unit: { type: Type.STRING },
        expression: {
          type: Type.STRING,
          description:
            'Valid ASCII math expression using variable keys and operators + - * / ^ ( ) and functions sqrt, sin, cos, tan, abs, log, exp, and constants pi, g (9.81). Keep numbers in sensible engineering scale.',
        },
        accent: {
          type: Type.STRING,
          enum: ['force', 'velocity', 'momentum', 'energy'],
        },
      },
      required: ['symbol', 'labelEn', 'labelHi', 'unit', 'expression', 'accent'],
    },
    secondaryOutputs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          symbol: { type: Type.STRING },
          labelEn: { type: Type.STRING },
          labelHi: { type: Type.STRING },
          unit: { type: Type.STRING },
          expression: { type: Type.STRING },
        },
        required: ['symbol', 'labelEn', 'labelHi', 'unit', 'expression'],
      },
    },
    graphXVar: {
      type: Type.STRING,
      description: 'Must match one of the variable keys to sweep on the X-axis of the live curve.',
    },
    explanationEn: {
      type: Type.STRING,
      description: 'Concise, vivid 2-sentence engineering explanation in English mentioning RVUNL JE / GATE / SSC JE insight.',
    },
    explanationHi: {
      type: Type.STRING,
      description: 'Concise, natural 2-sentence engineering explanation in Hindi (Devanagari).',
    },
    realLifeEn: {
      type: Type.STRING,
      description: '1-sentence industrial plant or real machine application in English.',
    },
    realLifeHi: {
      type: Type.STRING,
      description: '1-sentence industrial plant or real machine application in Hindi (Devanagari).',
    },
    whatIfPrompts: {
      type: Type.ARRAY,
      description: 'Exactly 2 classroom What-If engineering prediction challenges.',
      items: {
        type: Type.OBJECT,
        properties: {
          questionEn: { type: Type.STRING },
          questionHi: { type: Type.STRING },
          hintEn: { type: Type.STRING },
          hintHi: { type: Type.STRING },
          answerEn: { type: Type.STRING },
          answerHi: { type: Type.STRING },
          targetValues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                value: { type: Type.NUMBER },
              },
              required: ['key', 'value'],
            },
          },
        },
        required: ['questionEn', 'questionHi', 'hintEn', 'hintHi', 'answerEn', 'answerHi', 'targetValues'],
      },
    },
  },
  required: [
    'titleEn',
    'titleHi',
    'subtitleEn',
    'subtitleHi',
    'chapterEn',
    'chapterHi',
    'formulaDisplay',
    'visualTemplate',
    'variables',
    'primaryOutput',
    'secondaryOutputs',
    'graphXVar',
    'explanationEn',
    'explanationHi',
    'realLifeEn',
    'realLifeHi',
    'whatIfPrompts',
  ],
};

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(getGeminiApiKey()),
  });
});

app.post('/api/generate-simulation', async (req, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt || prompt.length < 2) {
    res.status(400).json({ error: 'Please enter a mechanical engineering formula or topic name.' });
    return;
  }
  if (prompt.length > 300) {
    res.status(400).json({ error: 'Topic prompt is too long. Please keep it under 300 characters.' });
    return;
  }

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Create a live interactive Mechanical Engineering (GATE ME / RVUNL JE / SSC JE / RRB JE) simulation blueprint for: "${prompt}".`,
      config: {
        systemInstruction:
          'You are a master Indian Mechanical Engineering professor and simulation architect teaching for GATE ME, RVUNL JE, SSC JE, and RRB JE. Convert any requested mechanical engineering formula or topic (whether asked in English, Hindi, or Hinglish—such as Brayton cycle, Lewis gear tooth bending, Critical radius of insulation, Fanno flow, Porter governor, Lame thick cylinder, Merchant circle, Rankine reheat, or any custom equation) into a mathematically accurate, classroom-ready parametric simulation blueprint. Ensure: (1) variable keys are simple single-word ASCII identifiers like P, r, D, L, T, k, N, mu, theta; (2) expressions use ONLY those exact variable keys plus basic operators (+, -, *, /, ^, parentheses) and functions (sqrt, sin, cos, tan, abs, log, exp) and constants pi or g; (3) for trigonometric formulas where degrees are intuitive, convert inside expression using (theta * pi / 180); (4) avoid dividing by zero by keeping min > 0 for denominator variables; (5) pick the visualTemplate that best animates the machine or thermal-fluid process; (6) write crystal-clear, natural Hindi Devanagari alongside English.',
        responseMimeType: 'application/json',
        responseSchema: SIMULATION_SCHEMA,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response returned from Gemini model.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ blueprint: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate mechanical simulation.';
    const lower = message.toLowerCase();
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
      res.status(403).json({
        error: 'Gemini API key error. Please verify your API key in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({
        error: 'Rate limit reached for the Gemini API. Please wait a moment and try again.',
      });
      return;
    }
    res.status(500).json({ error: `Could not build simulation: ${message}` });
  }
});

const WORD_PROBLEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    problemSummaryEn: {
      type: Type.STRING,
      description: 'Short 1-sentence English restatement of what the mechanical engineering problem asks to find.',
    },
    problemSummaryHi: {
      type: Type.STRING,
      description: 'Short 1-sentence Hindi Devanagari restatement of what the problem asks to find.',
    },
    chapterEn: { type: Type.STRING, description: 'Mechanical Engineering subject name in English.' },
    chapterHi: { type: Type.STRING, description: 'Mechanical Engineering subject name in Hindi.' },
    relatedSimId: {
      type: Type.STRING,
      description:
        'Optional best-matching simulation ID from MechaniLive if applicable (belt-drive-friction, truss-equilibrium, flywheel-energy, beam-sfd-bmd, mohrs-circle, shaft-torsion, euler-buckling, polytropic-pv, carnot-cycle, rankine-cycle, venturi-bernoulli, pipe-darcy-friction, reynolds-boundary, pelton-turbine, centrifugal-pump, francis-reaction, composite-conduction, heat-exchanger-lmtd, radiation-stefan, otto-diesel-cycle, vcr-refrigeration, psychrometry-ac, four-bar-slider, spur-gear-train, damped-vibration, pressure-vessel, helical-spring, journal-bearing, merchant-cutting, rolling-sheetmetal, casting-welding). Leave empty string if none matches.',
    },
    givens: {
      type: Type.ARRAY,
      description: 'All given engineering quantities extracted from the question with explicit SI conversions.',
      items: {
        type: Type.OBJECT,
        properties: {
          symbol: { type: Type.STRING, description: 'Engineering symbol, e.g. P, T, r, σ, τ, D, N, Q, h.' },
          labelEn: { type: Type.STRING },
          labelHi: { type: Type.STRING },
          rawValue: { type: Type.STRING, description: 'Value as given in the problem, e.g. 5 bar or 1500 RPM.' },
          siValue: { type: Type.STRING, description: 'Converted SI value, e.g. 500 kPa or 157.08 rad/s.' },
          conversionNote: {
            type: Type.STRING,
            description: 'Short conversion rule if converted (e.g. 1 bar = 10⁵ Pa; ω = 2πN/60), or "Already in SI".',
          },
        },
        required: ['symbol', 'labelEn', 'labelHi', 'rawValue', 'siValue', 'conversionNote'],
      },
    },
    formulaUsed: { type: Type.STRING, description: 'Primary Mechanical Engineering formula used, e.g. η_Otto = 1 − 1/r^(γ−1).' },
    rearrangedFormula: {
      type: Type.STRING,
      description: 'Formula rearranged to isolate the unknown variable.',
    },
    steps: {
      type: Type.ARRAY,
      description: '3 to 6 crisp, numbered board calculation steps with full numeric substitution.',
      items: {
        type: Type.OBJECT,
        properties: {
          stepTitleEn: { type: Type.STRING },
          stepTitleHi: { type: Type.STRING },
          equation: { type: Type.STRING, description: 'Monospace equation / calculation line for the board.' },
          explanationEn: { type: Type.STRING },
          explanationHi: { type: Type.STRING },
        },
        required: ['stepTitleEn', 'stepTitleHi', 'equation', 'explanationEn', 'explanationHi'],
      },
    },
    dimensionalCheck: {
      type: Type.STRING,
      description: 'Explicit dimensional consistency check, e.g. LHS [M L⁻¹ T⁻²] = RHS [N/m²] = Pa (Verified).',
    },
    finalAnswer: { type: Type.STRING, description: 'Final numeric answer cleanly formatted, e.g. 56.47 or 128.5.' },
    finalUnit: { type: Type.STRING, description: 'SI or engineering unit of the final answer, e.g. MPa, kW, %, kJ/kg, m, TR.' },
    keyTakeawayEn: { type: Type.STRING, description: '1-sentence GATE / RVUNL JE / SSC JE exam tip in English.' },
    keyTakeawayHi: { type: Type.STRING, description: '1-sentence exam tip in Hindi.' },
  },
  required: [
    'problemSummaryEn',
    'problemSummaryHi',
    'chapterEn',
    'chapterHi',
    'relatedSimId',
    'givens',
    'formulaUsed',
    'rearrangedFormula',
    'steps',
    'dimensionalCheck',
    'finalAnswer',
    'finalUnit',
    'keyTakeawayEn',
    'keyTakeawayHi',
  ],
};

app.post('/api/solve-physics', async (req, res) => {
  const problem = typeof req.body?.problem === 'string' ? req.body.problem.trim() : '';
  if (!problem || problem.length < 5) {
    res.status(400).json({ error: 'Please enter a mechanical engineering numerical problem or equation to solve.' });
    return;
  }
  if (problem.length > 1200) {
    res.status(400).json({ error: 'Problem text is too long. Please keep it under 1200 characters.' });
    return;
  }

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Solve this Mechanical Engineering numerical problem (GATE ME / RVUNL JE / SSC JE / RRB JE level) step-by-step for an engineering chalkboard:\n\n${problem}`,
      config: {
        systemInstruction:
          'You are an expert Indian Mechanical Engineering professor solving GATE ME, RVUNL JE, SSC JE, and RRB JE numericals live on a classroom board. Follow strict rules: (1) Convert all non-SI givens (bar, °C, RPM, mm, kN, TR, HP) to consistent SI units transparently and show exact arithmetic; (2) Double-check every calculation carefully (use g = 9.81 m/s², R_air = 0.287 kJ/kg·K, γ_air = 1.4, ρ_water = 1000 kg/m³ unless stated otherwise); (3) Use clean Unicode math symbols (×, ÷, −, ², ³, √, π, θ, ω, Δ, σ, τ, η, ρ, μ, γ) instead of raw LaTeX backslashes; (4) Provide both clear English and natural Hindi Devanagari text; (5) Include a concise dimensional verification line.',
        responseMimeType: 'application/json',
        responseSchema: WORD_PROBLEM_SCHEMA,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response returned from Gemini model.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ solution: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to solve mechanical problem.';
    const lower = message.toLowerCase();
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
      res.status(403).json({
        error: 'Gemini API key error. Please verify your API key in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({
        error: 'Rate limit reached for the Gemini API. Please wait a moment and try again.',
      });
      return;
    }
    res.status(500).json({ error: `Could not solve problem: ${message}` });
  }
});

const NARRATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    explanationEn: {
      type: Type.STRING,
      description:
        'A warm, crystal-clear 2 to 3 sentence ultra-simple workshop/real-machine analogy explanation in English. Avoid jargon and refer directly to the live numbers.',
    },
    explanationHi: {
      type: Type.STRING,
      description:
        'A warm, natural, ultra-simple 2 to 3 sentence everyday machine analogy explanation in spoken Hindi (Devanagari) suitable for Text-to-Speech narration.',
    },
    analogyTag: {
      type: Type.STRING,
      description: 'Short 2-4 word practical analogy tag, e.g. "Bike Engine Stroke" or "Bridge Girder Sag".',
    },
  },
  required: ['explanationEn', 'explanationHi', 'analogyTag'],
};

app.post('/api/narrate-simpler', async (req, res) => {
  const simTitle = typeof req.body?.simTitle === 'string' ? req.body.simTitle.trim().slice(0, 120) : '';
  const formula = typeof req.body?.formula === 'string' ? req.body.formula.trim().slice(0, 120) : '';
  const telemetryFormula =
    typeof req.body?.telemetryFormula === 'string' ? req.body.telemetryFormula.trim().slice(0, 220) : '';
  const sceneMode = req.body?.sceneMode === 'reallife' ? 'reallife' : 'lab';
  const currentLevel = Number(req.body?.currentLevel) || 3;
  const previousText =
    typeof req.body?.previousText === 'string' ? req.body.previousText.trim().slice(0, 400) : '';
  const paramsSummary =
    typeof req.body?.paramsSummary === 'string' ? req.body.paramsSummary.trim().slice(0, 260) : '';

  if (!simTitle) {
    res.status(400).json({ error: 'Missing simulation title for narration.' });
    return;
  }

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server.',
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `A mechanical engineering student wants a Level ${currentLevel} ultra-simple explanation of "${simTitle}" (${formula}).
Current mode: ${sceneMode === 'reallife' ? 'Industrial Plant / Machine' : 'Lab Blueprint'}.
Live slider values: ${paramsSummary || 'default'}.
Live formula calculation: ${telemetryFormula || formula}.
Previous explanation: "${previousText || 'standard textbook version'}".
Explain what is happening right now using a vivid everyday workshop or vehicle analogy (like a bike piston, truck axle, water pump, pressure cooker, ceiling fan, or steel ruler). Keep it short (2-3 spoken sentences) so it sounds natural when read aloud.`,
      config: {
        systemInstruction:
          'You are a beloved Indian Mechanical Engineering teacher who makes GATE, RVUNL JE, SSC JE, and RRB JE concepts effortless using practical machine analogies. Produce BOTH natural spoken English and natural spoken Hindi (Devanagari, conversational classroom Hindi) optimized for Text-to-Speech. Never use LaTeX backslashes or markdown formatting.',
        responseMimeType: 'application/json',
        responseSchema: NARRATION_SCHEMA,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from Gemini narrator.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ narration: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to simplify narration.';
    res.status(500).json({ error: message });
  }
});

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);

app.post('/api/narrate-tts', async (req, res) => {
  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const lang = req.body?.lang === 'hi' ? 'hi' : 'en';
  const requestedVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';
  const voiceName = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

  if (!rawText || rawText.length < 2) {
    res.status(400).json({ error: 'Text is required for speech synthesis.' });
    return;
  }

  const text = rawText.slice(0, 600);
  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not set on the server. Please add or select your key in Settings > Secrets.',
    });
    return;
  }

  try {
    const style =
      lang === 'hi'
        ? 'Warm, articulate Indian Mechanical Engineering professor speaking clear conversational Hindi at a steady classroom pace'
        : 'Warm, articulate Indian Mechanical Engineering professor speaking clear English at a steady classroom pace';

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style,
              },
            } as unknown as { text: string },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((p) => Boolean(p.inlineData?.data));
    const base64Audio = audioPart?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'No audio returned from Gemini TTS.' });
      return;
    }

    const rawBytes = Buffer.from(base64Audio, 'base64');
    const wavBuffer = ensureWavBuffer(rawBytes, 24000, 1, 16);
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(wavBuffer.length));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(wavBuffer);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'TTS generation failed.';
    const lower = message.toLowerCase();
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
      res.status(403).json({
        error: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({
        error: 'Gemini TTS rate limit reached. Please wait a moment and try again.',
      });
      return;
    }
    res.status(500).json({ error: `TTS generation failed: ${message}` });
  }
});

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/x-m4a',
  'audio/aac',
]);

app.post('/api/transcribe-audio', express.json({ limit: '10mb' }), async (req, res) => {
  const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
  const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.split(';')[0].trim().toLowerCase() : 'audio/webm';
  const languageHint = typeof req.body?.language === 'string' ? req.body.language : 'dual';

  if (!audioBase64 || audioBase64.length < 32) {
    res.status(400).json({ error: 'Recorded audio is empty. Please speak clearly and try again.' });
    return;
  }
  if (audioBase64.length > 9_000_000) {
    res.status(413).json({ error: 'Audio recording is too long. Please keep recordings under 45 seconds.' });
    return;
  }

  const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';
  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not set on the server. Please add or select your key in Settings > Secrets.',
    });
    return;
  }

  try {
    const promptHint =
      languageHint === 'hi'
        ? 'Transcribe this spoken Mechanical Engineering question accurately. Write Hindi speech in natural Devanagari and preserve engineering terms, symbols, and units (MPa, kW, RPM, Otto, Rankine, Mohr, Pelton) cleanly. Output only the transcript text.'
        : 'Transcribe this spoken Mechanical Engineering question accurately in English or Hindi (Devanagari) exactly as spoken. Preserve engineering terms, formulas, and units cleanly. Output only the transcript text.';

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          { text: promptHint },
        ],
      },
    });

    const transcript = (response.text ?? '').trim();
    if (!transcript) {
      res.status(422).json({ error: 'Could not detect clear speech in the recording. Please try again.' });
      return;
    }

    res.json({ transcript });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Audio transcription failed.';
    const lower = message.toLowerCase();
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
      res.status(403).json({
        error: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({ error: 'Transcription rate limit reached. Please wait a moment and try again.' });
      return;
    }
    res.status(500).json({ error: `Transcription failed: ${message}` });
  }
});

const DOUBT_ANSWER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answerEn: {
      type: Type.STRING,
      description: 'Clear, concise 2 to 4 sentence engineering classroom explanation in natural spoken English.',
    },
    answerHi: {
      type: Type.STRING,
      description: 'Clear, concise 2 to 4 sentence engineering classroom explanation in natural spoken Hindi (Devanagari).',
    },
  },
  required: ['answerEn', 'answerHi'],
};

app.post('/api/ask-doubt', async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  const simTitle = typeof req.body?.simTitle === 'string' ? req.body.simTitle.trim().slice(0, 140) : 'Mechanical Simulation';
  const formula = typeof req.body?.formula === 'string' ? req.body.formula.trim().slice(0, 160) : '';
  const paramsSummary = typeof req.body?.paramsSummary === 'string' ? req.body.paramsSummary.trim().slice(0, 320) : '';
  const telemetryFormula = typeof req.body?.telemetryFormula === 'string' ? req.body.telemetryFormula.trim().slice(0, 220) : '';

  if (!question || question.length < 2) {
    res.status(400).json({ error: 'Please record or type a mechanical engineering doubt first.' });
    return;
  }

  const ai = createGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not set on the server. Please add or select your key in Settings > Secrets.',
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Student's mechanical engineering doubt: "${question.slice(0, 500)}"
Active simulation: ${simTitle}
Formula: ${formula}
Live parameters: ${paramsSummary || 'default'}
Live calculation: ${telemetryFormula || formula}
Answer the student's doubt directly using the active mechanical simulation and live numbers in 2 to 4 clear spoken sentences.`,
      config: {
        systemInstruction:
          'You are a patient, crystal-clear Indian Mechanical Engineering professor mentoring GATE ME, RVUNL JE, SSC JE, and RRB JE students. Answer the doubt directly in BOTH natural spoken English and conversational Hindi (Devanagari) suitable for listening aloud. Avoid raw LaTeX backslashes or markdown formatting.',
        responseMimeType: 'application/json',
        responseSchema: DOUBT_ANSWER_SCHEMA,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Empty answer returned from Gemini.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ answer: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to answer engineering doubt.';
    const lower = message.toLowerCase();
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
      res.status(403).json({
        error: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({ error: 'Gemini rate limit reached. Please wait a moment and try again.' });
      return;
    }
    res.status(500).json({ error: `Could not answer doubt: ${message}` });
  }
});

function attachLiveTutorWebSocket(server: http.Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    try {
      const pathname = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`).pathname;
      if (pathname === '/ws/live-tutor') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      // Ignore malformed upgrade URLs
    }
  });

  wss.on('connection', (clientWs: WebSocket) => {
    const ai = createGeminiClient();
    if (!ai) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: 'GEMINI_API_KEY is not set on the server. Please add or select your key in Settings > Secrets.',
        })
      );
      clientWs.close();
      return;
    }

    let liveSession: Awaited<ReturnType<typeof ai.live.connect>> | null = null;
    let closed = false;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore close errors
      }
      liveSession = null;
    };

    const connectGeminiLive = async (contextPrompt: string, voiceName: string) => {
      try {
        const safeVoice = ALLOWED_TTS_VOICES.has(voiceName) ? voiceName : 'Zephyr';
        liveSession = await ai.live.connect({
          model: 'gemini-3.8-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: safeVoice },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: `You are MechaniLive's patient, crystal-clear Indian Mechanical Engineering Tutor (GATE ME, RVUNL JE, SSC JE & RRB JE coach) in a live two-way voice conversation.
${contextPrompt}
Rules:
1. Keep spoken answers crisp, warm, and focused (2 to 4 sentences per turn unless asked for a deeper derivation).
2. Seamlessly match the student's language — respond in clear spoken English, conversational Hindi, or Hinglish depending on how they speak.
3. Refer directly to the active mechanical simulation, formula, and live slider values when explaining why machines or cycles behave as they do.
4. Never read raw LaTeX symbols or markdown formatting aloud.`,
          },
          callbacks: {
            onopen: () => {
              if (!closed && clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: 'ready' }));
              }
            },
            onmessage: (message) => {
              if (closed || clientWs.readyState !== WebSocket.OPEN) return;
              const serverContent = message.serverContent;
              if (!serverContent) return;

              if (serverContent.interrupted) {
                clientWs.send(JSON.stringify({ type: 'interrupted' }));
                return;
              }

              const parts = serverContent.modelTurn?.parts ?? [];
              for (const part of parts) {
                if (part.inlineData?.data) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'audio',
                      data: part.inlineData.data,
                      mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                    })
                  );
                }
              }

              if (serverContent.inputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({
                    type: 'inputTranscript',
                    text: serverContent.inputTranscription.text,
                  })
                );
              }
              if (serverContent.outputTranscription?.text) {
                clientWs.send(
                  JSON.stringify({
                    type: 'outputTranscript',
                    text: serverContent.outputTranscription.text,
                  })
                );
              }
              if (serverContent.turnComplete) {
                clientWs.send(JSON.stringify({ type: 'turnComplete' }));
              }
            },
            onerror: (err: unknown) => {
              if (!closed && clientWs.readyState === WebSocket.OPEN) {
                const msg = err instanceof Error ? err.message : 'Live voice tutor connection error.';
                clientWs.send(JSON.stringify({ type: 'error', message: msg }));
              }
              cleanup();
            },
            onclose: () => {
              if (!closed && clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: 'closed' }));
                clientWs.close();
              }
              cleanup();
            },
          },
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Could not start Live AI Mechanical Tutor.';
        if (!closed && clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ type: 'error', message: msg }));
          clientWs.close();
        }
        cleanup();
      }
    };

    clientWs.on('message', (raw) => {
      if (closed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          simTitle?: string;
          formula?: string;
          paramsSummary?: string;
          language?: string;
          voiceName?: string;
          audio?: string;
          text?: string;
        };

        if (msg.type === 'init' && !liveSession) {
          const contextLines = [
            msg.simTitle ? `Active Simulation: ${String(msg.simTitle).slice(0, 140)}` : '',
            msg.formula ? `Formula: ${String(msg.formula).slice(0, 160)}` : '',
            msg.paramsSummary ? `Current Live Parameters: ${String(msg.paramsSummary).slice(0, 320)}` : '',
            msg.language ? `Preferred Display Mode: ${String(msg.language).slice(0, 20)}` : '',
          ]
            .filter(Boolean)
            .join('\n');
          void connectGeminiLive(contextLines, msg.voiceName || 'Zephyr');
          return;
        }

        if (msg.type === 'audio' && typeof msg.audio === 'string' && liveSession) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
          return;
        }

        if (msg.type === 'text' && typeof msg.text === 'string' && liveSession) {
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text.slice(0, 500) }] }],
            turnComplete: true,
          });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);
  });
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const server = http.createServer(app);
  attachLiveTutorWebSocket(server);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Service-Worker-Allowed', '/');
          } else if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`MechaniLive server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
