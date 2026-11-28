import {
  AirforceChapterWeightage,
  AirforceFlashcard,
  AirforceMockRecord,
  AirforcePYQ,
  AirforceShortcut,
  MechExamId,
  MechExamProfile,
} from '../types/physics';
import { AIRFORCE_PYQS_CLASS11 } from './airforceXPyqsPart1';
import { AIRFORCE_PYQS_CLASS12 } from './airforceXPyqsPart2';

// ============================================================================
// 4-EXAM PROFILES: RVUNL JE · GATE ME · SSC JE · RRB JE
// ============================================================================
export const MECH_EXAM_PROFILES: Record<MechExamId, MechExamProfile> = {
  'rvunl-je': {
    id: 'rvunl-je',
    shortName: 'RVUNL JE',
    fullName: {
      en: 'RVUNL JE (Mechanical — Rajasthan Power Utilities)',
      hi: 'RVUNL JE (मैकेनिकल — राजस्थान विद्युत उत्पादन निगम)',
    },
    patternBadge: '25 Q · 25 Min · +2 / −0.5',
    questionsPerMock: 25,
    durationMinutes: 25,
    marksCorrect: 2,
    marksWrong: 0.5,
    cutoffScore: 30,
    maxScore: 50,
    description: {
      en: 'Power-plant & core ME technical mock: heavy weightage on Rankine/Thermodynamics, Fluid Machinery, Heat Transfer, SOM & IC Engines (+2 / −0.5).',
      hi: 'पावर-प्लांट व कोर मैकेनिकल मॉक: थर्मोडायनामिक्स, रैंकिन, फ्लुइड मशीनरी, हीट ट्रांसफर और SOM पर विशेष भार (+2 / −0.5)।',
    },
    examBody: 'RVUNL / RRVPNL',
  },
  'gate-me': {
    id: 'gate-me',
    shortName: 'GATE ME',
    fullName: {
      en: 'GATE Mechanical Engineering (ME Technical)',
      hi: 'GATE मैकेनिकल इंजीनियरिंग (ME तकनीकी)',
    },
    patternBadge: '25 Q · 45 Min · +2 / −0.66',
    questionsPerMock: 25,
    durationMinutes: 45,
    marksCorrect: 2,
    marksWrong: 0.66,
    cutoffScore: 18,
    maxScore: 50,
    description: {
      en: 'High-depth analytical GATE ME technical mock: numericals & concept traps across SOM, Fluid Mechanics, Heat Transfer, TOM & Manufacturing (+2 / −0.66).',
      hi: 'उच्च-स्तरीय विश्लेषणात्मक GATE ME तकनीकी मॉक: SOM, फ्लुइड, हीट ट्रांसफर, TOM व मैन्युफैक्चरिंग (+2 / −0.66)।',
    },
    examBody: 'IIT / IISc GATE',
  },
  'ssc-je': {
    id: 'ssc-je',
    shortName: 'SSC JE',
    fullName: {
      en: 'SSC JE Paper-1 (Mechanical Engineering)',
      hi: 'SSC JE पेपर-1 (मैकेनिकल इंजीनियरिंग)',
    },
    patternBadge: '25 Q · 20 Min · +1 / −0.25',
    questionsPerMock: 25,
    durationMinutes: 20,
    marksCorrect: 1,
    marksWrong: 0.25,
    cutoffScore: 17.5,
    maxScore: 25,
    description: {
      en: 'High-speed SSC JE Paper-1 technical sprint (48 sec/Q): Thermodynamics, Fluid Mechanics, IC Engines, SOM & Production direct formulas (+1 / −0.25).',
      hi: 'उच्च-गति SSC JE पेपर-1 तकनीकी स्प्रिंट (48 सेकंड/प्रश्न): थर्मो, फ्लुइड, IC इंजन, SOM व उत्पादन (+1 / −0.25)।',
    },
    examBody: 'Staff Selection Commission',
  },
  'rrb-je': {
    id: 'rrb-je',
    shortName: 'RRB JE',
    fullName: {
      en: 'RRB JE CBT-2 (Mechanical & Allied)',
      hi: 'RRB JE CBT-2 (मैकेनिकल एवं संबद्ध)',
    },
    patternBadge: '25 Q · 25 Min · +1 / −0.33',
    questionsPerMock: 25,
    durationMinutes: 25,
    marksCorrect: 1,
    marksWrong: 0.33,
    cutoffScore: 16,
    maxScore: 25,
    description: {
      en: 'Railway Recruitment Board CBT-2 technical drill with strict 1/3rd negative marking (+1 / −0.33) covering Mechanics, SOM, Thermal & Workshop.',
      hi: 'रेलवे भर्ती बोर्ड CBT-2 तकनीकी अभ्यास: सख्त 1/3 ऋणात्मक अंकन (+1 / −0.33) के साथ मैकेनिक्स, SOM, थर्मल व वर्कशॉप।',
    },
    examBody: 'Railway Recruitment Board',
  },
};

export const MECH_EXAM_LIST: MechExamProfile[] = [
  MECH_EXAM_PROFILES['rvunl-je'],
  MECH_EXAM_PROFILES['gate-me'],
  MECH_EXAM_PROFILES['ssc-je'],
  MECH_EXAM_PROFILES['rrb-je'],
];

// ============================================================================
// COMBINED 80 YEAR-TAGGED ME PYQs
// ============================================================================
export const AIRFORCE_X_PYQS: AirforcePYQ[] = [
  ...AIRFORCE_PYQS_CLASS11,
  ...AIRFORCE_PYQS_CLASS12,
];

const pyqsByChapterMap = new Map<string, AirforcePYQ[]>();
const pyqsByIdMap = new Map<string, AirforcePYQ>();

for (const pyq of AIRFORCE_X_PYQS) {
  pyqsByIdMap.set(pyq.id, pyq);
  const list = pyqsByChapterMap.get(pyq.chapterId);
  if (list) list.push(pyq);
  else pyqsByChapterMap.set(pyq.chapterId, [pyq]);
}

export function getAirforcePyqsByChapter(chapterId: string): AirforcePYQ[] {
  return pyqsByChapterMap.get(chapterId) ?? [];
}

export function getAirforcePyqById(id: string): AirforcePYQ | undefined {
  return pyqsByIdMap.get(id);
}

export function getPyqsByExam(examId: 'all' | MechExamId): AirforcePYQ[] {
  if (examId === 'all') return AIRFORCE_X_PYQS;
  return AIRFORCE_X_PYQS.filter((q) => q.examTags.includes(examId));
}

// ============================================================================
// 10-SUBJECT MECHANICAL ENGINEERING WEIGHTAGE MATRIX (RVUNL JE · GATE · SSC · RRB)
// ============================================================================
export const AIRFORCE_X_WEIGHTAGE: AirforceChapterWeightage[] = [
  {
    chapterId: 'thermodynamics',
    expectedQuestions: '14–18%',
    priority: 'High',
    keyExamFocus: {
      en: 'Carnot η & COP, Clausius inequality, Polytropic index n, Rankine cycle reheat/condenser pressure, Throttling h₁=h₂.',
      hi: 'कार्नोट η व COP, क्लॉसियस असमानता, पॉलीट्रॉपिक n, रैंकिन चक्र, थ्रॉटलिंग h₁=h₂।',
    },
    perExam: {
      'rvunl-je': { expected: '10–12 Q', priority: 'High' },
      'gate-me': { expected: '8–10 M', priority: 'High' },
      'ssc-je': { expected: '16–20 Q', priority: 'High' },
      'rrb-je': { expected: '12–14 Q', priority: 'High' },
    },
  },
  {
    chapterId: 'fluid-mechanics',
    expectedQuestions: '12–16%',
    priority: 'High',
    keyExamFocus: {
      en: 'Bernoulli & Venturi, Darcy h_f ∝ 1/D⁵, Laminar f = 64/Re, Blasius δ ∝ √x, Max power transmission h_f = H/3.',
      hi: 'बर्नौली व वेंचुरी, डार्सी h_f ∝ 1/D⁵, लैमिनार f = 64/Re, ब्लैसियस δ ∝ √x, अधिकतम शक्ति संचरण।',
    },
    perExam: {
      'rvunl-je': { expected: '8–10 Q', priority: 'High' },
      'gate-me': { expected: '8–10 M', priority: 'High' },
      'ssc-je': { expected: '16–18 Q', priority: 'High' },
      'rrb-je': { expected: '10–12 Q', priority: 'High' },
    },
  },
  {
    chapterId: 'fluid-machinery',
    expectedQuestions: '8–12%',
    priority: 'High',
    keyExamFocus: {
      en: 'Pelton u = V₁/2, Specific speed Pelton < Francis < Kaplan, Draft tube, Pump Affinity Laws (N, N², N³), NPSH cavitation.',
      hi: 'पेल्टन u = V₁/2, विशिष्ट गति क्रम, ड्राफ्ट ट्यूब, पंप समानता नियम (N, N², N³), कैविटेशन।',
    },
    perExam: {
      'rvunl-je': { expected: '7–9 Q', priority: 'High' },
      'gate-me': { expected: '2–4 M', priority: 'Medium' },
      'ssc-je': { expected: '10–12 Q', priority: 'High' },
      'rrb-je': { expected: '6–8 Q', priority: 'Medium' },
    },
  },
  {
    chapterId: 'heat-transfer',
    expectedQuestions: '8–12%',
    priority: 'High',
    keyExamFocus: {
      en: 'Critical radius k/h & 2k/h, LMTD & ε-NTU, Biot < 0.1, Radiation shields 1/(n+1), Stefan-Boltzmann T⁴, Wien law.',
      hi: 'क्रांतिक त्रिज्या k/h व 2k/h, LMTD व ε-NTU, बायोट < 0.1, विकिरण ढाल 1/(n+1), स्टीफन T⁴।',
    },
    perExam: {
      'rvunl-je': { expected: '6–8 Q', priority: 'High' },
      'gate-me': { expected: '6–8 M', priority: 'High' },
      'ssc-je': { expected: '5–7 Q', priority: 'Medium' },
      'rrb-je': { expected: '5–7 Q', priority: 'Medium' },
    },
  },
  {
    chapterId: 'ic-engines-rac',
    expectedQuestions: '10–14%',
    priority: 'High',
    keyExamFocus: {
      en: 'Otto vs Dual vs Diesel comparison, 1 TR = 3.517 kW, VCR subcooling, SI Octane vs CI Cetane, Psychrometry RH & WBT.',
      hi: 'ऑटो बनाम ड्यूल बनाम डीज़ल, 1 TR = 3.517 kW, VCR उपशीतलन, ऑक्टेन/सीटेन, साइक्रोमेट्री।',
    },
    perExam: {
      'rvunl-je': { expected: '8–10 Q', priority: 'High' },
      'gate-me': { expected: '4–6 M', priority: 'Medium' },
      'ssc-je': { expected: '14–16 Q', priority: 'High' },
      'rrb-je': { expected: '10–12 Q', priority: 'High' },
    },
  },
  {
    chapterId: 'engg-mechanics',
    expectedQuestions: '6–9%',
    priority: 'Medium',
    keyExamFocus: {
      en: 'Belt max power T_c = T_max/3, Capstan e^(μθ), Truss m = 2j−3, Zero-force members, Lami theorem, Flywheel ΔE = Iω²C_s.',
      hi: 'बेल्ट T_c = T_max/3, ट्रस m = 2j−3, जीरो-फोर्स मेंबर, लामी प्रमेय, फ्लाईव्हील ΔE = Iω²C_s।',
    },
    perExam: {
      'rvunl-je': { expected: '4–6 Q', priority: 'Medium' },
      'gate-me': { expected: '5–7 M', priority: 'Medium' },
      'ssc-je': { expected: '6–8 Q', priority: 'Medium' },
      'rrb-je': { expected: '8–10 Q', priority: 'High' },
    },
  },
  {
    chapterId: 'som',
    expectedQuestions: '12–16%',
    priority: 'High',
    keyExamFocus: {
      en: "Mohr's circle τ_max & σ₁,σ₂, SFD/BMD contraflexure, Torsion T ∝ d³, Euler buckling 4× fixed-fixed, Elastic constants E,G,K,μ.",
      hi: 'मोहर वृत्त, SFD/BMD, मरोड़ T ∝ d³, यूलर बकलिंग, प्रत्यास्थ नियतांक E, G, K, μ।',
    },
    perExam: {
      'rvunl-je': { expected: '9–11 Q', priority: 'High' },
      'gate-me': { expected: '10–12 M', priority: 'High' },
      'ssc-je': { expected: '12–15 Q', priority: 'High' },
      'rrb-je': { expected: '12–14 Q', priority: 'High' },
    },
  },
  {
    chapterId: 'machine-design',
    expectedQuestions: '6–10%',
    priority: 'Medium',
    keyExamFocus: {
      en: 'Thin cylinder σ_h = 2σ_l, Failure theories (von Mises/Tresca/Rankine), Helical spring k ∝ 1/n, Ball bearing L₁₀ ∝ 1/P³, Sommerfeld S.',
      hi: 'पतला बेलन σ_h = 2σ_l, विफलता सिद्धांत, स्प्रिंग k ∝ 1/n, बॉल बेयरिंग L₁₀ ∝ 1/P³, सोमरफेल्ड।',
    },
    perExam: {
      'rvunl-je': { expected: '5–7 Q', priority: 'Medium' },
      'gate-me': { expected: '6–8 M', priority: 'High' },
      'ssc-je': { expected: '5–7 Q', priority: 'Medium' },
      'rrb-je': { expected: '6–8 Q', priority: 'Medium' },
    },
  },
  {
    chapterId: 'tom-vibrations',
    expectedQuestions: '8–12%',
    priority: 'High',
    keyExamFocus: {
      en: 'Grashof s+l ≤ p+q, Kutzbach DOF, Spur gear T_min = 18 (20°), Critical damping 2√(km), Vibration isolation r > √2, Whirling.',
      hi: 'ग्राशॉफ नियम, कुट्ज़बैक DOF, गियर T_min = 18, क्रांतिक अवमंदन 2√(km), कंपन पृथक्करण r > √2।',
    },
    perExam: {
      'rvunl-je': { expected: '6–8 Q', priority: 'Medium' },
      'gate-me': { expected: '8–10 M', priority: 'High' },
      'ssc-je': { expected: '8–10 Q', priority: 'High' },
      'rrb-je': { expected: '8–10 Q', priority: 'High' },
    },
  },
  {
    chapterId: 'manufacturing',
    expectedQuestions: '12–16%',
    priority: 'High',
    keyExamFocus: {
      en: 'Taylor VT^n = C, Merchant 2φ+β−α = 90°, Rolling Δh_max = μ²R, Chvorinov (V/A)², Spot welding I²Rt, Piercing vs Blanking.',
      hi: 'टेलर VT^n = C, मर्चेंट 2φ+β−α = 90°, रोलिंग Δh_max = μ²R, श्वोरिनोव, स्पॉट वेल्डिंग I²Rt।',
    },
    perExam: {
      'rvunl-je': { expected: '8–10 Q', priority: 'High' },
      'gate-me': { expected: '14–16 M', priority: 'High' },
      'ssc-je': { expected: '10–12 Q', priority: 'High' },
      'rrb-je': { expected: '14–16 Q', priority: 'High' },
    },
  },
];

// ============================================================================
// 24 MECHANICAL 20-SECOND SHORTCUT TRICKS & RATIO CHEAT DECK
// ============================================================================
export const AIRFORCE_X_SHORTCUTS: AirforceShortcut[] = [
  // Thermal & Fluid (8)
  {
    id: 'sc-me-01',
    chapterId: 'thermodynamics',
    category: 'Thermal & Fluid',
    title: { en: 'Carnot Efficiency & COP Trio', hi: 'कार्नोट दक्षता और COP त्रयी' },
    formulaTrick: 'η = 1 − T_L/T_H  |  COP_HP = COP_R + 1 = 1/η_Carnot',
    whenToUse: { en: 'Always convert °C → K (+273) before dividing; instantly switch between Engine, Refrigerator & Heat Pump.', hi: 'भाग देने से पहले °C को केल्विन (+273) में बदलें।' },
    workedExample: { en: 'Engine η = 25% between same limits ⇒ COP_HP = 1/0.25 = 4, COP_R = 3.', hi: 'η = 25% ⇒ COP_HP = 4, COP_R = 3।' },
    simId: 'carnot-cycle',
  },
  {
    id: 'sc-me-02',
    chapterId: 'thermodynamics',
    category: 'Thermal & Fluid',
    title: { en: 'Polytropic Heat & P-V Slope Shortcut', hi: 'पॉलीट्रॉपिक ऊष्मा व P-V ढाल ट्रिक' },
    formulaTrick: 'Q = [(γ − n)/(γ − 1)]·W  |  dP/dV = −n(P/V)',
    whenToUse: { en: 'Check n = 0 (Isobaric), 1 (Isothermal), γ (Adiabatic Q=0), ∞ (Isochoric W=0).', hi: 'n के मान से तुरंत प्रक्रम व ढाल पहचानें।' },
    workedExample: { en: 'For air γ=1.4 and n=1.2: Q = (0.2/0.4)W = 0.5W.', hi: 'γ=1.4, n=1.2 पर Q = 0.5W।' },
    simId: 'polytropic-pv',
  },
  {
    id: 'sc-me-03',
    chapterId: 'fluid-mechanics',
    category: 'Thermal & Fluid',
    title: { en: 'Darcy Pipe Head-Loss 5th Power Law', hi: 'डार्सी शीर्ष हानि पंचम घात नियम' },
    formulaTrick: 'h_f ∝ Q² / D⁵  |  Max Power Transmission: h_f = H/3, η_max = 66.7%',
    whenToUse: { en: 'Whenever diameter changes at fixed discharge Q — do not use 1/D, use 1/D⁵!', hi: 'नियत Q पर व्यास बदलने पर 1/D⁵ लगाएँ!' },
    workedExample: { en: 'D halved ⇒ h_f becomes 2⁵ = 32 times.', hi: 'D आधा ⇒ h_f 32 गुना।' },
    simId: 'pipe-darcy-friction',
  },
  {
    id: 'sc-me-04',
    chapterId: 'fluid-mechanics',
    category: 'Thermal & Fluid',
    title: { en: 'Laminar Pipe Flow Fast Numbers', hi: 'लैमिनार पाइप प्रवाह त्वरित संख्याएँ' },
    formulaTrick: 'f_Darcy = 64/Re = 4·c_f  |  u_max/u_avg = 2 (pipe), 1.5 (plates)',
    whenToUse: { en: 'Direct 5-second questions in SSC JE, RRB JE & RVUNL JE.', hi: 'SSC JE व RRB JE के सीधे प्रश्नों हेतु।' },
    workedExample: { en: 'Re = 1600 ⇒ f = 64/1600 = 0.04; Fanning c_f = 0.01.', hi: 'Re = 1600 ⇒ f = 0.04।' },
    simId: 'reynolds-boundary',
  },
  {
    id: 'sc-me-05',
    chapterId: 'fluid-machinery',
    category: 'Thermal & Fluid',
    title: { en: 'Centrifugal Pump Affinity Cube Law', hi: 'अपकेंद्री पंप समानता नियम (1-2-3)' },
    formulaTrick: 'Q ∝ N¹  |  H ∝ N²  |  P ∝ N³',
    whenToUse: { en: 'Any pump speed change question at fixed impeller diameter.', hi: 'पंप की RPM बदलने वाले किसी भी प्रश्न में।' },
    workedExample: { en: 'Speed +10% (1.1×) ⇒ P rises by 1.1³ = 1.331 (+33.1%).', hi: 'गति +10% ⇒ शक्ति +33.1% बढ़ती है।' },
    simId: 'centrifugal-pump',
  },
  {
    id: 'sc-me-06',
    chapterId: 'heat-transfer',
    category: 'Thermal & Fluid',
    title: { en: 'Critical Insulation & Radiation Shields', hi: 'क्रांतिक त्रिज्या व विकिरण ढाल' },
    formulaTrick: 'r_c(cyl) = k/h  |  r_c(sph) = 2k/h  |  Q_n = Q₀/(n + 1)',
    whenToUse: { en: 'Compare pipe outer radius r_o vs k/h; count identical shields n.', hi: 'बेलन/गोले की क्रांतिक त्रिज्या व ढाल गणना।' },
    workedExample: { en: '3 identical shields ⇒ heat transfer drops to 1/(3+1) = 25%.', hi: '3 ढालें ⇒ ऊष्मा प्रवाह 25% रह जाता है।' },
    simId: 'composite-conduction',
  },
  {
    id: 'sc-me-07',
    chapterId: 'heat-transfer',
    category: 'Thermal & Fluid',
    title: { en: 'Balanced Heat Exchanger ε-NTU Shortcut', hi: 'संतुलित ऊष्मा विनिमायक ε-NTU ट्रिक' },
    formulaTrick: 'Counter (C_r=1): ε = NTU/(1+NTU)  |  Phase change (C_r=0): ε = 1 − e^(−NTU)',
    whenToUse: { en: 'GATE 2-mark heat exchanger effectiveness problems solved in 15 seconds.', hi: 'GATE के ऊष्मा विनिमायक प्रश्नों में तुरंत उपयोग करें।' },
    workedExample: { en: 'Balanced counter-flow NTU = 4 ⇒ ε = 4/5 = 80%.', hi: 'NTU = 4 ⇒ ε = 4/5 = 80%।' },
    simId: 'heat-exchanger-lmtd',
  },
  {
    id: 'sc-me-08',
    chapterId: 'ic-engines-rac',
    category: 'Thermal & Fluid',
    title: { en: 'Otto / Dual / Diesel Comparison Rule', hi: 'ऑटो / ड्यूल / डीज़ल तुलना नियम' },
    formulaTrick: 'Same r & Q_in: η_O > η_Du > η_Di  |  Same P_max & T_max: η_Di > η_Du > η_O',
    whenToUse: { en: 'Most repeated IC Engine conceptual trap in RVUNL JE & SSC JE.', hi: 'RVUNL JE व SSC JE का सर्वाधिक दोहराया गया प्रश्न।' },
    workedExample: { en: 'At r = 8 (γ=1.4), Otto η = 56.5%; Diesel at r = 8 is always lower.', hi: 'समान r = 8 पर ऑटो की दक्षता डीज़ल से अधिक होती है।' },
    simId: 'otto-diesel-cycle',
  },

  // SOM & Design (6)
  {
    id: 'sc-me-09',
    chapterId: 'som',
    category: 'SOM & Design',
    title: { en: "Mohr's Circle Instant Radius & Center", hi: 'मोहर वृत्त केंद्र व त्रिज्या ट्रिक' },
    formulaTrick: 'C = (σ_x + σ_y)/2  |  R = τ_max = √[((σ_x − σ_y)/2)² + τ_xy²]  |  σ₁,₂ = C ± R',
    whenToUse: { en: 'Any 2D plane stress problem; look for 3-4-5 or 5-12-13 triples.', hi: '2D प्रतिबल प्रश्नों में तुरंत C और R निकालें।' },
    workedExample: { en: 'σ_x=100, σ_y=20, τ=30 ⇒ C=60, R=50 ⇒ σ₁=110, σ₂=10 MPa.', hi: 'C=60, R=50 ⇒ σ₁=110, σ₂=10 MPa।' },
    simId: 'mohrs-circle',
  },
  {
    id: 'sc-me-10',
    chapterId: 'som',
    category: 'SOM & Design',
    title: { en: 'Euler Column End-Condition Multipliers', hi: 'यूलर स्तंभ सिरों के गुणक' },
    formulaTrick: 'Fixed-Free: 0.25×  |  Hinged-Hinged: 1×  |  Fixed-Hinged: 2×  |  Fixed-Fixed: 4×',
    whenToUse: { en: 'Instant ratio of Euler buckling loads without rewriting π²EI.', hi: 'बिना सूत्र लिखे सीधे बकलिंग भार अनुपात निकालें।' },
    workedExample: { en: 'Fixed-Fixed / Fixed-Free = 4 / 0.25 = 16!', hi: 'दोनों आबद्ध / एक मुक्त = 16 गुना!' },
    simId: 'euler-buckling',
  },
  {
    id: 'sc-me-11',
    chapterId: 'som',
    category: 'SOM & Design',
    title: { en: 'Shaft Torsion Strength vs Stiffness Scaling', hi: 'शाफ्ट सामर्थ्य बनाम कठोरता स्केलिंग' },
    formulaTrick: 'Strength T ∝ d³  |  Stiffness (T/θ) ∝ d⁴  |  Hollow/Solid same weight: Hollow stronger!',
    whenToUse: { en: 'Diameter scaling and solid vs hollow shaft comparisons.', hi: 'व्यास परिवर्तन व खोखले शाफ्ट तुलना में।' },
    workedExample: { en: 'Diameter doubled ⇒ Torque 8×, Stiffness 16×.', hi: 'व्यास दोगुना ⇒ टॉर्क 8×, कठोरता 16×।' },
    simId: 'shaft-torsion',
  },
  {
    id: 'sc-me-12',
    chapterId: 'som',
    category: 'SOM & Design',
    title: { en: 'Standard Beam Max Bending Moments', hi: 'मानक बीम अधिकतम बंकन आघूर्ण' },
    formulaTrick: 'SSB Mid Pt: WL/4 | SSB UDL: wL²/8 | Cant. Tip: PL | Cant. UDL: wL²/2',
    whenToUse: { en: 'Fast BMD peak & bending stress σ = M/Z checks.', hi: 'त्वरित BMD व बंकन प्रतिबल गणना हेतु।' },
    workedExample: { en: 'SSB L=4 m, UDL 10 kN/m ⇒ M_max = 10×16/8 = 20 kN·m.', hi: 'M_max = 10×16/8 = 20 kN·m।' },
    simId: 'beam-sfd-bmd',
  },
  {
    id: 'sc-me-13',
    chapterId: 'machine-design',
    category: 'SOM & Design',
    title: { en: 'Thin Cylinder & Helical Spring Scaling', hi: 'पतला बेलन व हेलिकल स्प्रिंग ट्रिक' },
    formulaTrick: 'σ_h = pd/(2t) = 2·σ_l  |  Spring k = Gd⁴/(8D³n) ⇒ cut into N parts ⇒ k_part = N·k',
    whenToUse: { en: 'Pressure vessel stress ratios and spring cutting/series-parallel combos.', hi: 'दाब पात्र व स्प्रिंग काटने वाले प्रश्नों में।' },
    workedExample: { en: 'Spring cut in 3 equal parts & put in parallel ⇒ k_eq = 3(3k) = 9k!', hi: '3 बराबर भाग समांतर में ⇒ k_eq = 9k!' },
    simId: 'helical-spring',
  },
  {
    id: 'sc-me-14',
    chapterId: 'machine-design',
    category: 'SOM & Design',
    title: { en: 'Rolling Bearing Life Load-Cube Rule', hi: 'रोलिंग बेयरिंग जीवन घन नियम' },
    formulaTrick: 'L₁₀ = (C/P)^k  (Ball: k = 3, Roller: k = 10/3)',
    whenToUse: { en: 'Bearing life change when radial load changes.', hi: 'भार बदलने पर बेयरिंग जीवन निकालने हेतु।' },
    workedExample: { en: 'Halving load on ball bearing increases life by 2³ = 8 times!', hi: 'भार आधा करने पर जीवन 8 गुना बढ़ता है!' },
    simId: 'journal-bearing',
  },

  // TOM & Mechanics (5)
  {
    id: 'sc-me-15',
    chapterId: 'engg-mechanics',
    category: 'TOM & Mechanics',
    title: { en: 'Flat Belt Max Power & Friction Ratio', hi: 'फ्लैट बेल्ट अधिकतम शक्ति ट्रिक' },
    formulaTrick: 'T₁/T₂ = e^(μθ)  |  Max Power: T_c = T_max/3, v_opt = √(T_max/3m)',
    whenToUse: { en: 'Belt drive tension & optimal velocity numericals.', hi: 'बेल्ट ड्राइव तनाव व इष्टतम वेग प्रश्नों में।' },
    workedExample: { en: 'T_max = 1500 N ⇒ optimal T_c = 500 N and tight tension T₁ = 1000 N.', hi: 'T_max = 1500 N ⇒ T_c = 500 N।' },
    simId: 'belt-drive-friction',
  },
  {
    id: 'sc-me-16',
    chapterId: 'engg-mechanics',
    category: 'TOM & Mechanics',
    title: { en: 'Flywheel Energy Fluctuation Formula', hi: 'फ्लाईव्हील ऊर्जा उतार-चढ़ाव सूत्र' },
    formulaTrick: 'ΔE = I·ω²·C_s = 2·E_mean·C_s  |  C_s = (N_max − N_min)/N_mean',
    whenToUse: { en: 'Directly link flywheel inertia I to allowed % speed fluctuation.', hi: 'जड़त्व आघूर्ण I व गति प्रतिशत परिवर्तन के प्रश्नों में।' },
    workedExample: { en: '±2% speed fluctuation means total C_s = 0.04 (not 0.02!).', hi: '±2% उतार-चढ़ाव का अर्थ कुल C_s = 0.04 है!' },
    simId: 'flywheel-energy',
  },
  {
    id: 'sc-me-17',
    chapterId: 'tom-vibrations',
    category: 'TOM & Mechanics',
    title: { en: 'Grashof 4-Bar & Kutzbach DOF', hi: 'ग्राशॉफ 4-बार व कुट्ज़बैक DOF' },
    formulaTrick: 's + l ≤ p + q (Grashof)  |  F = 3(n−1) − 2j − h',
    whenToUse: { en: 'Identify crank-rocker vs double-crank vs double-rocker in 10 seconds.', hi: '10 सेकंड में लिंकेज प्रकार पहचानें।' },
    workedExample: { en: 'Links 4, 8, 9, 10: 4+10=14 < 8+9=17 ⇒ Grashof! Fix 4 ⇒ Double Crank.', hi: '4+10 < 8+9 ⇒ ग्राशॉफ!' },
    simId: 'four-bar-slider',
  },
  {
    id: 'sc-me-18',
    chapterId: 'tom-vibrations',
    category: 'TOM & Mechanics',
    title: { en: 'Spur Gear Geometry & Min Teeth', hi: 'स्पर गियर ज्यामिति व न्यूनतम दाँते' },
    formulaTrick: 'm = D/T  |  C = m(T₁+T₂)/2  |  T_min(rack) = 2/sin²φ (18 for 20°, 32 for 14.5°)',
    whenToUse: { en: 'Center distance, gear ratio, and avoiding interference.', hi: 'केंद्र दूरी व व्यतिकरण बचाव प्रश्नों में।' },
    workedExample: { en: 'm=5 mm, T₁=20, T₂=60 ⇒ C = 5×80/2 = 200 mm, ratio = 3.', hi: 'C = 200 mm, अनुपात = 3।' },
    simId: 'spur-gear-train',
  },
  {
    id: 'sc-me-19',
    chapterId: 'tom-vibrations',
    category: 'TOM & Mechanics',
    title: { en: 'Damped Vibration & Isolation Cutoff', hi: 'अवमंदित कंपन व पृथक्करण सीमा' },
    formulaTrick: 'c_c = 2√(km)  |  ω_d = ω_n√(1−ζ²)  |  Isolation (TR < 1) requires r = ω/ω_n > √2',
    whenToUse: { en: 'Damping ratio, logarithmic decrement δ = 2πζ/√(1−ζ²), and mount design.', hi: 'अवमंदन व कंपन पृथक्करण प्रश्नों में।' },
    workedExample: { en: 'For 10 Hz machine, mount f_n must be < 10/1.414 = 7.07 Hz for isolation.', hi: '10 Hz मशीन हेतु f_n < 7.07 Hz होना चाहिए।' },
    simId: 'damped-vibration',
  },

  // Manufacturing & Metrology (5)
  {
    id: 'sc-me-20',
    chapterId: 'manufacturing',
    category: 'Manufacturing & Metrology',
    title: { en: 'Taylor Tool Life Power Scaling', hi: 'टेलर टूल लाइफ घात स्केलिंग' },
    formulaTrick: 'V·T^n = C  ⇒  T₂/T₁ = (V₁/V₂)^(1/n)',
    whenToUse: { en: 'Speed-vs-life problems (HSS n≈0.12, Carbide n≈0.25, Ceramic n≈0.5).', hi: 'वेग बदलने पर टूल जीवन गणना।' },
    workedExample: { en: 'n = 0.25, V halved ⇒ T increases by 2⁴ = 16 times!', hi: 'n=0.25, V आधा ⇒ T 16 गुना!' },
    simId: 'merchant-cutting',
  },
  {
    id: 'sc-me-21',
    chapterId: 'manufacturing',
    category: 'Manufacturing & Metrology',
    title: { en: 'Merchant Shear Angle & Chip Ratio', hi: 'मर्चेंट अपरूपण कोण व चिप अनुपात' },
    formulaTrick: 'r = t / t_c = sinφ / cos(φ−α)  |  2φ + β − α = 90°',
    whenToUse: { en: 'Orthogonal cutting shear angle, chip thickness ratio, and power F_c·V.', hi: 'लंबकोणीय कर्तन प्रश्नों में।' },
    workedExample: { en: 'α = 10°, β = 30° ⇒ 2φ = 90 − 30 + 10 = 70° ⇒ φ = 35°.', hi: '2φ = 70° ⇒ φ = 35°।' },
    simId: 'merchant-cutting',
  },
  {
    id: 'sc-me-22',
    chapterId: 'manufacturing',
    category: 'Manufacturing & Metrology',
    title: { en: 'Flat Rolling Max Draft & Bite Length', hi: 'फ्लैट रोलिंग अधिकतम ड्राफ्ट व संपर्क लंबाई' },
    formulaTrick: 'Δh_max = μ²·R  |  L_p = √(R·Δh)  |  Volume const: h₀·v₀ = h_f·v_f',
    whenToUse: { en: 'Maximum thickness reduction per pass & roll force F = σ_avg·w·L_p.', hi: 'प्रति पास अधिकतम मोटाई कमी व रोल बल।' },
    workedExample: { en: 'R = 250 mm, μ = 0.1 ⇒ Δh_max = 0.01 × 250 = 2.5 mm.', hi: 'Δh_max = 0.01 × 250 = 2.5 mm।' },
    simId: 'rolling-sheetmetal',
  },
  {
    id: 'sc-me-23',
    chapterId: 'manufacturing',
    category: 'Manufacturing & Metrology',
    title: { en: 'Chvorinov Casting Solidification Rule', hi: 'श्वोरिनोव कास्टिंग जमने का नियम' },
    formulaTrick: 't_s = K·(V/A)²  |  Riser Modulus (V/A)_riser ≥ 1.2 × (V/A)_casting',
    whenToUse: { en: 'Compare solidification times of cube, sphere, cylinder, plate.', hi: 'विभिन्न कास्टिंग आकृतियों के जमने के समय की तुलना।' },
    workedExample: { en: 'Doubling all dimensions of a cube doubles V/A ⇒ t_s becomes 4×!', hi: 'घन की भुजा दोगुनी ⇒ t_s 4 गुना!' },
    simId: 'casting-welding',
  },
  {
    id: 'sc-me-24',
    chapterId: 'manufacturing',
    category: 'Manufacturing & Metrology',
    title: { en: 'Sheet Metal Punching vs Blanking Clearance', hi: 'पंचिंग बनाम ब्लैंकिंग क्लीयरेंस ट्रिक' },
    formulaTrick: 'Punching (Hole): Die = d + 2c  |  Blanking (Disc): Punch = d − 2c  |  F = π·d·t·τ_u',
    whenToUse: { en: 'Direct 10-second GATE / JE sheet-metal die sizing questions.', hi: 'डाई व पंच आकार निकालने के लिए।' },
    workedExample: { en: '20 mm blank, c = 0.1 mm ⇒ Die = 20.0 mm, Punch = 19.8 mm.', hi: '20 mm ब्लैंक ⇒ डाई 20.0 mm, पंच 19.8 mm।' },
    simId: 'rolling-sheetmetal',
  },
];

// ============================================================================
// 32 ONE-LINER FLASHCARDS FOR RAPID JE & GATE REVISION
// ============================================================================
export const AIRFORCE_X_FLASHCARDS: AirforceFlashcard[] = [
  // Units & Dimensionless (8)
  { id: 'fc-me-01', chapterId: 'fluid-mechanics', category: 'Units & Dimensionless', prompt: { en: '1 Poise (CGS dynamic viscosity) in SI = ?', hi: '1 पॉइज़ (CGS श्यानता) SI में = ?' }, answer: { en: '0.1 Pa·s = 0.1 N·s/m²', hi: '0.1 Pa·s = 0.1 N·s/m²' } },
  { id: 'fc-me-02', chapterId: 'fluid-mechanics', category: 'Units & Dimensionless', prompt: { en: '1 Stokes (CGS kinematic viscosity) in SI = ?', hi: '1 स्टोक्स (CGS गतिक श्यानता) SI में = ?' }, answer: { en: '10⁻⁴ m²/s (= 1 cm²/s)', hi: '10⁻⁴ m²/s (= 1 cm²/s)' } },
  { id: 'fc-me-03', chapterId: 'ic-engines-rac', category: 'Units & Dimensionless', prompt: { en: '1 Ton of Refrigeration (1 TR) in kW & kJ/min = ?', hi: '1 टन प्रशीतन (1 TR) kW व kJ/min में = ?' }, answer: { en: '3.517 kW = 210 kJ/min', hi: '3.517 kW = 210 kJ/min' } },
  { id: 'fc-me-04', chapterId: 'heat-transfer', category: 'Units & Dimensionless', prompt: { en: 'Nusselt Number (Nu) vs Biot Number (Bi) difference?', hi: 'नुसेल्ट संख्या (Nu) और बायोट संख्या (Bi) में अंतर?' }, answer: { en: 'Nu = hL/k_fluid (convection); Bi = hL_c/k_solid (conduction in solid)', hi: 'Nu में k_fluid और Bi में k_solid उपयोग होता है' } },
  { id: 'fc-me-05', chapterId: 'heat-transfer', category: 'Units & Dimensionless', prompt: { en: 'Grashof Number (Gr) represents which ratio?', hi: 'ग्राशॉफ संख्या (Gr) किसका अनुपात है?' }, answer: { en: 'Buoyancy force / Viscous force (governs Free Convection)', hi: 'उत्प्लावन बल / श्यान बल (मुक्त संवहन)' } },
  { id: 'fc-me-06', chapterId: 'fluid-mechanics', category: 'Units & Dimensionless', prompt: { en: 'Froude Number (Fr = V/√(gL)) & Weber Number (We) govern?', hi: 'फ्राउड संख्या (Fr) और वेबर संख्या (We) क्या नियंत्रित करती हैं?' }, answer: { en: 'Fr: Inertia/Gravity (open channels, ship waves); We: Inertia/Surface Tension (droplets)', hi: 'Fr: जड़त्व/गुरुत्व | We: जड़त्व/पृष्ठ तनाव' } },
  { id: 'fc-me-07', chapterId: 'thermodynamics', category: 'Units & Dimensionless', prompt: { en: 'Standard air properties: R, c_p, c_v, γ = ?', hi: 'मानक वायु गुणधर्म: R, c_p, c_v, γ = ?' }, answer: { en: 'R = 0.287, c_p = 1.005, c_v = 0.718 kJ/(kg·K), γ = 1.4', hi: 'R=0.287, c_p=1.005, c_v=0.718 kJ/(kg·K), γ=1.4' } },
  { id: 'fc-me-08', chapterId: 'som', category: 'Units & Dimensionless', prompt: { en: '1 bar in MPa and kPa; 1 MPa in N/mm² = ?', hi: '1 बार MPa/kPa में तथा 1 MPa N/mm² में = ?' }, answer: { en: '1 bar = 0.1 MPa = 100 kPa; 1 MPa = 1 N/mm²', hi: '1 bar = 0.1 MPa = 100 kPa; 1 MPa = 1 N/mm²' } },

  // Thermal & Fluid (8)
  { id: 'fc-me-09', chapterId: 'thermodynamics', category: 'Thermal & Fluid', prompt: { en: 'Joule-Thomson coefficient μ_JT for an ideal gas = ?', hi: 'आदर्श गैस के लिए जूल-थॉमसन गुणांक μ_JT = ?' }, answer: { en: 'Zero (ΔT = 0 during throttling of an ideal gas)', hi: 'शून्य (आदर्श गैस की थ्रॉटलिंग में तापमान नहीं बदलता)' } },
  { id: 'fc-me-10', chapterId: 'thermodynamics', category: 'Thermal & Fluid', prompt: { en: 'Triple point of water (T and P)?', hi: 'जल का त्रिक बिंदु (तापमान व दाब)?' }, answer: { en: '273.16 K (0.01°C) and 0.611 kPa (0.0061 bar)', hi: '273.16 K (0.01°C) और 0.611 kPa' } },
  { id: 'fc-me-11', chapterId: 'fluid-mechanics', category: 'Thermal & Fluid', prompt: { en: 'Metacentric height GM condition for stable floating body?', hi: 'स्थायी प्लवन के लिए मेटासेंट्रिक ऊँचाई GM की शर्त?' }, answer: { en: 'GM > 0 (Metacentre M lies ABOVE Centre of Gravity G)', hi: 'GM > 0 (मेटासेंटर M, गुरुत्व केंद्र G से ऊपर हो)' } },
  { id: 'fc-me-12', chapterId: 'fluid-machinery', category: 'Thermal & Fluid', prompt: { en: 'Why are centrifugal pump impellers almost always backward-curved (β₂ < 90°)?', hi: 'अपकेंद्री पंप ब्लेड लगभग हमेशा पीछे मुड़े (β₂ < 90°) क्यों होते हैं?' }, answer: { en: 'High efficiency + non-overloading power characteristic + stable head-discharge curve', hi: 'उच्च दक्षता व नॉन-ओवरलोडिंग पावर विशेषता हेतु' } },
  { id: 'fc-me-13', chapterId: 'heat-transfer', category: 'Thermal & Fluid', prompt: { en: 'Fourier Number (Fo = αt / L_c²) signifies?', hi: 'फूरियर संख्या (Fo = αt / L_c²) क्या दर्शाती है?' }, answer: { en: 'Dimensionless time = Heat conduction rate / Thermal energy storage rate', hi: 'विमाहीन समय = ऊष्मा चालन दर / ऊष्मा संचयन दर' } },
  { id: 'fc-me-14', chapterId: 'heat-transfer', category: 'Thermal & Fluid', prompt: { en: 'Thermal conductivity order: Metals > Liquids > Gases. Best solid conductor?', hi: 'ऊष्मीय चालकता क्रम व सर्वश्रेष्ठ ठोस चालक?' }, answer: { en: 'Diamond (~2300) > Silver (429) > Copper (401) > Aluminium (237 W/m·K)', hi: 'हीरा > चाँदी > ताँबा > एल्युमीनियम' } },
  { id: 'fc-me-15', chapterId: 'ic-engines-rac', category: 'Thermal & Fluid', prompt: { en: 'Morse test is used ONLY for which engines and measures what?', hi: 'मोर्स परीक्षण किन इंजनों में और क्या मापने के लिए होता है?' }, answer: { en: 'Multi-cylinder SI/CI engines to find Indicated Power (IP) & Frictional Power (FP)', hi: 'बहु-सिलेंडर इंजन की सूचित शक्ति (IP) व घर्षण शक्ति मापने हेतु' } },
  { id: 'fc-me-16', chapterId: 'ic-engines-rac', category: 'Thermal & Fluid', prompt: { en: 'Bypass Factor (BPF) of a cooling coil = ?', hi: 'कूलिंग कॉइल का बाईपास फैक्टर (BPF) = ?' }, answer: { en: 'BPF = (T₂ − T_ADP) / (T₁ − T_ADP); Contact Factor = 1 − BPF', hi: 'BPF = (T₂ − T_ADP) / (T₁ − T_ADP)' } },

  // SOM & Design (6)
  { id: 'fc-me-17', chapterId: 'som', category: 'SOM & Design', prompt: { en: 'Max shear stress in Rectangular & Circular beam sections?', hi: 'आयताकार और वृत्ताकार बीम काट में अधिकतम कर्तन प्रतिबल?' }, answer: { en: 'Rectangular: τ_max = 1.5·τ_avg | Circular: τ_max = (4/3)·τ_avg', hi: 'आयताकार: 1.5 τ_avg | वृत्ताकार: (4/3) τ_avg' } },
  { id: 'fc-me-18', chapterId: 'som', category: 'SOM & Design', prompt: { en: 'Poisson ratio μ range for engineering isotropic solids & cork / rubber?', hi: 'इंजीनियरिंग ठोस, कॉर्क और रबर हेतु पॉइसन अनुपात μ?' }, answer: { en: 'Theoretical: −1 to 0.5 | Metals: 0.25–0.35 | Cork: 0 | Rubber: ~0.5', hi: 'धातु: 0.25–0.35 | कॉर्क: 0 | रबर: ~0.5' } },
  { id: 'fc-me-19', chapterId: 'som', category: 'SOM & Design', prompt: { en: 'Max deflection of SSB with mid point load W & Cantilever with tip load P?', hi: 'मध्य बिंदु भार SSB व सिरा भार कैंटीलीवर का अधिकतम विक्षेपण?' }, answer: { en: 'SSB mid: WL³/(48EI) | Cantilever tip: PL³/(3EI)', hi: 'SSB: WL³/(48EI) | कैंटीलीवर: PL³/(3EI)' } },
  { id: 'fc-me-20', chapterId: 'machine-design', category: 'SOM & Design', prompt: { en: 'Goodman vs Soderberg vs Gerber fatigue criteria?', hi: 'गुडमैन, सोडरबर्ग और गार्बर थकान मानदंड?' }, answer: { en: 'Soderberg (most conservative, uses S_yt) < Goodman (uses S_ut) < Gerber (parabolic)', hi: 'सोडरबर्ग (सर्वाधिक सुरक्षित, S_yt) < गुडमैन (S_ut) < गार्बर' } },
  { id: 'fc-me-21', chapterId: 'machine-design', category: 'SOM & Design', prompt: { en: 'Self-locking condition of a power screw (lead angle α, friction angle φ)?', hi: 'पावर स्क्रू की स्व-लॉकिंग शर्त (लीड कोण α, घर्षण कोण φ)?' }, answer: { en: 'φ ≥ α (efficiency of self-locking screw is always < 50%)', hi: 'φ ≥ α (स्व-लॉकिंग स्क्रू की दक्षता सदैव < 50%)' } },
  { id: 'fc-me-22', chapterId: 'machine-design', category: 'SOM & Design', prompt: { en: 'Uniform Pressure vs Uniform Wear theory in clutches?', hi: 'क्लच में एकसमान दाब बनाम एकसमान घिसाव सिद्धांत?' }, answer: { en: 'New clutch: Uniform Pressure (R_m = ⅔(R₁³−R₂³)/(R₁²−R₂²)) | Old/worn: Uniform Wear (R_m = (R₁+R₂)/2)', hi: 'नया क्लच: एकसमान दाब | पुराना क्लच: एकसमान घिसाव' } },

  // TOM & Mechanics (5)
  { id: 'fc-me-23', chapterId: 'tom-vibrations', category: 'TOM & Mechanics', prompt: { en: 'Law of Gearing condition for constant angular velocity ratio?', hi: 'नियत कोणीय वेग अनुपात के लिए गियरिंग का नियम?' }, answer: { en: 'Common normal at contact point must always pass through the fixed Pitch Point', hi: 'संपर्क बिंदु पर उभयनिष्ठ अभिलंब सदैव पिच बिंदु से गुजरना चाहिए' } },
  { id: 'fc-me-24', chapterId: 'tom-vibrations', category: 'TOM & Mechanics', prompt: { en: 'Gyroscopic couple C = I·ω·ω_p effect on ship pitching/steering?', hi: 'जाइरोस्कोपिक युग्म C = I·ω·ω_p का सूत्र व दिशा?' }, answer: { en: 'Reactive couple opposes active vector change; bows up/down depends on rotor spin & turn direction', hi: 'प्रतिक्रियाशील युग्म सक्रिय परिवर्तन का विरोध करता है' } },
  { id: 'fc-me-25', chapterId: 'tom-vibrations', category: 'TOM & Mechanics', prompt: { en: 'Watt governor height h (m) vs RPM N?', hi: 'वाट गवर्नर की ऊँचाई h (m) और RPM N का संबंध?' }, answer: { en: 'h = 895 / N² metres (independent of ball mass!)', hi: 'h = 895 / N² मीटर (गेंद के द्रव्यमान से स्वतंत्र!)' } },
  { id: 'fc-me-26', chapterId: 'tom-vibrations', category: 'TOM & Mechanics', prompt: { en: 'Coriolis acceleration magnitude for a slider moving at v on a link rotating at ω?', hi: 'ω से घूमती लिंक पर v वेग से चलते स्लाइडर का कोरिओलिस त्वरण?' }, answer: { en: 'a_c = 2·ω·v, directed 90° to v in the sense of ω rotation', hi: 'a_c = 2ωv, वेग v के 90° पर ω की दिशा में' } },
  { id: 'fc-me-27', chapterId: 'engg-mechanics', category: 'TOM & Mechanics', prompt: { en: 'Parallel Axis Theorem for Moment of Inertia?', hi: 'जड़त्व आघूर्ण के लिए समांतर अक्ष प्रमेय?' }, answer: { en: 'I = I_G + A·d² (or I_G + m·d²)', hi: 'I = I_G + A·d² (या I_G + m·d²)' } },

  // Manufacturing & Metrology (5)
  { id: 'fc-me-28', chapterId: 'manufacturing', category: 'Manufacturing & Metrology', prompt: { en: 'Hole-basis vs Shaft-basis limit system: H7/g6 is which fit?', hi: 'होल-बेसिस प्रणाली में H7/g6 कौन-सा फिट है?' }, answer: { en: 'Clearance fit (H = fundamental deviation 0 for hole; a–h = clearance, j–n = transition, p–zc = interference)', hi: 'क्लीयरेंस फिट (a–h क्लीयरेंस, j–n संक्रमण, p–zc इंटरफेरेंस)' } },
  { id: 'fc-me-29', chapterId: 'manufacturing', category: 'Manufacturing & Metrology', prompt: { en: 'Iron-Carbon diagram Eutectic & Eutectoid temperatures and %C?', hi: 'आयरन-कार्बन आरेख में यूटेक्टिक व यूटेक्टॉइड बिंदु?' }, answer: { en: 'Eutectic: 1147°C, 4.3% C (Ledeburite) | Eutectoid: 727°C, 0.8% C (Pearlite)', hi: 'यूटेक्टिक: 1147°C, 4.3% C | यूटेक्टॉइड: 727°C, 0.8% C' } },
  { id: 'fc-me-30', chapterId: 'manufacturing', category: 'Manufacturing & Metrology', prompt: { en: 'EDM (Electro-Discharge Machining) requires workpieces to be?', hi: 'EDM (इलेक्ट्रो-डिस्चार्ज मशीनिंग) के लिए कार्यखंड कैसा होना चाहिए?' }, answer: { en: 'Electrically conductive (submerged in dielectric fluid; zero mechanical cutting force)', hi: 'विद्युत सुचालक (डाइइलेक्ट्रिक द्रव में डूबा हुआ)' } },
  { id: 'fc-me-31', chapterId: 'manufacturing', category: 'Manufacturing & Metrology', prompt: { en: 'GO gauge vs NO-GO gauge (Taylor Principle of Gauging)?', hi: 'GO गेज बनाम NO-GO गेज (टेलर सिद्धांत)?' }, answer: { en: 'GO checks Maximum Material Limit (full form); NO-GO checks Minimum Material Limit (single feature)', hi: 'GO अधिकतम पदार्थ सीमा और NO-GO न्यूनतम पदार्थ सीमा जाँचता है' } },
  { id: 'fc-me-32', chapterId: 'manufacturing', category: 'Manufacturing & Metrology', prompt: { en: 'ARC Welding: DCSP (Straight Polarity) vs DCRP (Reverse Polarity) heat split?', hi: 'आर्क वेल्डिंग में DCSP बनाम DCRP ऊष्मा वितरण?' }, answer: { en: '2/3 heat at positive pole (Anode), 1/3 at negative (Cathode). DCSP = work(+)/deep penetration; DCRP = electrode(+)/thin sheets & Al oxide cleaning', hi: 'धनात्मक ध्रुव (एनोड) पर 2/3 ऊष्मा व ऋणात्मक पर 1/3 ऊष्मा' } },
];

// ============================================================================
// DETERMINISTIC 25-QUESTION BALANCED MOCK GENERATOR (EXAM-AWARE)
// ============================================================================
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function generateBalancedAirforceMock(
  seed: number,
  examFilter: 'all' | MechExamId = 'all'
): AirforcePYQ[] {
  const rng = mulberry32(seed);
  const primaryPool = examFilter === 'all' ? AIRFORCE_X_PYQS : getPyqsByExam(examFilter);
  const selected: AirforcePYQ[] = [];
  const usedIds = new Set<string>();
  const chapterCounts = new Map<string, number>();

  const pickFrom = (pool: AirforcePYQ[], targetCount: number, maxPerChapter: number) => {
    const shuffled = shuffleWithRng(pool, rng);
    for (const q of shuffled) {
      if (selected.length >= targetCount) break;
      if (usedIds.has(q.id)) continue;
      const cc = chapterCounts.get(q.chapterId) ?? 0;
      if (cc >= maxPerChapter) continue;
      selected.push(q);
      usedIds.add(q.id);
      chapterCounts.set(q.chapterId, cc + 1);
    }
  };

  // First pass: balanced max 3 per subject from exam-specific pool
  pickFrom(primaryPool, 25, 3);
  // Second pass: relax subject cap within exam-specific pool
  if (selected.length < 25) {
    pickFrom(primaryPool, 25, 6);
  }
  // Final backfill from full 80-PYQ pool if exam-specific pool has < 25
  if (selected.length < 25) {
    pickFrom(AIRFORCE_X_PYQS, 25, 4);
  }

  return shuffleWithRng(selected, rng).slice(0, 25);
}

export interface AirforceMockPreset {
  id: string;
  examId: MechExamId;
  label: { en: string; hi: string };
  subtitle: { en: string; hi: string };
  seed: number;
}

export const AIRFORCE_MOCK_SETS: AirforceMockPreset[] = [
  {
    id: 'mock-rvunl-1',
    examId: 'rvunl-je',
    label: { en: 'RVUNL JE Mock 01', hi: 'RVUNL JE मॉक 01' },
    subtitle: { en: 'Power Plant Thermal, Fluid Machinery & SOM (+2/−0.5)', hi: 'पावर प्लांट थर्मल, फ्लुइड मशीनरी व SOM (+2/−0.5)' },
    seed: 202501,
  },
  {
    id: 'mock-gate-1',
    examId: 'gate-me',
    label: { en: 'GATE ME Technical Mock', hi: 'GATE ME तकनीकी मॉक' },
    subtitle: { en: 'Analytical 2-Mark Depth · SOM, Heat Transfer & Prod (+2/−0.66)', hi: 'विश्लेषणात्मक 2-अंक स्तर · SOM, हीट ट्रांसफर व उत्पादन' },
    seed: 202502,
  },
  {
    id: 'mock-ssc-1',
    examId: 'ssc-je',
    label: { en: 'SSC JE Paper-1 Sprint', hi: 'SSC JE पेपर-1 स्प्रिंट' },
    subtitle: { en: '20-Min High-Speed 25-Q Technical Drill (+1/−0.25)', hi: '20-मिनट उच्च-गति 25-प्रश्न तकनीकी अभ्यास (+1/−0.25)' },
    seed: 202503,
  },
  {
    id: 'mock-rrb-1',
    examId: 'rrb-je',
    label: { en: 'RRB JE CBT-2 Mock', hi: 'RRB JE CBT-2 मॉक' },
    subtitle: { en: 'Strict 1/3 Negative Marking · Core ME + Workshop (+1/−0.33)', hi: 'सख्त 1/3 ऋणात्मक अंकन · कोर ME + वर्कशॉप (+1/−0.33)' },
    seed: 202504,
  },
];

// ============================================================================
// LOCALSTORAGE PERSISTENCE HELPERS (ERROR BOOK, MOCK HISTORY, FLASHCARDS)
// ============================================================================
const ERROR_BOOK_KEY = 'mechanilive_exam_errorbook_v1';
const MOCK_HISTORY_KEY = 'mechanilive_exam_mock_history_v1';
const FLASHCARD_STATUS_KEY = 'mechanilive_exam_flashcards_v1';

export type FlashcardMasteryMap = Record<string, 'known' | 'revise'>;

export function loadAirforceErrorBook(): string[] {
  try {
    const raw = window.localStorage.getItem(ERROR_BOOK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveAirforceErrorBook(ids: string[]): void {
  try {
    window.localStorage.setItem(ERROR_BOOK_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage quota failures
  }
}

export function loadAirforceMockHistory(): AirforceMockRecord[] {
  try {
    const raw = window.localStorage.getItem(MOCK_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAirforceMockHistory(records: AirforceMockRecord[]): void {
  try {
    window.localStorage.setItem(MOCK_HISTORY_KEY, JSON.stringify(records.slice(0, 25)));
  } catch {
    // ignore
  }
}

export function loadFlashcardMastery(): FlashcardMasteryMap {
  try {
    const raw = window.localStorage.getItem(FLASHCARD_STATUS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveFlashcardMastery(map: FlashcardMasteryMap): void {
  try {
    window.localStorage.setItem(FLASHCARD_STATUS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}
