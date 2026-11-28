import { FormulaDerivationSpec, PhysicsSimulation, VariableSolverSpec } from '../types/physics';

const num = (v: Record<string, number>, k: string, fb = 0) =>
  Number.isFinite(v[k]) ? v[k] : fb;

const REGISTRY: Record<string, FormulaDerivationSpec> = {
  // ===== ME-01: THERMODYNAMICS =====
  'polytropic-pv': {
    simId: 'polytropic-pv',
    steps: [
      {
        title: { en: 'Polytropic Path Relation', hi: 'पॉलिट्रोपिक प्रक्रम संबंध' },
        equation: 'P · Vⁿ = C = P₁·V₁ⁿ = P₂·V₂ⁿ',
        note: {
          en: 'Special cases: n = 0 (isobaric), n = 1 (isothermal), n = γ = 1.4 (adiabatic), n = ∞ (isochoric).',
          hi: 'विशेष स्थितियाँ: n = 0 (समदाबी), n = 1 (समतापी), n = 1.4 (रुद्धोष्म), n = ∞ (समआयतनी)।',
        },
      },
      {
        title: { en: 'Integrate Displacement Work ∫ P dV', hi: 'विस्थापन कार्य ∫ P dV का समाकलन' },
        equation: 'W = ∫(V₁→V₂) C·V⁻ⁿ dV = (P₁V₁ − P₂V₂) / (n − 1)   (for n ≠ 1)',
        note: {
          en: 'For n = 1 (isothermal), ∫(C/V) dV yields W = P₁V₁·ln(V₂/V₁) = mRT·ln(V₂/V₁).',
          hi: 'n = 1 (समतापी) के लिए समाकलन से W = P₁V₁·ln(V₂/V₁) प्राप्त होता है।',
        },
      },
      {
        title: { en: 'Polytropic Heat Transfer & First Law', hi: 'पॉलिट्रोपिक ऊष्मा अंतरण व प्रथम नियम' },
        equation: 'Q = [(γ − n) / (γ − 1)] · W   and   ΔU = Q − W',
        note: {
          en: 'Notice when n = γ, heat transfer Q = 0 (adiabatic); when n = 1, ΔU = 0 so Q = W.',
          hi: 'n = γ होने पर Q = 0 (रुद्धोष्म) तथा n = 1 पर ΔU = 0 अतः Q = W होता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'W',
        targetSymbol: 'W',
        targetLabel: { en: 'Polytropic Work (W)', hi: 'पॉलिट्रोपिक कार्य (W)' },
        unit: 'kJ',
        rearrangedFormula: 'W = (P₁V₁ − P₂V₂)/(n − 1)  or  P₁V₁·ln(V₂/V₁)',
        inputs: [
          { key: 'P1', symbol: 'P₁', label: { en: 'Initial Pressure', hi: 'प्रारंभिक दाब' }, unit: 'bar', defaultValue: 6, min: 0.5 },
          { key: 'V1', symbol: 'V₁', label: { en: 'Initial Volume', hi: 'प्रारंभिक आयतन' }, unit: 'm³', defaultValue: 0.1, min: 0.01 },
          { key: 'V2', symbol: 'V₂', label: { en: 'Final Volume', hi: 'अंतिम आयतन' }, unit: 'm³', defaultValue: 0.35, min: 0.01 },
          { key: 'n', symbol: 'n', label: { en: 'Polytropic Index', hi: 'पॉलिट्रोपिक घातांक' }, unit: '', defaultValue: 1.3, min: 0 },
        ],
        solve: (v) => {
          const P1 = num(v, 'P1', 6) * 100; // kPa
          const V1 = num(v, 'V1', 0.1);
          const V2 = num(v, 'V2', 0.35);
          const n = num(v, 'n', 1.3);
          if (V1 <= 0 || V2 <= 0) return { error: 'V₁ and V₂ must be > 0.' };
          if (Math.abs(n - 1) < 1e-3) {
            const W = P1 * V1 * Math.log(V2 / V1);
            return { value: W, substituted: `${P1}×${V1}×ln(${V2}/${V1}) = ${W.toFixed(2)} kJ` };
          }
          const P2 = P1 * Math.pow(V1 / V2, n);
          const W = (P1 * V1 - P2 * V2) / (n - 1);
          return { value: W, substituted: `(${P1}×${V1} − ${P2.toFixed(1)}×${V2}) / (${n} − 1) = ${W.toFixed(2)} kJ` };
        },
      },
      {
        id: 'P2',
        targetSymbol: 'P₂',
        targetLabel: { en: 'Final Pressure (P₂)', hi: 'अंतिम दाब (P₂)' },
        unit: 'bar',
        rearrangedFormula: 'P₂ = P₁ · (V₁ / V₂)ⁿ',
        inputs: [
          { key: 'P1', symbol: 'P₁', label: { en: 'Initial Pressure', hi: 'प्रारंभिक दाब' }, unit: 'bar', defaultValue: 6, min: 0.5 },
          { key: 'V1', symbol: 'V₁', label: { en: 'Initial Volume', hi: 'प्रारंभिक आयतन' }, unit: 'm³', defaultValue: 0.1, min: 0.01 },
          { key: 'V2', symbol: 'V₂', label: { en: 'Final Volume', hi: 'अंतिम आयतन' }, unit: 'm³', defaultValue: 0.35, min: 0.01 },
          { key: 'n', symbol: 'n', label: { en: 'Index n', hi: 'घातांक n' }, unit: '', defaultValue: 1.3, min: 0 },
        ],
        solve: (v) => {
          const P1 = num(v, 'P1', 6), V1 = num(v, 'V1', 0.1), V2 = num(v, 'V2', 0.35), n = num(v, 'n', 1.3);
          if (V1 <= 0 || V2 <= 0) return { error: 'Volumes must be positive.' };
          const P2 = P1 * Math.pow(V1 / V2, n);
          return { value: P2, substituted: `${P1} × (${V1}/${V2})^${n} = ${P2.toFixed(3)} bar` };
        },
      },
    ],
  },

  'carnot-cycle': {
    simId: 'carnot-cycle',
    steps: [
      {
        title: { en: 'Four Reversible Carnot Processes', hi: 'चार उत्क्रमणीय कार्नो प्रक्रम' },
        equation: '1→2 Isothermal Exp (T_H) | 2→3 Isentropic Exp | 3→4 Isothermal Comp (T_L) | 4→1 Isentropic Comp',
        note: {
          en: 'On a T–s diagram, the Carnot cycle forms a pure rectangle of width Δs and height (T_H − T_L).',
          hi: 'T–s आरेख पर कार्नो चक्र Δs चौड़ाई और (T_H − T_L) ऊँचाई का एक आयत बनाता है।',
        },
      },
      {
        title: { en: 'Entropy Balance (Clausius Equality)', hi: 'एन्ट्रॉपी संतुलन (क्लॉसियस समता)' },
        equation: 'Q_H = T_H · Δs   |   Q_L = T_L · Δs   ⇒   Q_L / Q_H = T_L / T_H',
        note: {
          en: 'For any reversible heat engine operating between two fixed thermal reservoirs, heat ratio equals absolute temperature ratio.',
          hi: 'किसी भी उत्क्रमणीय इंजन के लिए ऊष्मा अनुपात परम ताप (Kelvin) के अनुपात के बराबर होता है।',
        },
      },
      {
        title: { en: 'Carnot Thermal Efficiency & COP', hi: 'कार्नो तापीय दक्षता व COP' },
        equation: 'η_Carnot = 1 − T_L / T_H   |   COP_R = T_L / (T_H − T_L)   |   COP_HP = COP_R + 1',
        note: {
          en: 'Always convert °C to Kelvin (+273.15). Decreasing T_L improves efficiency MORE than raising T_H by the same ΔT!',
          hi: 'हमेशा केल्विन (K) का प्रयोग करें। समान ΔT के लिए T_L घटाने से दक्षता अधिक बढ़ती है।',
        },
      },
    ],
    solvers: [
      {
        id: 'eta',
        targetSymbol: 'η',
        targetLabel: { en: 'Carnot Efficiency (η)', hi: 'कार्नो दक्षता (η)' },
        unit: '%',
        rearrangedFormula: 'η = (1 − T_L / T_H) × 100%',
        inputs: [
          { key: 'TH', symbol: 'T_H', label: { en: 'Source Temp', hi: 'स्रोत ताप' }, unit: 'K', defaultValue: 900, min: 200 },
          { key: 'TL', symbol: 'T_L', label: { en: 'Sink Temp', hi: 'सिंक ताप' }, unit: 'K', defaultValue: 300, min: 50 },
        ],
        solve: (v) => {
          const TH = num(v, 'TH', 900), TL = num(v, 'TL', 300);
          if (TH <= TL) return { error: 'Source T_H must be strictly greater than Sink T_L.' };
          const eta = (1 - TL / TH) * 100;
          return { value: eta, substituted: `(1 − ${TL}/${TH}) × 100 = ${eta.toFixed(2)}%` };
        },
      },
      {
        id: 'Wnet',
        targetSymbol: 'W_net',
        targetLabel: { en: 'Net Work Output (W_net)', hi: 'शुद्ध कार्य निर्गत (W_net)' },
        unit: 'kJ',
        rearrangedFormula: 'W_net = Q_H · (1 − T_L / T_H)',
        inputs: [
          { key: 'TH', symbol: 'T_H', label: { en: 'Source Temp', hi: 'स्रोत ताप' }, unit: 'K', defaultValue: 900, min: 200 },
          { key: 'TL', symbol: 'T_L', label: { en: 'Sink Temp', hi: 'सिंक ताप' }, unit: 'K', defaultValue: 300, min: 50 },
          { key: 'QH', symbol: 'Q_H', label: { en: 'Heat Input', hi: 'दी गई ऊष्मा' }, unit: 'kJ', defaultValue: 600, min: 1 },
        ],
        solve: (v) => {
          const TH = num(v, 'TH', 900), TL = num(v, 'TL', 300), QH = num(v, 'QH', 600);
          if (TH <= TL) return { error: 'T_H must exceed T_L.' };
          const W = QH * (1 - TL / TH);
          return { value: W, substituted: `${QH} × (1 − ${TL}/${TH}) = ${W.toFixed(2)} kJ` };
        },
      },
    ],
  },

  'rankine-cycle': {
    simId: 'rankine-cycle',
    steps: [
      {
        title: { en: 'Steady-Flow Energy Equation on Four Components', hi: 'चारों घटकों पर स्थायी-प्रवाह ऊर्जा समीकरण' },
        equation: 'w_T = h₁ − h₂   |   w_P = h₄ − h₃ ≈ v_f·(P_b − P_c)   |   q_in = h₁ − h₄',
        note: {
          en: 'Liquid specific volume v_f ≈ 0.001 m³/kg makes pump work w_P tiny compared to turbine work w_T.',
          hi: 'द्रव का विशिष्ट आयतन बहुत कम होने से पंप कार्य w_P टरबाइन कार्य w_T की तुलना में नगण्य होता है।',
        },
      },
      {
        title: { en: 'Rankine Efficiency & Specific Steam Consumption', hi: 'रैंकिन दक्षता व विशिष्ट भाप खपत (SSC)' },
        equation: 'η_R = (w_T − w_P) / q_in   |   SSC = 3600 / w_net  (kg/kWh)',
        note: {
          en: 'Superheating increases mean temperature of heat addition T_m and prevents turbine blade erosion (higher dryness x₂).',
          hi: 'अतितप्तन (superheating) औसत ताप T_m बढ़ाता है और टरबाइन ब्लेड क्षरण रोकता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'etaR',
        targetSymbol: 'η_R',
        targetLabel: { en: 'Rankine Efficiency', hi: 'रैंकिन दक्षता (η_R)' },
        unit: '%',
        rearrangedFormula: 'η_R = [(w_T − w_P) / q_in] × 100%',
        inputs: [
          { key: 'wT', symbol: 'w_T', label: { en: 'Turbine Work', hi: 'टरबाइन कार्य' }, unit: 'kJ/kg', defaultValue: 1050, min: 10 },
          { key: 'wP', symbol: 'w_P', label: { en: 'Pump Work', hi: 'पंप कार्य' }, unit: 'kJ/kg', defaultValue: 8, min: 0 },
          { key: 'qIn', symbol: 'q_in', label: { en: 'Boiler Heat', hi: 'बॉयलर ऊष्मा' }, unit: 'kJ/kg', defaultValue: 2950, min: 100 },
        ],
        solve: (v) => {
          const wT = num(v, 'wT', 1050), wP = num(v, 'wP', 8), qIn = num(v, 'qIn', 2950);
          if (qIn <= 0) return { error: 'q_in must be > 0.' };
          const eta = ((wT - wP) / qIn) * 100;
          return { value: eta, substituted: `(${wT} − ${wP}) / ${qIn} × 100 = ${eta.toFixed(2)}%` };
        },
      },
      {
        id: 'ssc',
        targetSymbol: 'SSC',
        targetLabel: { en: 'Specific Steam Consumption', hi: 'विशिष्ट भाप खपत (SSC)' },
        unit: 'kg/kWh',
        rearrangedFormula: 'SSC = 3600 / w_net',
        inputs: [
          { key: 'wnet', symbol: 'w_net', label: { en: 'Net Specific Work', hi: 'शुद्ध कार्य' }, unit: 'kJ/kg', defaultValue: 1042, min: 10 },
        ],
        solve: (v) => {
          const wnet = num(v, 'wnet', 1042);
          if (wnet <= 0) return { error: 'w_net must be > 0.' };
          const ssc = 3600 / wnet;
          return { value: ssc, substituted: `3600 / ${wnet} = ${ssc.toFixed(2)} kg/kWh` };
        },
      },
    ],
  },

  // ===== ME-02: FLUID MECHANICS =====
  'venturi-bernoulli': {
    simId: 'venturi-bernoulli',
    steps: [
      {
        title: { en: 'Continuity Equation (Incompressible Flow)', hi: 'सातत्य समीकरण (असंपीड्य प्रवाह)' },
        equation: 'Q = A₁·v₁ = A₂·v₂   ⇒   v₂ = v₁ · (A₁ / A₂)',
        note: {
          en: 'As pipe area contracts at the throat (A₂ < A₁), fluid velocity accelerates inversely.',
          hi: 'कंठ (throat) पर क्षेत्रफल घटने से द्रव का वेग तेजी से बढ़ता है।',
        },
      },
      {
        title: { en: 'Bernoulli’s Energy Conservation', hi: 'बर्नौली ऊर्जा संरक्षण समीकरण' },
        equation: 'P₁/(ρg) + v₁²/(2g) + z₁ = P₂/(ρg) + v₂²/(2g) + z₂',
        note: {
          en: 'Kinetic head rise v₂²/(2g) comes directly at the expense of static pressure head P₂/(ρg).',
          hi: 'गतिज शीर्ष में वृद्धि स्थैतिक दाब शीर्ष के घटने से होती है।',
        },
      },
      {
        title: { en: 'Actual Venturimeter Discharge Formula', hi: 'वेंचुरीमीटर वास्तविक विसर्जन सूत्र' },
        equation: 'Q_act = C_d · [A₁·A₂ / √(A₁² − A₂²)] · √(2·g·h)',
        note: {
          en: 'Manometer head h = x·(S_m/S_f − 1) where C_d ≈ 0.96–0.98 for a well-designed venturimeter.',
          hi: 'मैनोमीटर शीर्ष h = x·(S_m/S_f − 1) तथा वेंचुरीमीटर के लिए C_d ≈ 0.96–0.98 होता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'Q',
        targetSymbol: 'Q_act',
        targetLabel: { en: 'Actual Discharge (Q)', hi: 'वास्तविक विसर्जन (Q)' },
        unit: 'L/s',
        rearrangedFormula: 'Q = C_d · [A₁A₂ / √(A₁² − A₂²)] · √(2gh)',
        inputs: [
          { key: 'd1', symbol: 'd₁', label: { en: 'Inlet Dia', hi: 'प्रवेश व्यास' }, unit: 'cm', defaultValue: 20, min: 2 },
          { key: 'd2', symbol: 'd₂', label: { en: 'Throat Dia', hi: 'कंठ व्यास' }, unit: 'cm', defaultValue: 10, min: 1 },
          { key: 'h', symbol: 'h', label: { en: 'Piezo Head Diff', hi: 'दाब शीर्ष अंतर' }, unit: 'm', defaultValue: 1.5, min: 0.05 },
          { key: 'Cd', symbol: 'C_d', label: { en: 'Discharge Coeff', hi: 'विसर्जन गुणांक' }, unit: '', defaultValue: 0.98, min: 0.5, max: 1 },
        ],
        solve: (v) => {
          const d1 = num(v, 'd1', 20) / 100, d2 = num(v, 'd2', 10) / 100, h = num(v, 'h', 1.5), Cd = num(v, 'Cd', 0.98);
          if (d2 >= d1 || d2 <= 0) return { error: 'Throat d₂ must be strictly smaller than inlet d₁.' };
          const A1 = (Math.PI * d1 * d1) / 4;
          const A2 = (Math.PI * d2 * d2) / 4;
          const Q = Cd * ((A1 * A2) / Math.sqrt(A1 * A1 - A2 * A2)) * Math.sqrt(2 * 9.81 * h);
          return { value: Q * 1000, substituted: `${Cd} × A₁A₂/√(A₁²−A₂²) × √(2×9.81×${h}) = ${(Q * 1000).toFixed(2)} L/s` };
        },
      },
    ],
  },

  'pipe-darcy-friction': {
    simId: 'pipe-darcy-friction',
    steps: [
      {
        title: { en: 'Force Balance on Fluid Cylinder of Length L', hi: 'लंबाई L के द्रव बेलन पर बल संतुलन' },
        equation: 'ΔP · (πD²/4) = τ_w · (πD·L)   ⇒   τ_w = (ΔP / L) · (D / 4)',
        note: {
          en: 'Wall shear stress τ_w balances the pressure drop driving flow through the pipe.',
          hi: 'दीवार अपरूपण प्रतिबल τ_w पाइप में दाब पतन को संतुलित करता है।',
        },
      },
      {
        title: { en: 'Darcy–Weisbach Head Loss Formula', hi: 'डार्सी-वाइसबाख घर्षण शीर्ष हानि सूत्र' },
        equation: 'h_f = f · (L / D) · (V² / 2g) = 8·f·L·Q² / (π²·g·D⁵)',
        note: {
          en: 'At constant discharge Q, head loss h_f ∝ 1/D⁵! Halving pipe diameter multiplies head loss by 32×!',
          hi: 'नियत विसर्जन Q पर h_f ∝ 1/D⁵ होता है—व्यास आधा करने पर घर्षण हानि 32 गुना बढ़ जाती है!',
        },
      },
      {
        title: { en: 'Laminar Hagen–Poiseuille Friction Factor', hi: 'स्तरीय प्रवाह में घर्षण गुणांक' },
        equation: 'f = 64 / Re   (Darcy friction factor, Re < 2000)   |   f_Fanning = 16 / Re',
        note: {
          en: 'Watch out in GATE/SSC JE: Darcy f = 4 × Fanning f′!',
          hi: 'GATE/SSC JE में ध्यान दें: Darcy f = 4 × Fanning f′ होता है!',
        },
      },
    ],
    solvers: [
      {
        id: 'hf',
        targetSymbol: 'h_f',
        targetLabel: { en: 'Friction Head Loss (h_f)', hi: 'घर्षण शीर्ष हानि (h_f)' },
        unit: 'm',
        rearrangedFormula: 'h_f = f · L · V² / (2 · g · D)',
        inputs: [
          { key: 'f', symbol: 'f', label: { en: 'Darcy Friction', hi: 'डार्सी गुणांक' }, unit: '', defaultValue: 0.025, min: 0.005 },
          { key: 'L', symbol: 'L', label: { en: 'Pipe Length', hi: 'पाइप लंबाई' }, unit: 'm', defaultValue: 100, min: 1 },
          { key: 'V', symbol: 'V', label: { en: 'Flow Velocity', hi: 'प्रवाह वेग' }, unit: 'm/s', defaultValue: 3.0, min: 0.1 },
          { key: 'D', symbol: 'D', label: { en: 'Pipe Diameter', hi: 'पाइप व्यास' }, unit: 'm', defaultValue: 0.2, min: 0.01 },
        ],
        solve: (v) => {
          const f = num(v, 'f', 0.025), L = num(v, 'L', 100), V = num(v, 'V', 3), D = num(v, 'D', 0.2);
          if (D <= 0) return { error: 'D must be > 0.' };
          const hf = (f * L * V * V) / (2 * 9.81 * D);
          return { value: hf, substituted: `${f} × ${L} × ${V}² / (2 × 9.81 × ${D}) = ${hf.toFixed(3)} m` };
        },
      },
    ],
  },

  'reynolds-boundary': {
    simId: 'reynolds-boundary',
    steps: [
      {
        title: { en: 'Reynolds Number (Inertia / Viscous Ratio)', hi: 'रेनॉल्ड्स संख्या (जड़त्व / श्यान बल अनुपात)' },
        equation: 'Re_x = ρ · U · x / μ = U · x / ν',
        note: {
          en: 'On a flat plate, transition occurs near Re_cr ≈ 5 × 10⁵; inside circular pipes, Re_cr ≈ 2000.',
          hi: 'समतल प्लेट पर संक्रमण Re_cr ≈ 5×10⁵ और पाइप में Re_cr ≈ 2000 पर होता है।',
        },
      },
      {
        title: { en: 'Blasius Laminar Boundary Layer Thickness', hi: 'ब्लेसियस स्तरीय सीमा परत मोटाई' },
        equation: 'δ(x) = 5.0 · x / √Re_x   |   δ* = δ / 3   |   θ ≈ 0.664 · x / √Re_x',
        note: {
          en: 'Boundary layer grows parabolically as δ ∝ √x in laminar flow, and as δ ∝ x^(4/5) in turbulent flow.',
          hi: 'स्तरीय प्रवाह में δ ∝ √x तथा विक्षुब्ध प्रवाह में δ ∝ x^(4/5) के अनुसार बढ़ती है।',
        },
      },
    ],
    solvers: [
      {
        id: 'Re',
        targetSymbol: 'Re',
        targetLabel: { en: 'Reynolds Number (Re)', hi: 'रेनॉल्ड्स संख्या (Re)' },
        unit: '',
        rearrangedFormula: 'Re = U · x / ν',
        inputs: [
          { key: 'U', symbol: 'U', label: { en: 'Free-Stream Vel', hi: 'मुक्त धारा वेग' }, unit: 'm/s', defaultValue: 5, min: 0.1 },
          { key: 'x', symbol: 'x', label: { en: 'Plate Distance', hi: 'दूरी x' }, unit: 'm', defaultValue: 0.8, min: 0.01 },
          { key: 'nu', symbol: 'ν', label: { en: 'Kinematic Visc', hi: 'गतिक श्यानता' }, unit: '×10⁻⁶ m²/s', defaultValue: 15, min: 0.5 },
        ],
        solve: (v) => {
          const U = num(v, 'U', 5), x = num(v, 'x', 0.8), nu = num(v, 'nu', 15) * 1e-6;
          if (nu <= 0) return { error: 'ν must be > 0.' };
          const Re = (U * x) / nu;
          return { value: Re, substituted: `${U} × ${x} / (${num(v, 'nu', 15)}×10⁻⁶) = ${Re.toFixed(0)}` };
        },
      },
    ],
  },

  // ===== ME-03: FLUID MACHINERY =====
  'pelton-turbine': {
    simId: 'pelton-turbine',
    steps: [
      {
        title: { en: 'Nozzle Jet Velocity from Net Head H', hi: 'शुद्ध शीर्ष H से नोजल जेट वेग' },
        equation: 'V₁ = C_v · √(2·g·H)   (C_v ≈ 0.98)',
        note: {
          en: 'All pressure energy converts to kinetic energy inside the spear-controlled nozzle before hitting the buckets.',
          hi: 'संपूर्ण दाब ऊर्जा नोजल में गतिज ऊर्जा में परिवर्तित हो जाती है।',
        },
      },
      {
        title: { en: 'Euler Momentum Equation on Split Buckets', hi: 'द्विभाजित बकेट पर ऑयलर संवेग समीकरण' },
        equation: 'P_h = ρ·Q·(V₁ − u)·(1 + k·cos φ)·u',
        note: {
          en: 'Deflection angle is 160°–165° (φ = 15°–20°) rather than 180° so exiting water does not strike the back of the next bucket.',
          hi: 'विक्षेपण कोण 180° की बजाय 165° रखा जाता है ताकि निकलता जल अगले बकेट के पीछे न टकराए।',
        },
      },
      {
        title: { en: 'Condition for Maximum Hydraulic Efficiency', hi: 'अधिकतम द्रवीय दक्षता की शर्त' },
        equation: 'dη_h / du = 0  ⇒  u_opt = V₁ / 2   |   η_h,max = (1 + k·cos φ) / 2',
        note: {
          en: 'Speed ratio φ_u = u / √(2gH) ≈ 0.43 to 0.48 in real Pelton installations.',
          hi: 'वास्तविक पेल्टन टरबाइन में चाल अनुपात u/√(2gH) ≈ 0.45 होता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'etaH',
        targetSymbol: 'η_h',
        targetLabel: { en: 'Hydraulic Efficiency', hi: 'द्रवीय दक्षता (η_h)' },
        unit: '%',
        rearrangedFormula: 'η_h = 2·(V₁ − u)·(1 + cos φ)·u / V₁²',
        inputs: [
          { key: 'H', symbol: 'H', label: { en: 'Net Head', hi: 'शुद्ध शीर्ष' }, unit: 'm', defaultValue: 250, min: 20 },
          { key: 'u', symbol: 'u', label: { en: 'Bucket Speed', hi: 'बकेट वेग' }, unit: 'm/s', defaultValue: 32, min: 1 },
          { key: 'phi', symbol: 'φ', label: { en: 'Exit Vane Angle', hi: 'निकास कोण φ' }, unit: '°', defaultValue: 15, min: 0, max: 60 },
        ],
        solve: (v) => {
          const H = num(v, 'H', 250), u = num(v, 'u', 32), phi = (num(v, 'phi', 15) * Math.PI) / 180;
          const V1 = 0.98 * Math.sqrt(2 * 9.81 * H);
          if (u >= V1) return { error: 'Bucket speed u must be less than jet velocity V₁.' };
          const eta = ((2 * (V1 - u) * (1 + Math.cos(phi)) * u) / (V1 * V1)) * 100;
          return { value: eta, substituted: `V₁=${V1.toFixed(1)} m/s ⇒ η_h = ${eta.toFixed(1)}%` };
        },
      },
    ],
  },

  'centrifugal-pump': {
    simId: 'centrifugal-pump',
    steps: [
      {
        title: { en: 'Euler Pump Head Equation (Radial Entry α₁ = 90°)', hi: 'ऑयलर पंप शीर्ष समीकरण (त्रिज्यीय प्रवेश)' },
        equation: 'H_e = (V_w2 · u₂) / g   where   V_w2 = u₂ − V_f2 · cot β₂',
        note: {
          en: 'Backward-curved blades (β₂ < 90°) give stable falling H–Q curves and non-overloading power.',
          hi: 'पश्च-वक्रित ब्लेड (β₂ < 90°) स्थिर H–Q वक्र और उच्च दक्षता देते हैं।',
        },
      },
      {
        title: { en: 'Pump Affinity Laws & Specific Speed', hi: 'पंप समरूपता नियम व विशिष्ट चाल' },
        equation: 'Q ∝ N   |   H ∝ N²   |   P ∝ N³   |   N_s = N·√Q / H^(3/4)',
        note: {
          en: 'Minimum starting speed requires centrifugal head (u₂² − u₁²)/(2g) ≥ H_m.',
          hi: 'न्यूनतम प्रारंभिक चाल हेतु (u₂² − u₁²)/(2g) ≥ H_m आवश्यक है।',
        },
      },
    ],
    solvers: [
      {
        id: 'Ns',
        targetSymbol: 'N_s',
        targetLabel: { en: 'Pump Specific Speed (N_s)', hi: 'पंप विशिष्ट चाल (N_s)' },
        unit: 'SI',
        rearrangedFormula: 'N_s = N · √Q / H^(3/4)',
        inputs: [
          { key: 'N', symbol: 'N', label: { en: 'Speed', hi: 'चाल' }, unit: 'RPM', defaultValue: 1450, min: 100 },
          { key: 'Q', symbol: 'Q', label: { en: 'Discharge', hi: 'विसर्जन' }, unit: 'm³/s', defaultValue: 0.06, min: 0.001 },
          { key: 'H', symbol: 'H', label: { en: 'Manometric Head', hi: 'मैनोमीट्रिक शीर्ष' }, unit: 'm', defaultValue: 25, min: 1 },
        ],
        solve: (v) => {
          const N = num(v, 'N', 1450), Q = num(v, 'Q', 0.06), H = num(v, 'H', 25);
          if (Q <= 0 || H <= 0) return { error: 'Q and H must be > 0.' };
          const Ns = (N * Math.sqrt(Q)) / Math.pow(H, 0.75);
          return { value: Ns, substituted: `${N} × √${Q} / ${H}^0.75 = ${Ns.toFixed(1)}` };
        },
      },
    ],
  },

  'francis-reaction': {
    simId: 'francis-reaction',
    steps: [
      {
        title: { en: 'Inward Radial Flow Reaction Work', hi: 'अंतर्मुखी त्रिज्यीय प्रतिक्रिया कार्य' },
        equation: 'W/m = V_w1·u₁ − V_w2·u₂ = V_w1·u₁   (for radial discharge β₂ = 90°)',
        note: {
          en: 'Radial discharge (V_w2 = 0) minimizes exit kinetic energy loss into the draft tube.',
          hi: 'त्रिज्यीय निकास (V_w2 = 0) ड्राफ्ट ट्यूब में गतिज ऊर्जा हानि न्यूनतम रखता है।',
        },
      },
      {
        title: { en: 'Degree of Reaction & Turbine Specific Speed', hi: 'प्रतिक्रिया की कोटि व विशिष्ट चाल' },
        equation: 'R = (Static Pressure Drop in Runner) / (Total Energy Drop)   |   N_s = N·√P / H^(5/4)',
        note: {
          en: 'Francis turbines cover medium heads (30–300 m) with specific speed N_s = 60–300.',
          hi: 'फ्रांसिस टरबाइन मध्यम शीर्ष (30–300 m) व N_s = 60–300 के लिए सर्वोत्तम हैं।',
        },
      },
    ],
    solvers: [
      {
        id: 'NsT',
        targetSymbol: 'N_s',
        targetLabel: { en: 'Turbine Specific Speed', hi: 'टरबाइन विशिष्ट चाल (N_s)' },
        unit: 'SI',
        rearrangedFormula: 'N_s = N · √P / H^(5/4)',
        inputs: [
          { key: 'N', symbol: 'N', label: { en: 'Runner Speed', hi: 'रनर चाल' }, unit: 'RPM', defaultValue: 600, min: 50 },
          { key: 'P', symbol: 'P', label: { en: 'Shaft Power', hi: 'शाफ्ट शक्ति' }, unit: 'kW', defaultValue: 1200, min: 1 },
          { key: 'H', symbol: 'H', label: { en: 'Net Head', hi: 'शुद्ध शीर्ष' }, unit: 'm', defaultValue: 80, min: 2 },
        ],
        solve: (v) => {
          const N = num(v, 'N', 600), P = num(v, 'P', 1200), H = num(v, 'H', 80);
          if (P <= 0 || H <= 0) return { error: 'P and H must be > 0.' };
          const Ns = (N * Math.sqrt(P)) / Math.pow(H, 1.25);
          return { value: Ns, substituted: `${N} × √${P} / ${H}^1.25 = ${Ns.toFixed(1)}` };
        },
      },
    ],
  },

  // ===== ME-04: HEAT TRANSFER =====
  'composite-conduction': {
    simId: 'composite-conduction',
    steps: [
      {
        title: { en: 'Fourier’s Law of 1-D Steady Conduction', hi: 'फूरियर का एक-विमीय ऊष्मा चालन नियम' },
        equation: 'q = −k · A · (dT / dx) = ΔT / (L / (k·A))',
        note: {
          en: 'Thermal resistance R_cond = L / (k·A) acts identically to electrical resistance R = ρL/A.',
          hi: 'तापीय प्रतिरोध R_cond = L/(k·A) विद्युत प्रतिरोध के बिल्कुल समतुल्य होता है।',
        },
      },
      {
        title: { en: 'Series Thermal Resistance Network', hi: 'श्रेणीक्रम तापीय प्रतिरोध परिपथ' },
        equation: 'R_total = L₁/(k₁A) + L₂/(k₂A) + 1/(h·A)   ⇒   q = (T_hot − T_cold) / R_total',
        note: {
          en: 'Interface temperature T_int = T_hot − q·R₁; steeper temperature slope occurs across the lower-k insulation layer!',
          hi: 'कम चालकता (k) वाली परत में तापमान प्रवणता (ढाल) सबसे अधिक तीक्ष्ण होती है।',
        },
      },
    ],
    solvers: [
      {
        id: 'qflux',
        targetSymbol: 'q″',
        targetLabel: { en: 'Heat Flux (q/A)', hi: 'ऊष्मा फ्लक्स (q″)' },
        unit: 'W/m²',
        rearrangedFormula: 'q″ = (T₁ − T₂) / (L₁/k₁ + L₂/k₂)',
        inputs: [
          { key: 'dT', symbol: 'ΔT', label: { en: 'Temp Difference', hi: 'तापांतर ΔT' }, unit: 'K', defaultValue: 180, min: 1 },
          { key: 'L1', symbol: 'L₁', label: { en: 'Wall 1 Thick', hi: 'परत 1 मोटाई' }, unit: 'm', defaultValue: 0.1, min: 0.005 },
          { key: 'k1', symbol: 'k₁', label: { en: 'Cond k₁', hi: 'चालकता k₁' }, unit: 'W/m·K', defaultValue: 40, min: 0.02 },
          { key: 'L2', symbol: 'L₂', label: { en: 'Wall 2 Thick', hi: 'परत 2 मोटाई' }, unit: 'm', defaultValue: 0.05, min: 0.005 },
          { key: 'k2', symbol: 'k₂', label: { en: 'Cond k₂', hi: 'चालकता k₂' }, unit: 'W/m·K', defaultValue: 0.5, min: 0.02 },
        ],
        solve: (v) => {
          const dT = num(v, 'dT', 180), L1 = num(v, 'L1', 0.1), k1 = num(v, 'k1', 40), L2 = num(v, 'L2', 0.05), k2 = num(v, 'k2', 0.5);
          if (k1 <= 0 || k2 <= 0) return { error: 'Conductivities must be > 0.' };
          const R = L1 / k1 + L2 / k2;
          const q = dT / R;
          return { value: q, substituted: `${dT} / (${(L1 / k1).toFixed(4)} + ${(L2 / k2).toFixed(4)}) = ${q.toFixed(1)} W/m²` };
        },
      },
    ],
  },

  'heat-exchanger-lmtd': {
    simId: 'heat-exchanger-lmtd',
    steps: [
      {
        title: { en: 'Energy Balance on Differential Area dA', hi: 'अल्पांश क्षेत्र dA पर ऊर्जा संतुलन' },
        equation: 'dQ = U · dA · (T_h − T_c) = −C_h·dT_h = ±C_c·dT_c',
        note: {
          en: 'Because fluid temperatures vary exponentially along the exchanger, simple arithmetic mean overestimates ΔT.',
          hi: 'द्रव तापमान चरघातांकीय रूप से बदलते हैं, इसलिए सरल औसत की जगह लघुगणकीय माध्य (LMTD) लेते हैं।',
        },
      },
      {
        title: { en: 'Log Mean Temperature Difference (LMTD)', hi: 'लघुगणकीय माध्य तापांतर (LMTD)' },
        equation: 'ΔT_lm = (θ₁ − θ₂) / ln(θ₁ / θ₂)   |   Q = U · A · ΔT_lm',
        note: {
          en: 'Counter-flow ALWAYS gives higher LMTD than parallel-flow for identical terminal temperatures (and allows T_c,out > T_h,out!).',
          hi: 'समान सिरों के ताप पर प्रति-प्रवाह (counter-flow) का LMTD सदैव समानांतर प्रवाह से अधिक होता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'lmtd',
        targetSymbol: 'ΔT_lm',
        targetLabel: { en: 'LMTD (ΔT_lm)', hi: 'LMTD मान' },
        unit: '°C',
        rearrangedFormula: 'ΔT_lm = (θ₁ − θ₂) / ln(θ₁ / θ₂)',
        inputs: [
          { key: 't1', symbol: 'θ₁', label: { en: 'End 1 Temp Diff', hi: 'सिरा 1 तापांतर' }, unit: '°C', defaultValue: 60, min: 0.5 },
          { key: 't2', symbol: 'θ₂', label: { en: 'End 2 Temp Diff', hi: 'सिरा 2 तापांतर' }, unit: '°C', defaultValue: 20, min: 0.5 },
        ],
        solve: (v) => {
          const t1 = num(v, 't1', 60), t2 = num(v, 't2', 20);
          if (t1 <= 0 || t2 <= 0) return { error: 'θ₁ and θ₂ must be strictly positive.' };
          const lmtd = Math.abs(t1 - t2) < 1e-4 ? t1 : (t1 - t2) / Math.log(t1 / t2);
          return { value: lmtd, substituted: `(${t1} − ${t2}) / ln(${t1}/${t2}) = ${lmtd.toFixed(2)} °C` };
        },
      },
    ],
  },

  'radiation-stefan': {
    simId: 'radiation-stefan',
    steps: [
      {
        title: { en: 'Stefan–Boltzmann 4th-Power Radiation Law', hi: 'स्टीफन-बोल्ट्ज़मान चतुर्थ घात नियम' },
        equation: 'E_b = σ · T⁴   (σ = 5.67 × 10⁻⁸ W/m²·K⁴)   |   E = ε · σ · T⁴',
        note: {
          en: 'Doubling absolute temperature T increases emissive power by 2⁴ = 16 times!',
          hi: 'परम ताप T दोगुना करने पर उत्सर्जन शक्ति 2⁴ = 16 गुना बढ़ जाती है!',
        },
      },
      {
        title: { en: 'Net Exchange & Radiation Shields', hi: 'शुद्ध विकिरण विनिमय व विकिरण ढाल' },
        equation: 'Q_12 = ε_eff · σ · A · (T₁⁴ − T₂⁴)   |   With N identical shields: Q_N = Q₀ / (N + 1)',
        note: {
          en: 'Wien’s displacement law λ_max · T = 2898 μm·K shifts peak emission toward shorter wavelengths at higher T.',
          hi: 'वीन के नियम λ_max·T = 2898 μm·K के अनुसार ताप बढ़ने पर λ_max घटती है।',
        },
      },
    ],
    solvers: [
      {
        id: 'qrad',
        targetSymbol: 'q_rad',
        targetLabel: { en: 'Net Radiation Flux', hi: 'शुद्ध विकिरण फ्लक्स' },
        unit: 'kW/m²',
        rearrangedFormula: 'q″ = ε · σ · (T₁⁴ − T₂⁴)',
        inputs: [
          { key: 'eps', symbol: 'ε', label: { en: 'Emissivity', hi: 'उत्सर्जकता' }, unit: '', defaultValue: 0.85, min: 0.05, max: 1 },
          { key: 'T1', symbol: 'T₁', label: { en: 'Hot Surface', hi: 'गर्म सतह ताप' }, unit: 'K', defaultValue: 900, min: 200 },
          { key: 'T2', symbol: 'T₂', label: { en: 'Ambient Temp', hi: 'परिवेश ताप' }, unit: 'K', defaultValue: 300, min: 50 },
        ],
        solve: (v) => {
          const eps = num(v, 'eps', 0.85), T1 = num(v, 'T1', 900), T2 = num(v, 'T2', 300);
          const q = (eps * 5.67e-8 * (Math.pow(T1, 4) - Math.pow(T2, 4))) / 1000;
          return { value: q, substituted: `${eps} × 5.67×10⁻⁸ × (${T1}⁴ − ${T2}⁴) = ${q.toFixed(2)} kW/m²` };
        },
      },
    ],
  },

  // ===== ME-05: IC ENGINES & RAC =====
  'otto-diesel-cycle': {
    simId: 'otto-diesel-cycle',
    steps: [
      {
        title: { en: 'Isentropic Compression (1 → 2)', hi: 'समएन्ट्रॉपी संपीड़न (1 → 2)' },
        equation: 'r = V₁ / V₂   ⇒   T₂ = T₁ · r^(γ−1)   and   P₂ = P₁ · r^γ',
        note: {
          en: 'Compression ratio r is 8–11 in SI (Otto) petrol engines and 14–22 in CI (Diesel) engines.',
          hi: 'संपीड़न अनुपात r पेट्रोल (ऑटो) इंजन में 8–11 और डीजल इंजन में 14–22 होता है।',
        },
      },
      {
        title: { en: 'Air-Standard Otto Thermal Efficiency', hi: 'वायु-मानक ऑटो चक्र तापीय दक्षता' },
        equation: 'η_Otto = 1 − 1 / r^(γ−1)',
        note: {
          en: 'Otto efficiency depends ONLY on compression ratio r and specific heat ratio γ (1.4 for air).',
          hi: 'ऑटो दक्षता केवल संपीड़न अनुपात r और γ पर निर्भर करती है।',
        },
      },
      {
        title: { en: 'Air-Standard Diesel Efficiency with Cut-off Ratio ρ', hi: 'कट-ऑफ अनुपात ρ के साथ डीजल दक्षता' },
        equation: 'η_Diesel = 1 − [1 / r^(γ−1)] · [(ρ^γ − 1) / (γ·(ρ − 1))]',
        note: {
          en: 'For the SAME compression ratio r, η_Otto > η_Dual > η_Diesel. For SAME peak P & T, η_Diesel > η_Dual > η_Otto!',
          hi: 'समान r पर η_Otto > η_Dual > η_Diesel; परंतु समान अधिकतम P व T पर η_Diesel > η_Dual > η_Otto!',
        },
      },
    ],
    solvers: [
      {
        id: 'etaOtto',
        targetSymbol: 'η_Otto',
        targetLabel: { en: 'Otto Efficiency', hi: 'ऑटो दक्षता (η_Otto)' },
        unit: '%',
        rearrangedFormula: 'η_Otto = (1 − 1 / r^(γ−1)) × 100%',
        inputs: [
          { key: 'r', symbol: 'r', label: { en: 'Compression Ratio', hi: 'संपीड़न अनुपात' }, unit: '', defaultValue: 9, min: 2, max: 24 },
          { key: 'gamma', symbol: 'γ', label: { en: 'Cp/Cv Ratio', hi: 'γ अनुपात' }, unit: '', defaultValue: 1.4, min: 1.1, max: 1.67 },
        ],
        solve: (v) => {
          const r = num(v, 'r', 9), g = num(v, 'gamma', 1.4);
          if (r <= 1) return { error: 'Compression ratio r must be > 1.' };
          const eta = (1 - 1 / Math.pow(r, g - 1)) * 100;
          return { value: eta, substituted: `(1 − 1 / ${r}^${(g - 1).toFixed(2)}) × 100 = ${eta.toFixed(2)}%` };
        },
      },
      {
        id: 'etaDiesel',
        targetSymbol: 'η_Diesel',
        targetLabel: { en: 'Diesel Efficiency', hi: 'डीजल दक्षता (η_Diesel)' },
        unit: '%',
        rearrangedFormula: 'η_D = 1 − (1/r^(γ−1))·[(ρ^γ − 1)/(γ(ρ − 1))]',
        inputs: [
          { key: 'r', symbol: 'r', label: { en: 'Compression Ratio', hi: 'संपीड़न अनुपात' }, unit: '', defaultValue: 18, min: 4, max: 25 },
          { key: 'rho', symbol: 'ρ', label: { en: 'Cut-off Ratio', hi: 'कट-ऑफ अनुपात' }, unit: '', defaultValue: 2.0, min: 1.05, max: 5 },
          { key: 'gamma', symbol: 'γ', label: { en: 'γ', hi: 'γ' }, unit: '', defaultValue: 1.4, min: 1.1, max: 1.67 },
        ],
        solve: (v) => {
          const r = num(v, 'r', 18), rho = num(v, 'rho', 2), g = num(v, 'gamma', 1.4);
          if (r <= 1 || rho <= 1) return { error: 'r and ρ must be > 1.' };
          const eta = (1 - (1 / Math.pow(r, g - 1)) * ((Math.pow(rho, g) - 1) / (g * (rho - 1)))) * 100;
          return { value: eta, substituted: `r=${r}, ρ=${rho} ⇒ η_Diesel = ${eta.toFixed(2)}%` };
        },
      },
    ],
  },

  'vcr-refrigeration': {
    simId: 'vcr-refrigeration',
    steps: [
      {
        title: { en: 'Four-Stage Vapor Compression Cycle', hi: 'वाष्प संपीड़न प्रशीतन (VCR) के चार चरण' },
        equation: '1→2 Isentropic Comp | 2→3 Isobaric Cond | 3→4 Isenthalpic Throttling (h₃=h₄) | 4→1 Evap',
        note: {
          en: 'Throttling in the capillary/expansion valve is irreversible and constant-enthalpy (h₃ = h₄).',
          hi: 'प्रसार वाल्व में थ्रॉटलिंग अनउत्क्रमणीय व नियत एन्थैल्पी (h₃ = h₄) प्रक्रम है।',
        },
      },
      {
        title: { en: 'COP & Refrigeration Tonnage (TR)', hi: 'COP व प्रशीतन क्षमता (TR)' },
        equation: 'COP = (h₁ − h₄) / (h₂ − h₁)   |   1 TR = 3.517 kW = 211 kJ/min',
        note: {
          en: 'Subcooling liquid before expansion increases RE (h₁−h₄) without increasing compressor work (h₂−h₁), raising COP!',
          hi: 'प्रसार से पहले उप-शीतलन (subcooling) बिना संपीडक कार्य बढ़ाए COP को बढ़ाता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'cop',
        targetSymbol: 'COP',
        targetLabel: { en: 'Refrigeration COP', hi: 'प्रशीतन COP' },
        unit: '',
        rearrangedFormula: 'COP = (h₁ − h₄) / (h₂ − h₁)',
        inputs: [
          { key: 'h1', symbol: 'h₁', label: { en: 'Evap Exit h₁', hi: 'वाष्पक निकास h₁' }, unit: 'kJ/kg', defaultValue: 390, min: 100 },
          { key: 'h2', symbol: 'h₂', label: { en: 'Comp Exit h₂', hi: 'संपीडक निकास h₂' }, unit: 'kJ/kg', defaultValue: 435, min: 120 },
          { key: 'h4', symbol: 'h₄', label: { en: 'Evap Inlet h₄', hi: 'वाष्पक प्रवेश h₄' }, unit: 'kJ/kg', defaultValue: 245, min: 50 },
        ],
        solve: (v) => {
          const h1 = num(v, 'h1', 390), h2 = num(v, 'h2', 435), h4 = num(v, 'h4', 245);
          if (h2 <= h1) return { error: 'h₂ must be greater than h₁.' };
          const cop = (h1 - h4) / (h2 - h1);
          return { value: cop, substituted: `(${h1} − ${h4}) / (${h2} − ${h1}) = ${cop.toFixed(2)}` };
        },
      },
    ],
  },

  'psychrometry-ac': {
    simId: 'psychrometry-ac',
    steps: [
      {
        title: { en: 'Specific Humidity & Relative Humidity', hi: 'विशिष्ट आर्द्रता व सापेक्ष आर्द्रता' },
        equation: 'ω = 0.622 · p_v / (P_atm − p_v)   |   φ = p_v / p_vs',
        note: {
          en: 'Sensible heating/cooling moves horizontally on the psychrometric chart (constant ω).',
          hi: 'संवेदी तापन/शीतलन में विशिष्ट आर्द्रता ω नियत रहती है (क्षैतिज रेखा)।',
        },
      },
      {
        title: { en: 'Moist Air Enthalpy & Sensible Heat Factor', hi: 'आर्द्र वायु एन्थैल्पी व SHF' },
        equation: 'h = 1.005·T_db + ω·(2501 + 1.88·T_db)   |   SHF = Q_s / (Q_s + Q_L)',
        note: {
          en: 'At 100% RH (saturation curve), Dry Bulb = Wet Bulb = Dew Point temperature.',
          hi: '100% सापेक्ष आर्द्रता पर DBT = WBT = ओसांक (DPT) होता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'omega',
        targetSymbol: 'ω',
        targetLabel: { en: 'Specific Humidity (ω)', hi: 'विशिष्ट आर्द्रता (ω)' },
        unit: 'g/kg',
        rearrangedFormula: 'ω = 622 · p_v / (P_atm − p_v)',
        inputs: [
          { key: 'pv', symbol: 'p_v', label: { en: 'Vapor Pressure', hi: 'वाष्प दाब p_v' }, unit: 'kPa', defaultValue: 2.1, min: 0.1 },
          { key: 'Patm', symbol: 'P_atm', label: { en: 'Barometric Press', hi: 'वायुमंडलीय दाब' }, unit: 'kPa', defaultValue: 101.325, min: 50 },
        ],
        solve: (v) => {
          const pv = num(v, 'pv', 2.1), Patm = num(v, 'Patm', 101.325);
          if (pv >= Patm) return { error: 'p_v must be less than P_atm.' };
          const w = (622 * pv) / (Patm - pv);
          return { value: w, substituted: `622 × ${pv} / (${Patm} − ${pv}) = ${w.toFixed(2)} g/kg` };
        },
      },
    ],
  },

  // ===== ME-06: ENGINEERING MECHANICS =====
  'belt-drive-friction': {
    simId: 'belt-drive-friction',
    steps: [
      {
        title: { en: 'Equilibrium of Belt Element dθ', hi: 'बेल्ट अल्पांश dθ का संतुलन' },
        equation: 'dT = μ · dN   and   dN = T · dθ   ⇒   dT / T = μ · dθ',
        note: {
          en: 'Integrating from slack side T₂ to tight side T₁ across wrap angle θ gives the capstan equation.',
          hi: 'ढीले सिरे T₂ से कसे सिरे T₁ तक संपर्क कोण θ पर समाकलन करने से कैप्स्टन समीकरण मिलता है।',
        },
      },
      {
        title: { en: 'Belt Tension Ratio & Max Power Condition', hi: 'बेल्ट तनाव अनुपात व अधिकतम शक्ति शर्त' },
        equation: '(T₁ − T_c) / (T₂ − T_c) = e^(μ·θ)   |   P = (T₁ − T₂)·v   |   T_c = m·v²',
        note: {
          en: 'Maximum power occurs when centrifugal tension T_c = T_max / 3, giving v_opt = √(T_max / (3m))!',
          hi: 'अधिकतम शक्ति तब मिलती है जब अपकेंद्रीय तनाव T_c = T_max / 3 हो!',
        },
      },
    ],
    solvers: [
      {
        id: 'power',
        targetSymbol: 'P',
        targetLabel: { en: 'Power Transmitted (P)', hi: 'संचारित शक्ति (P)' },
        unit: 'kW',
        rearrangedFormula: 'P = T₁·(1 − e^(−μθ))·v / 1000',
        inputs: [
          { key: 'T1', symbol: 'T₁', label: { en: 'Tight Tension', hi: 'कसा तनाव T₁' }, unit: 'N', defaultValue: 1800, min: 10 },
          { key: 'mu', symbol: 'μ', label: { en: 'Friction Coeff', hi: 'घर्षण गुणांक' }, unit: '', defaultValue: 0.3, min: 0.05 },
          { key: 'theta', symbol: 'θ', label: { en: 'Lap Angle', hi: 'संपर्क कोण' }, unit: '°', defaultValue: 165, min: 30, max: 300 },
          { key: 'v', symbol: 'v', label: { en: 'Belt Speed', hi: 'बेल्ट चाल' }, unit: 'm/s', defaultValue: 15, min: 1 },
        ],
        solve: (v) => {
          const T1 = num(v, 'T1', 1800), mu = num(v, 'mu', 0.3), th = (num(v, 'theta', 165) * Math.PI) / 180, spd = num(v, 'v', 15);
          const T2 = T1 / Math.exp(mu * th);
          const P = ((T1 - T2) * spd) / 1000;
          return { value: P, substituted: `T₂=${T2.toFixed(0)} N ⇒ P = (${T1}−${T2.toFixed(0)})×${spd}/1000 = ${P.toFixed(2)} kW` };
        },
      },
    ],
  },

  'truss-equilibrium': {
    simId: 'truss-equilibrium',
    steps: [
      {
        title: { en: 'Global Equilibrium & Determinacy Check', hi: 'संपूर्ण संतुलन व स्थैतिक निर्धार्यता' },
        equation: 'ΣF_x = 0,  ΣF_y = 0,  ΣM = 0   |   Determinate Truss: m = 2j − 3',
        note: {
          en: 'Pin-jointed truss members carry ONLY pure axial tension or compression (two-force members).',
          hi: 'पिन-जोड़ ट्रस के अवयव केवल शुद्ध अक्षीय तनाव या संपीड़न सहन करते हैं।',
        },
      },
      {
        title: { en: 'Method of Joints (Lami’s Theorem)', hi: 'जोड़ विधि (लामी का प्रमेय)' },
        equation: 'F_AB = −R_A / sin(θ)  (Compression)   |   F_AC = R_A / tan(θ)  (Tension)',
        note: {
          en: 'Lower truss angle θ dramatically increases axial forces in both chords (1/sin θ)!',
          hi: 'ट्रस कोण θ कम करने पर अवयवों में अक्षीय बल (1/sin θ) तेजी से बढ़ता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'Fab',
        targetSymbol: 'F_AB',
        targetLabel: { en: 'Rafter Force (F_AB)', hi: 'अवयव बल (F_AB)' },
        unit: 'kN',
        rearrangedFormula: 'F_AB = (W / 2) / sin(θ)',
        inputs: [
          { key: 'W', symbol: 'W', label: { en: 'Apex Load', hi: 'शीर्ष भार W' }, unit: 'kN', defaultValue: 40, min: 1 },
          { key: 'theta', symbol: 'θ', label: { en: 'Truss Angle', hi: 'कोण θ' }, unit: '°', defaultValue: 45, min: 10, max: 80 },
        ],
        solve: (v) => {
          const W = num(v, 'W', 40), th = (num(v, 'theta', 45) * Math.PI) / 180;
          const F = W / (2 * Math.sin(th));
          return { value: F, substituted: `(${W}/2) / sin(${num(v, 'theta', 45)}°) = ${F.toFixed(2)} kN (Comp)` };
        },
      },
    ],
  },

  'flywheel-energy': {
    simId: 'flywheel-energy',
    steps: [
      {
        title: { en: 'Maximum Fluctuation of Energy ΔE', hi: 'ऊर्जा का अधिकतम उतार-चढ़ाव ΔE' },
        equation: 'ΔE = E_max − E_min = ½·I·(ω_max² − ω_min²) = I · ω_mean² · C_s',
        note: {
          en: 'Coefficient of fluctuation of speed C_s = (ω_max − ω_min) / ω_mean = (N_max − N_min) / N_mean.',
          hi: 'चाल उतार-चढ़ाव गुणांक C_s = (ω_max − ω_min) / ω_mean होता है।',
        },
      },
      {
        title: { en: 'Required Moment of Inertia I', hi: 'आवश्यक जड़त्व आघूर्ण I' },
        equation: 'I = m · k² = ΔE / (ω_mean² · C_s)',
        note: {
          en: 'A flywheel regulates cyclic speed variation within ONE cycle; a governor regulates mean speed across load changes!',
          hi: 'फ्लाईव्हील एक चक्र के भीतर चाल नियंत्रित करता है, जबकि गवर्नर लोड बदलने पर औसत चाल नियंत्रित करता है!',
        },
      },
    ],
    solvers: [
      {
        id: 'Ireq',
        targetSymbol: 'I',
        targetLabel: { en: 'Flywheel Inertia (I)', hi: 'फ्लाईव्हील जड़त्व आघूर्ण (I)' },
        unit: 'kg·m²',
        rearrangedFormula: 'I = ΔE / (ω² · C_s)',
        inputs: [
          { key: 'dE', symbol: 'ΔE', label: { en: 'Energy Fluct.', hi: 'ऊर्जा उतार-चढ़ाव' }, unit: 'J', defaultValue: 4000, min: 10 },
          { key: 'N', symbol: 'N', label: { en: 'Mean Speed', hi: 'औसत चाल' }, unit: 'RPM', defaultValue: 300, min: 10 },
          { key: 'Cs', symbol: 'C_s', label: { en: 'Speed Coeff C_s', hi: 'गुणांक C_s' }, unit: '', defaultValue: 0.02, min: 0.001, max: 0.2 },
        ],
        solve: (v) => {
          const dE = num(v, 'dE', 4000), N = num(v, 'N', 300), Cs = num(v, 'Cs', 0.02);
          const w = (2 * Math.PI * N) / 60;
          const I = dE / (w * w * Cs);
          return { value: I, substituted: `${dE} / (${w.toFixed(1)}² × ${Cs}) = ${I.toFixed(2)} kg·m²` };
        },
      },
    ],
  },

  // ===== ME-07: STRENGTH OF MATERIALS =====
  'beam-sfd-bmd': {
    simId: 'beam-sfd-bmd',
    steps: [
      {
        title: { en: 'Differential Load–Shear–Moment Relations', hi: 'भार–अपरूपण–बंकन आघूर्ण अवकल संबंध' },
        equation: 'dV / dx = −w(x)   and   dM / dx = V(x)',
        note: {
          en: 'Maximum bending moment ALWAYS occurs where Shear Force V(x) crosses zero (or changes sign)!',
          hi: 'अधिकतम बंकन आघूर्ण सदैव उसी बिंदु पर होता है जहाँ अपरूपण बल V(x) शून्य होता है।',
        },
      },
      {
        title: { en: 'Euler–Bernoulli Flexure Equation', hi: 'ऑयलर-बर्नौली बंकन समीकरण' },
        equation: 'M / I = σ_b / y = E / R   ⇒   σ_max = M_max / Z',
        note: {
          en: 'Section modulus Z = I / y_max = b·d²/6 for a rectangle; I-beams maximize Z for minimum weight.',
          hi: 'आयताकार खंड के लिए परिच्छेद मापांक Z = b·d²/6 होता है।',
        },
      },
      {
        title: { en: 'Standard Max Deflection Formulas', hi: 'मानक अधिकतम विक्षेप सूत्र' },
        equation: 'SSB Center Load: δ = P·L³/(48·EI)   |   SSB UDL: δ = 5·w·L⁴/(384·EI)   |   Cantilever Tip: P·L³/(3·EI)',
        note: {
          en: 'Note that deflection scales with L³ (point load) or L⁴ (UDL) — doubling beam span multiplies deflection 8× to 16×!',
          hi: 'बीम की लंबाई दोगुनी करने पर विक्षेप 8 से 16 गुना बढ़ जाता है!',
        },
      },
    ],
    solvers: [
      {
        id: 'sigmaB',
        targetSymbol: 'σ_max',
        targetLabel: { en: 'Max Bending Stress', hi: 'अधिकतम बंकन प्रतिबल' },
        unit: 'MPa',
        rearrangedFormula: 'σ_max = (P·L/4) / (b·d²/6)',
        inputs: [
          { key: 'P', symbol: 'P', label: { en: 'Center Load', hi: 'मध्य भार P' }, unit: 'kN', defaultValue: 20, min: 1 },
          { key: 'L', symbol: 'L', label: { en: 'Span Length', hi: 'स्पैन लंबाई' }, unit: 'm', defaultValue: 4, min: 0.5 },
          { key: 'b', symbol: 'b', label: { en: 'Beam Width', hi: 'चौड़ाई b' }, unit: 'mm', defaultValue: 100, min: 10 },
          { key: 'd', symbol: 'd', label: { en: 'Beam Depth', hi: 'गहराई d' }, unit: 'mm', defaultValue: 200, min: 10 },
        ],
        solve: (v) => {
          const P = num(v, 'P', 20) * 1000, L = num(v, 'L', 4) * 1000, b = num(v, 'b', 100), d = num(v, 'd', 200);
          const M = (P * L) / 4; // N·mm
          const Z = (b * d * d) / 6; // mm³
          const sig = M / Z; // MPa
          return { value: sig, substituted: `M=${(M / 1e6).toFixed(1)} kN·m, Z=${(Z / 1e3).toFixed(0)} cm³ ⇒ σ = ${sig.toFixed(2)} MPa` };
        },
      },
    ],
  },

  'mohrs-circle': {
    simId: 'mohrs-circle',
    steps: [
      {
        title: { en: 'Plane Stress Transformation at Angle θ', hi: 'कोण θ पर समतल प्रतिबल रूपांतरण' },
        equation: 'σ_n = (σ_x+σ_y)/2 + [(σ_x−σ_y)/2]·cos 2θ + τ_xy·sin 2θ',
        note: {
          en: 'An angle θ on the physical element rotates by 2θ on Mohr’s circle!',
          hi: 'भौतिक तत्व पर कोण θ, मोहर वृत्त पर 2θ कोण से घूमता है!',
        },
      },
      {
        title: { en: 'Center C, Radius R & Principal Stresses', hi: 'केंद्र C, त्रिज्या R व मुख्य प्रतिबल' },
        equation: 'C = (σ_x + σ_y)/2   |   R = τ_max = √[((σ_x − σ_y)/2)² + τ_xy²]   |   σ₁,₂ = C ± R',
        note: {
          en: 'On principal planes, shear stress is strictly zero (τ = 0) and tan(2θ_p) = 2·τ_xy / (σ_x − σ_y).',
          hi: 'मुख्य तलों पर अपरूपण प्रतिबल शून्य होता है और tan(2θ_p) = 2τ_xy / (σ_x − σ_y)।',
        },
      },
    ],
    solvers: [
      {
        id: 'sigma1',
        targetSymbol: 'σ₁',
        targetLabel: { en: 'Major Principal Stress (σ₁)', hi: 'मुख्य प्रतिबल (σ₁)' },
        unit: 'MPa',
        rearrangedFormula: 'σ₁ = (σ_x + σ_y)/2 + √[((σ_x − σ_y)/2)² + τ_xy²]',
        inputs: [
          { key: 'sx', symbol: 'σ_x', label: { en: 'Normal X', hi: 'अभिलंब σ_x' }, unit: 'MPa', defaultValue: 100 },
          { key: 'sy', symbol: 'σ_y', label: { en: 'Normal Y', hi: 'अभिलंब σ_y' }, unit: 'MPa', defaultValue: 20 },
          { key: 'txy', symbol: 'τ_xy', label: { en: 'Shear Stress', hi: 'अपरूपण τ_xy' }, unit: 'MPa', defaultValue: 30 },
        ],
        solve: (v) => {
          const sx = num(v, 'sx', 100), sy = num(v, 'sy', 20), txy = num(v, 'txy', 30);
          const C = (sx + sy) / 2;
          const R = Math.hypot((sx - sy) / 2, txy);
          const s1 = C + R;
          return { value: s1, substituted: `C=${C.toFixed(1)}, R=τ_max=${R.toFixed(1)} ⇒ σ₁ = ${s1.toFixed(2)} MPa, σ₂ = ${(C - R).toFixed(2)} MPa` };
        },
      },
    ],
  },

  'shaft-torsion': {
    simId: 'shaft-torsion',
    steps: [
      {
        title: { en: 'Torsion Equation for Circular Shafts', hi: 'वृत्ताकार शाफ्ट का मरोड़ समीकरण' },
        equation: 'T / J = τ / r = G · θ / L',
        note: {
          en: 'Polar moment of inertia J = π·d⁴/32 (solid) or π·(D⁴ − d⁴)/32 (hollow).',
          hi: 'ध्रुवीय जड़त्व आघूर्ण J = πd⁴/32 (ठोस) व π(D⁴−d⁴)/32 (खोखली शाफ्ट)।',
        },
      },
      {
        title: { en: 'Max Shear Stress & Transmitted Power', hi: 'अधिकतम अपरूपण प्रतिबल व शक्ति' },
        equation: 'τ_max = 16·T / (π·d³)   |   P = 2π·N·T / 60',
        note: {
          en: 'For identical weight and material, a hollow shaft has larger outer diameter and higher polar modulus Z_p, hence higher torque capacity!',
          hi: 'समान भार हेतु खोखली शाफ्ट की मरोड़ क्षमता ठोस शाफ्ट से अधिक होती है।',
        },
      },
    ],
    solvers: [
      {
        id: 'tauMax',
        targetSymbol: 'τ_max',
        targetLabel: { en: 'Max Shear Stress (Solid)', hi: 'अधिकतम अपरूपण प्रतिबल' },
        unit: 'MPa',
        rearrangedFormula: 'τ_max = 16 · T / (π · d³)',
        inputs: [
          { key: 'T', symbol: 'T', label: { en: 'Torque', hi: 'बल-आघूर्ण T' }, unit: 'N·m', defaultValue: 1200, min: 1 },
          { key: 'd', symbol: 'd', label: { en: 'Shaft Diameter', hi: 'शाफ्ट व्यास d' }, unit: 'mm', defaultValue: 50, min: 5 },
        ],
        solve: (v) => {
          const T = num(v, 'T', 1200) * 1000, d = num(v, 'd', 50);
          if (d <= 0) return { error: 'd must be > 0.' };
          const tau = (16 * T) / (Math.PI * Math.pow(d, 3));
          return { value: tau, substituted: `16 × ${T} / (π × ${d}³) = ${tau.toFixed(2)} MPa` };
        },
      },
    ],
  },

  'euler-buckling': {
    simId: 'euler-buckling',
    steps: [
      {
        title: { en: 'Differential Equation of Deflected Column', hi: 'बकलिंग स्तंभ का अवकल समीकरण' },
        equation: 'E·I · (d²y / dx²) + P · y = 0   ⇒   y = A·cos(kx) + B·sin(kx),  k = √(P/EI)',
        note: {
          en: 'Boundary condition y(L) = 0 for pinned-pinned ends gives k·L = π.',
          hi: 'दोनों सिरों पर पिन होने पर y(L) = 0 से k·L = π मिलता है।',
        },
      },
      {
        title: { en: 'Euler Crippling Load & End Conditions', hi: 'ऑयलर क्रांतिक भार व सिरा स्थितियाँ' },
        equation: 'P_cr = π² · E · I_min / L_e²',
        note: {
          en: 'Effective length L_e: Both hinged = L, Both fixed = L/2 (4× load!), Fixed-Free = 2L (¼ load!), Fixed-Hinged = L/√2 (2× load).',
          hi: 'प्रभावी लंबाई L_e: दोनों पिन = L, दोनों स्थिर = L/2 (4× भार), एक सिरा मुक्त = 2L (¼ भार)।',
        },
      },
    ],
    solvers: [
      {
        id: 'Pcr',
        targetSymbol: 'P_cr',
        targetLabel: { en: 'Euler Buckling Load', hi: 'ऑयलर क्रांतिक भार (P_cr)' },
        unit: 'kN',
        rearrangedFormula: 'P_cr = π² · E · I / L_e²',
        inputs: [
          { key: 'E', symbol: 'E', label: { en: 'Young’s Mod', hi: 'यंग मापांक' }, unit: 'GPa', defaultValue: 200, min: 10 },
          { key: 'I', symbol: 'I', label: { en: 'Min Inertia I', hi: 'न्यूनतम I' }, unit: '×10⁶ mm⁴', defaultValue: 2.5, min: 0.05 },
          { key: 'Le', symbol: 'L_e', label: { en: 'Effective Length', hi: 'प्रभावी लंबाई' }, unit: 'm', defaultValue: 3.0, min: 0.2 },
        ],
        solve: (v) => {
          const E = num(v, 'E', 200) * 1e9, I = num(v, 'I', 2.5) * 1e-6, Le = num(v, 'Le', 3);
          const P = (Math.PI * Math.PI * E * I) / (Le * Le) / 1000;
          return { value: P, substituted: `π² × ${num(v, 'E', 200)}GPa × ${num(v, 'I', 2.5)}×10⁻⁶ / ${Le}² = ${P.toFixed(1)} kN` };
        },
      },
    ],
  },

  // ===== ME-08: MACHINE DESIGN =====
  'pressure-vessel': {
    simId: 'pressure-vessel',
    steps: [
      {
        title: { en: 'Thin Cylinder Condition (d / t > 20)', hi: 'पतले बेलन की शर्त (d / t > 20)' },
        equation: 'σ_h = p · d / (2·t)   (Hoop)   |   σ_l = p · d / (4·t)   (Longitudinal)',
        note: {
          en: 'Hoop stress σ_h is ALWAYS twice the longitudinal stress σ_l, so cylindrical boilers split along a longitudinal seam first!',
          hi: 'परिधीय प्रतिबल σ_h सदैव अनुदैर्ध्य प्रतिबल σ_l का दोगुना होता है।',
        },
      },
      {
        title: { en: 'Volumetric Strain & Thin Sphere', hi: 'आयतन विकृति व पतला गोला' },
        equation: 'ε_v = 2ε_h + ε_l = [p·d / (4·t·E)] · (5 − 4ν)   |   Sphere: σ = p·d / (4·t)',
        note: {
          en: 'Maximum in-plane shear stress is (σ_h − σ_l)/2 = pd/(8t), whereas absolute 3D max shear is (σ_h − 0)/2 = pd/(4t)!',
          hi: '3D निरपेक्ष अधिकतम अपरूपण प्रतिबल pd/(4t) होता है (GATE का प्रिय प्रश्न!)।',
        },
      },
    ],
    solvers: [
      {
        id: 'sigmaH',
        targetSymbol: 'σ_h',
        targetLabel: { en: 'Hoop Stress (σ_h)', hi: 'परिधीय प्रतिबल (σ_h)' },
        unit: 'MPa',
        rearrangedFormula: 'σ_h = p · d / (2 · t)',
        inputs: [
          { key: 'p', symbol: 'p', label: { en: 'Internal Pressure', hi: 'आंतरिक दाब' }, unit: 'MPa', defaultValue: 3.0, min: 0.1 },
          { key: 'd', symbol: 'd', label: { en: 'Inner Diameter', hi: 'आंतरिक व्यास' }, unit: 'mm', defaultValue: 800, min: 20 },
          { key: 't', symbol: 't', label: { en: 'Wall Thickness', hi: 'दीवार मोटाई' }, unit: 'mm', defaultValue: 12, min: 1 },
        ],
        solve: (v) => {
          const p = num(v, 'p', 3), d = num(v, 'd', 800), t = num(v, 't', 12);
          if (t <= 0) return { error: 't must be > 0.' };
          const sh = (p * d) / (2 * t);
          return { value: sh, substituted: `${p} × ${d} / (2 × ${t}) = ${sh.toFixed(1)} MPa  (σ_l = ${(sh / 2).toFixed(1)} MPa)` };
        },
      },
    ],
  },

  'helical-spring': {
    simId: 'helical-spring',
    steps: [
      {
        title: { en: 'Torsional Shear + Wahl Stress Factor K_w', hi: 'मरोड़ अपरूपण व वाहल गुणांक K_w' },
        equation: 'τ_max = K_w · 8·F·D / (π·d³)   |   K_w = (4C − 1)/(4C − 4) + 0.615/C   (C = D/d)',
        note: {
          en: 'Wahl factor accounts for BOTH direct shear stress AND wire inner-coil curvature stress concentration.',
          hi: 'वाहल गुणांक प्रत्यक्ष अपरूपण तथा तार की भीतरी वक्रता दोनों का प्रभाव शामिल करता है।',
        },
      },
      {
        title: { en: 'Axial Deflection & Spring Stiffness k', hi: 'अक्षीय विक्षेप व स्प्रिंग कठोरता k' },
        equation: 'δ = 8·F·D³·n / (G·d⁴)   ⇒   k = F / δ = G·d⁴ / (8·D³·n)',
        note: {
          en: 'Cutting a helical spring into two equal halves halves active coils n → stiffness k DOUBLES (2k)!',
          hi: 'स्प्रिंग को दो बराबर भागों में काटने पर n आधा और कठोरता k दोगुनी (2k) हो जाती है!',
        },
      },
    ],
    solvers: [
      {
        id: 'kSpring',
        targetSymbol: 'k',
        targetLabel: { en: 'Spring Stiffness (k)', hi: 'स्प्रिंग कठोरता (k)' },
        unit: 'N/mm',
        rearrangedFormula: 'k = G · d⁴ / (8 · D³ · n)',
        inputs: [
          { key: 'G', symbol: 'G', label: { en: 'Shear Modulus', hi: 'अपरूपण मापांक' }, unit: 'GPa', defaultValue: 80, min: 10 },
          { key: 'd', symbol: 'd', label: { en: 'Wire Dia', hi: 'तार व्यास' }, unit: 'mm', defaultValue: 8, min: 1 },
          { key: 'D', symbol: 'D', label: { en: 'Mean Coil Dia', hi: 'माध्य कुंडली व्यास' }, unit: 'mm', defaultValue: 64, min: 5 },
          { key: 'n', symbol: 'n', label: { en: 'Active Coils', hi: 'सक्रिय फेरे' }, unit: '', defaultValue: 10, min: 1 },
        ],
        solve: (v) => {
          const G = num(v, 'G', 80) * 1000, d = num(v, 'd', 8), D = num(v, 'D', 64), n = num(v, 'n', 10);
          const k = (G * Math.pow(d, 4)) / (8 * Math.pow(D, 3) * n);
          return { value: k, substituted: `${G}×${d}⁴ / (8×${D}³×${n}) = ${k.toFixed(2)} N/mm` };
        },
      },
    ],
  },

  'journal-bearing': {
    simId: 'journal-bearing',
    steps: [
      {
        title: { en: 'Bearing Characteristic Number & Sommerfeld Number', hi: 'बियरिंग अभिलाक्षणिक व सोमरफेल्ड संख्या' },
        equation: 'S = (r / c)² · (μ · n_s / p)   |   Bearing Pressure p = W / (L · d)',
        note: {
          en: 'On the Stribeck curve, friction drops to a minimum right at transition into full hydrodynamic lubrication.',
          hi: 'स्ट्राइबेक वक्र पर पूर्ण हाइड्रोडायनामिक स्नेहन शुरू होते ही घर्षण न्यूनतम हो जाता है।',
        },
      },
      {
        title: { en: 'Petroff’s Equation (Lightly Loaded Concentric Bearing)', hi: 'पेट्रॉफ समीकरण (हल्के भार हेतु)' },
        equation: 'f = 2π² · (μ · n_s / p) · (r / c)',
        note: {
          en: 'Heat generated Q_g = f · W · V must be dissipated by oil flow to prevent film thinning and seizure.',
          hi: 'उत्पन्न ऊष्मा Q_g = f·W·V को तेल प्रवाह द्वारा निकालना आवश्यक है।',
        },
      },
    ],
    solvers: [
      {
        id: 'somm',
        targetSymbol: 'S',
        targetLabel: { en: 'Sommerfeld Number (S)', hi: 'सोमरफेल्ड संख्या (S)' },
        unit: '',
        rearrangedFormula: 'S = (r / c)² · (μ · n_s / p)',
        inputs: [
          { key: 'rc', symbol: 'r/c', label: { en: 'Radius/Clearance', hi: 'त्रिज्या/अंतराल' }, unit: '', defaultValue: 1000, min: 100 },
          { key: 'mu', symbol: 'μ', label: { en: 'Oil Viscosity', hi: 'तेल श्यानता' }, unit: 'Pa·s', defaultValue: 0.03, min: 0.002 },
          { key: 'ns', symbol: 'n_s', label: { en: 'Speed', hi: 'चाल rps' }, unit: 'rev/s', defaultValue: 20, min: 1 },
          { key: 'p', symbol: 'p', label: { en: 'Bearing Press', hi: 'बियरिंग दाब' }, unit: 'MPa', defaultValue: 2.0, min: 0.1 },
        ],
        solve: (v) => {
          const rc = num(v, 'rc', 1000), mu = num(v, 'mu', 0.03), ns = num(v, 'ns', 20), p = num(v, 'p', 2) * 1e6;
          const S = rc * rc * ((mu * ns) / p);
          return { value: S, substituted: `${rc}² × (${mu}×${ns}) / ${p} = ${S.toFixed(3)}` };
        },
      },
    ],
  },

  // ===== ME-09: TOM & VIBRATIONS =====
  'four-bar-slider': {
    simId: 'four-bar-slider',
    steps: [
      {
        title: { en: 'Grashof’s Law & Kutzbach Mobility', hi: 'ग्राशॉफ नियम व कुट्जबैक स्वतंत्रता कोटि' },
        equation: 's + l ≤ p + q   (for at least one continuous full revolution)   |   F = 3(n−1) − 2j − h',
        note: {
          en: 'Fixing shortest link s → Double Crank; adjacent to s → Crank-Rocker; opposite s → Double Rocker.',
          hi: 'सबसे छोटी कड़ी s स्थिर करने पर डबल-क्रैंक, पास की कड़ी पर क्रैंक-रॉकर बनता है।',
        },
      },
      {
        title: { en: 'Slider-Crank Piston Kinematics', hi: 'स्लाइडर-क्रैंक पिस्टन गतिकी' },
        equation: 'v_p = ω·r · [sin θ + sin(2θ) / (2n)]   |   a_p = ω²·r · [cos θ + cos(2θ) / n]   (n = L/r)',
        note: {
          en: 'Secondary harmonic cos(2θ)/n causes vertical shaking force at 2× engine RPM in single-cylinder engines.',
          hi: 'द्वितीयक घटक cos(2θ)/n इंजन की दोगुनी चाल पर कंपन बल उत्पन्न करता है।',
        },
      },
    ],
    solvers: [
      {
        id: 'ap',
        targetSymbol: 'a_TDC',
        targetLabel: { en: 'Piston Accel at TDC', hi: 'TDC पर पिस्टन त्वरण' },
        unit: 'm/s²',
        rearrangedFormula: 'a_TDC = ω² · r · (1 + 1/n)',
        inputs: [
          { key: 'N', symbol: 'N', label: { en: 'Crank Speed', hi: 'क्रैंक चाल' }, unit: 'RPM', defaultValue: 1800, min: 60 },
          { key: 'r', symbol: 'r', label: { en: 'Crank Radius', hi: 'क्रैंक त्रिज्या' }, unit: 'm', defaultValue: 0.05, min: 0.01 },
          { key: 'n', symbol: 'n', label: { en: 'Obliquity L/r', hi: 'अनुपात L/r' }, unit: '', defaultValue: 4, min: 2 },
        ],
        solve: (v) => {
          const w = (2 * Math.PI * num(v, 'N', 1800)) / 60, r = num(v, 'r', 0.05), n = num(v, 'n', 4);
          const a = w * w * r * (1 + 1 / n);
          return { value: a, substituted: `${w.toFixed(1)}² × ${r} × (1 + 1/${n}) = ${a.toFixed(1)} m/s²` };
        },
      },
    ],
  },

  'spur-gear-train': {
    simId: 'spur-gear-train',
    steps: [
      {
        title: { en: 'Fundamental Law of Gearing & Pitch Diameter', hi: 'गियरिंग का मूल नियम व पिच व्यास' },
        equation: 'ω₂ / ω₁ = N₂ / N₁ = T₁ / T₂ = d₁ / d₂   |   d = m · T',
        note: {
          en: 'Common normal at the point of tooth contact must ALWAYS pass through the fixed pitch point P.',
          hi: 'दाँतों के संपर्क बिंदु पर उभयनिष्ठ अभिलंब सदैव स्थिर पिच बिंदु P से गुजरना चाहिए।',
        },
      },
      {
        title: { en: 'Center Distance & Minimum Teeth to Avoid Interference', hi: 'केंद्र दूरी व व्यतिकरण से बचाव' },
        equation: 'C = m · (T₁ + T₂) / 2   |   T_min = 2·a_w / sin²(φ)   (18 teeth for 20° full-depth)',
        note: {
          en: 'Standard 20° pressure angle full-depth involute gears need at least 18 teeth on a 1:1 pinion to prevent undercutting.',
          hi: '20° दाब कोण के मानक इनवॉल्यूट गियर में व्यतिकरण रोकने हेतु न्यूनतम 18 दाँते आवश्यक हैं।',
        },
      },
    ],
    solvers: [
      {
        id: 'N2',
        targetSymbol: 'N₂',
        targetLabel: { en: 'Driven Gear Speed (N₂)', hi: 'चालित गियर चाल (N₂)' },
        unit: 'RPM',
        rearrangedFormula: 'N₂ = N₁ · (T₁ / T₂)',
        inputs: [
          { key: 'N1', symbol: 'N₁', label: { en: 'Pinion Speed', hi: 'पिनियन चाल' }, unit: 'RPM', defaultValue: 1200, min: 10 },
          { key: 'T1', symbol: 'T₁', label: { en: 'Pinion Teeth', hi: 'पिनियन दाँते' }, unit: '', defaultValue: 20, min: 12 },
          { key: 'T2', symbol: 'T₂', label: { en: 'Gear Teeth', hi: 'गियर दाँते' }, unit: '', defaultValue: 60, min: 12 },
        ],
        solve: (v) => {
          const N1 = num(v, 'N1', 1200), T1 = num(v, 'T1', 20), T2 = num(v, 'T2', 60);
          if (T2 <= 0) return { error: 'T₂ must be > 0.' };
          const N2 = (N1 * T1) / T2;
          return { value: N2, substituted: `${N1} × (${T1} / ${T2}) = ${N2.toFixed(1)} RPM` };
        },
      },
    ],
  },

  'damped-vibration': {
    simId: 'damped-vibration',
    steps: [
      {
        title: { en: 'SDOF Equation of Motion & Damping Ratio ζ', hi: 'एकल-स्वतंत्रता कंपन समीकरण व अवमंदन अनुपात ζ' },
        equation: 'm·ẍ + c·ẋ + k·x = F₀·sin(ωt)   |   ω_n = √(k/m)   |   ζ = c / (2√(km))',
        note: {
          en: 'Underdamped (ζ < 1) oscillates at ω_d = ω_n·√(1 − ζ²); logarithmic decrement δ = 2πζ / √(1 − ζ²).',
          hi: 'अल्प-अवमंदित (ζ < 1) निकाय ω_d = ω_n·√(1−ζ²) आवृत्ति से दोलन करता है।',
        },
      },
      {
        title: { en: 'Force Transmissibility & Isolation Criterion', hi: 'बल संचरणशीलता (TR) व विलगन शर्त' },
        equation: 'TR = √[1 + (2ζr)²] / √[(1 − r²)² + (2ζr)²]   where r = ω / ω_n',
        note: {
          en: 'Vibration isolation (TR < 1) occurs ONLY when frequency ratio r > √2 (1.414)! For r > √2, LOWER damping gives better isolation!',
          hi: 'कंपन विलगन (TR < 1) केवल r > √2 (1.414) पर होता है!',
        },
      },
    ],
    solvers: [
      {
        id: 'wn',
        targetSymbol: 'f_n',
        targetLabel: { en: 'Natural Frequency (f_n)', hi: 'प्राकृतिक आवृत्ति (f_n)' },
        unit: 'Hz',
        rearrangedFormula: 'f_n = (1 / 2π) · √(k / m)',
        inputs: [
          { key: 'k', symbol: 'k', label: { en: 'Stiffness', hi: 'कठोरता k' }, unit: 'N/m', defaultValue: 4000, min: 10 },
          { key: 'm', symbol: 'm', label: { en: 'Mass', hi: 'द्रव्यमान m' }, unit: 'kg', defaultValue: 10, min: 0.1 },
        ],
        solve: (v) => {
          const k = num(v, 'k', 4000), m = num(v, 'm', 10);
          const fn = Math.sqrt(k / m) / (2 * Math.PI);
          return { value: fn, substituted: `(1/2π)·√(${k}/${m}) = ${fn.toFixed(2)} Hz` };
        },
      },
    ],
  },

  // ===== ME-10: MANUFACTURING & PRODUCTION =====
  'merchant-cutting': {
    simId: 'merchant-cutting',
    steps: [
      {
        title: { en: 'Chip Thickness Ratio & Shear Plane Angle φ', hi: 'चिप मोटाई अनुपात व अपरूपण कोण φ' },
        equation: 'r = t₁ / t₂ = V_c / V   ⇒   tan φ = r·cos α / (1 − r·sin α)',
        note: {
          en: 'Because chip always thickens in orthogonal cutting, chip thickness ratio r = t₁/t₂ is strictly < 1.',
          hi: 'कर्तन में चिप सदैव मोटी होती है, अतः चिप अनुपात r = t₁/t₂ हमेशा 1 से कम होता है।',
        },
      },
      {
        title: { en: 'Merchant Minimum-Energy Criterion & Taylor Tool Life', hi: 'मर्चेंट समीकरण व टेलर उपकरण आयु' },
        equation: '2φ + β − α = 90°   |   V · Tⁿ = C   (Taylor Tool Life)',
        note: {
          en: 'Higher positive rake angle α increases shear angle φ, reducing cutting force F_c and power F_c·V.',
          hi: 'धनात्मक रेक कोण α बढ़ाने से कर्तन बल F_c और आवश्यक शक्ति घटती है।',
        },
      },
    ],
    solvers: [
      {
        id: 'phiShear',
        targetSymbol: 'φ',
        targetLabel: { en: 'Shear Plane Angle (φ)', hi: 'अपरूपण कोण (φ)' },
        unit: '°',
        rearrangedFormula: 'φ = tan⁻¹[r·cos α / (1 − r·sin α)]',
        inputs: [
          { key: 'r', symbol: 'r', label: { en: 'Chip Ratio t₁/t₂', hi: 'चिप अनुपात r' }, unit: '', defaultValue: 0.45, min: 0.1, max: 0.99 },
          { key: 'alpha', symbol: 'α', label: { en: 'Rake Angle', hi: 'रेक कोण α' }, unit: '°', defaultValue: 10, min: -15, max: 35 },
        ],
        solve: (v) => {
          const r = num(v, 'r', 0.45), a = (num(v, 'alpha', 10) * Math.PI) / 180;
          const phi = (Math.atan((r * Math.cos(a)) / (1 - r * Math.sin(a))) * 180) / Math.PI;
          return { value: phi, substituted: `tan⁻¹(${r}·cos ${num(v, 'alpha', 10)}° / (1 − ${r}·sin ${num(v, 'alpha', 10)}°)) = ${phi.toFixed(2)}°` };
        },
      },
    ],
  },

  'rolling-sheetmetal': {
    simId: 'rolling-sheetmetal',
    steps: [
      {
        title: { en: 'Maximum Draft & Bite Condition in Flat Rolling', hi: 'फ्लैट रोलिंग में अधिकतम ड्राफ्ट व बाइट शर्त' },
        equation: 'Δh_max = μ² · R   |   Projected Contact Length L_p = √(R · Δh)',
        note: {
          en: 'Without friction (μ = 0), rolls cannot pull the strip into the roll gap! Angle of bite α ≤ tan⁻¹(μ).',
          hi: 'बिना घर्षण (μ = 0) के रोलर धातु पट्टी को अंदर नहीं खींच सकते; बाइट कोण α ≤ tan⁻¹(μ)।',
        },
      },
      {
        title: { en: 'Sheet Metal Blanking vs Piercing Clearance', hi: 'ब्लैंकिंग व पियर्सिंग क्लीयरेंस नियम' },
        equation: 'F_punch = π·d·t·τ_u   |   Blanking: Die = D, Punch = D − 2c   |   Piercing: Punch = d, Die = d + 2c',
        note: {
          en: 'Top GATE/SSC JE shortcut: In Blanking, clearance goes on the PUNCH; in Piercing, clearance goes on the DIE!',
          hi: 'ब्लैंकिंग में क्लीयरेंस पंच पर तथा पियर्सिंग में क्लीयरेंस डाई पर दिया जाता है!',
        },
      },
    ],
    solvers: [
      {
        id: 'dhMax',
        targetSymbol: 'Δh_max',
        targetLabel: { en: 'Max Possible Draft', hi: 'अधिकतम संभव ड्राफ्ट' },
        unit: 'mm',
        rearrangedFormula: 'Δh_max = μ² · R',
        inputs: [
          { key: 'mu', symbol: 'μ', label: { en: 'Friction Coeff', hi: 'घर्षण गुणांक' }, unit: '', defaultValue: 0.12, min: 0.02, max: 0.5 },
          { key: 'R', symbol: 'R', label: { en: 'Roll Radius', hi: 'रोलर त्रिज्या' }, unit: 'mm', defaultValue: 250, min: 20 },
        ],
        solve: (v) => {
          const mu = num(v, 'mu', 0.12), R = num(v, 'R', 250);
          const dh = mu * mu * R;
          return { value: dh, substituted: `(${mu})² × ${R} = ${dh.toFixed(2)} mm` };
        },
      },
    ],
  },

  'casting-welding': {
    simId: 'casting-welding',
    steps: [
      {
        title: { en: 'Chvorinov’s Rule for Casting Solidification Time', hi: 'कास्टिंग जमने के समय का श्वोरिनोव नियम' },
        equation: 't_s = k · (V / A)²',
        note: {
          en: 'For identical volume V, a SPHERE has the smallest surface area A, hence the LONGEST solidification time (ideal riser shape!).',
          hi: 'समान आयतन के लिए गोले का पृष्ठ क्षेत्रफल न्यूनतम होता है, इसलिए वह सबसे देर से जमता है।',
        },
      },
      {
        title: { en: 'Arc Welding Heat Input & Melting Efficiency', hi: 'आर्क वेल्डिंग ऊष्मा निवेश' },
        equation: 'H_in = η · (V · I) / v   (J/mm)   |   Melting Speed v = η·V·I / (A_weld · H_m)',
        note: {
          en: 'Faster travel speed v lowers heat input per mm, narrowing the Heat-Affected Zone (HAZ).',
          hi: 'वेल्डिंग चाल v बढ़ाने पर प्रति मिमी ऊष्मा निवेश व HAZ चौड़ाई घटती है।',
        },
      },
    ],
    solvers: [
      {
        id: 'Hin',
        targetSymbol: 'H_in',
        targetLabel: { en: 'Weld Heat Input', hi: 'वेल्ड ऊष्मा निवेश' },
        unit: 'J/mm',
        rearrangedFormula: 'H_in = η · V · I / v',
        inputs: [
          { key: 'eta', symbol: 'η', label: { en: 'Arc Efficiency', hi: 'आर्क दक्षता' }, unit: '', defaultValue: 0.8, min: 0.2, max: 1 },
          { key: 'V', symbol: 'V', label: { en: 'Arc Voltage', hi: 'आर्क वोल्टता' }, unit: 'V', defaultValue: 24, min: 10 },
          { key: 'I', symbol: 'I', label: { en: 'Weld Current', hi: 'वेल्ड धारा' }, unit: 'A', defaultValue: 200, min: 20 },
          { key: 'v', symbol: 'v', label: { en: 'Travel Speed', hi: 'वेल्ड चाल' }, unit: 'mm/s', defaultValue: 5, min: 0.5 },
        ],
        solve: (v) => {
          const eta = num(v, 'eta', 0.8), V = num(v, 'V', 24), I = num(v, 'I', 200), spd = num(v, 'v', 5);
          const H = (eta * V * I) / spd;
          return { value: H, substituted: `${eta} × ${V} × ${I} / ${spd} = ${H.toFixed(1)} J/mm` };
        },
      },
    ],
  },
};

function buildFallbackSpec(sim: PhysicsSimulation): FormulaDerivationSpec {
  const mainVar = sim.variables[0];
  const secondVar = sim.variables[1];
  const steps = [
    {
      title: { en: 'Governing Engineering Law', hi: 'मूल अभियांत्रिकी नियम एवं सूत्र' },
      equation: sim.formulaDisplay,
      note: sim.explanation,
    },
    ...(sim.secondaryFormulas ?? []).map((sf) => ({
      title: sf.label,
      equation: sf.formula,
      note: {
        en: 'Auxiliary engineering relation linking stage controls directly to live telemetry.',
        hi: 'प्रमुख चरों को सजीव मापों से जोड़ने वाला सहायक समीकरण।',
      },
    })),
    {
      title: { en: 'Industrial Plant Application', hi: 'औद्योगिक एवं मशीन अनुप्रयोग' },
      equation: sim.variables.map((v) => `${v.symbol} (${v.unit || 'ratio'})`).join('  ·  '),
      note: sim.realLife,
    },
  ];

  const solvers: VariableSolverSpec[] = [];
  if (mainVar) {
    solvers.push({
      id: 'ratio-check',
      targetSymbol: 'Eval',
      targetLabel: { en: `Inspect ${sim.title.en.split('(')[0].trim()}`, hi: 'सूत्र मान जाँच' },
      unit: secondVar?.unit || mainVar.unit || '',
      rearrangedFormula: sim.formulaDisplay,
      inputs: sim.variables.slice(0, 4).map((v) => ({
        key: v.key,
        symbol: v.symbol,
        label: v.label,
        unit: v.unit,
        defaultValue: v.defaultValue,
        min: v.min,
        max: v.max,
      })),
      solve: (vals) => {
        const entries = sim.variables.slice(0, 4).map((v) => `${v.symbol}=${num(vals, v.key, v.defaultValue)}`);
        const firstVal = num(vals, mainVar.key, mainVar.defaultValue);
        return {
          value: firstVal,
          substituted: `${entries.join(', ')}  →  ${sim.formulaDisplay}`,
        };
      },
    });
  }

  return { simId: sim.id, steps, solvers };
}

export function getDerivationSpec(sim: PhysicsSimulation): FormulaDerivationSpec {
  return REGISTRY[sim.id] ?? buildFallbackSpec(sim);
}
