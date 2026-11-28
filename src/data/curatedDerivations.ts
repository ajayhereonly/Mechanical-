import { BilingualText, DerivationStep, MechSubjectStream } from '../types/physics';

export type DerivationDiagramKind =
  | 'carnot'
  | 'rankine'
  | 'otto-diesel'
  | 'bernoulli'
  | 'darcy'
  | 'pelton'
  | 'conduction'
  | 'lmtd'
  | 'beam-flexure'
  | 'mohr-circle'
  | 'torsion'
  | 'euler-buckling'
  | 'pressure-vessel'
  | 'belt-friction'
  | 'flywheel'
  | 'vibration'
  | 'merchant'
  | 'helical-spring';

export interface CuratedBoardDerivation {
  id: string;
  simId: string;
  chapterNumber: number;
  classLevel: MechSubjectStream;
  marks: 'JE Core' | 'GATE 2M';
  title: BilingualText;
  finalFormula: string;
  diagram: DerivationDiagramKind;
  assumptions: BilingualText[];
  steps: DerivationStep[];
  markingScheme: BilingualText[];
}

export const CURATED_BOARD_DERIVATIONS: CuratedBoardDerivation[] = [
  {
    id: 'deriv-carnot',
    simId: 'carnot-cycle',
    chapterNumber: 1,
    classLevel: 'Thermal & Fluid',
    marks: 'JE Core',
    title: {
      en: 'Carnot Reversible Heat Engine Efficiency & COP',
      hi: 'कार्नो उत्क्रमणीय ऊष्मा इंजन दक्षता एवं COP',
    },
    finalFormula: 'η_Carnot = 1 − T_L / T_H   |   COP_HP = COP_R + 1',
    diagram: 'carnot',
    assumptions: [
      { en: 'All 4 processes are internally and externally reversible.', hi: 'सभी चारों प्रक्रम पूर्णतः उत्क्रमणीय हैं।' },
      { en: 'Ideal gas working fluid between two constant-temperature reservoirs T_H and T_L.', hi: 'आदर्श गैस दो नियत ताप भंडारों T_H और T_L के बीच कार्य करती है।' },
    ],
    steps: [
      {
        title: { en: 'Isothermal Heat Addition (1→2) at T_H', hi: 'T_H पर समतापी ऊष्मा प्रवेश (1→2)' },
        equation: 'Q_H = m·R·T_H·ln(V₂/V₁) = T_H · Δs',
        note: { en: 'Since ΔT = 0, ΔU = 0 and all heat entering converts to isothermal expansion work.', hi: 'ΔT = 0 होने से संपूर्ण प्रवेशित ऊष्मा कार्य में बदल जाती है।' },
      },
      {
        title: { en: 'Isentropic Expansion (2→3) & Compression (4→1)', hi: 'समएन्ट्रॉपी प्रसार (2→3) व संपीड़न (4→1)' },
        equation: 'T_H / T_L = (V₃/V₂)^(γ−1) = (V₄/V₁)^(γ−1)  ⇒  V₂/V₁ = V₃/V₄',
        note: { en: 'Volume expansion ratio on top isotherm equals compression ratio on bottom isotherm.', hi: 'ऊपरी व निचले समतापी प्रक्रमों का आयतन अनुपात समान होता है।' },
      },
      {
        title: { en: 'Isothermal Heat Rejection (3→4) at T_L', hi: 'T_L पर समतापी ऊष्मा निष्कासन (3→4)' },
        equation: 'Q_L = m·R·T_L·ln(V₃/V₄) = T_L · Δs',
        note: { en: 'Dividing Q_L by Q_H cancels the identical log terms.', hi: 'Q_L को Q_H से भाग देने पर लघुगणक पद कट जाते हैं।' },
      },
      {
        title: { en: 'Maximum Thermodynamic Efficiency', hi: 'अधिकतम ऊष्मागतिकी दक्षता' },
        equation: 'η_max = 1 − Q_L / Q_H = 1 − T_L / T_H',
        note: { en: 'Depends ONLY on reservoir temperatures in Kelvin—completely independent of working fluid!', hi: 'यह केवल केल्विन ताप पर निर्भर करती है, कार्यकारी पदार्थ पर नहीं!' },
      },
    ],
    markingScheme: [
      { en: 'RVUNL/SSC JE Trap: Always convert °C to Kelvin (+273) before dividing!', hi: 'ट्रिक: भाग देने से पहले °C को हमेशा केल्विन (+273) में बदलें!' },
      { en: 'GATE Fact: Lowering T_L by ΔT increases η MORE than raising T_H by ΔT.', hi: 'GATE तथ्य: T_L घटाने से दक्षता T_H बढ़ाने की तुलना में अधिक बढ़ती है।' },
    ],
  },
  {
    id: 'deriv-polytropic',
    simId: 'polytropic-pv',
    chapterNumber: 1,
    classLevel: 'Thermal & Fluid',
    marks: 'GATE 2M',
    title: {
      en: 'Polytropic Non-Flow Work & Heat Transfer Formula',
      hi: 'पॉलिट्रोपिक कार्य एवं ऊष्मा अंतरण व्युत्पत्ति',
    },
    finalFormula: 'W = (P₁V₁ − P₂V₂)/(n − 1)   |   Q = [(γ − n)/(γ − 1)]·W',
    diagram: 'carnot',
    assumptions: [
      { en: 'Closed stationary system undergoing quasi-static process P·Vⁿ = C.', hi: 'बंद निकाय में अर्ध-स्थैतिक प्रक्रम P·Vⁿ = C।' },
      { en: 'Ideal gas with constant specific heats c_p, c_v.', hi: 'नियत विशिष्ट ऊष्मा वाली आदर्श गैस।' },
    ],
    steps: [
      {
        title: { en: 'Boundary Work Integral', hi: 'सीमा कार्य समाकलन' },
        equation: 'W = ∫(V₁→V₂) P dV = C · ∫(V₁→V₂) V⁻ⁿ dV',
        note: { en: 'Substitute P = C·V⁻ⁿ into moving boundary work integral.', hi: 'P = C·V⁻ⁿ रखकर समाकलन करें।' },
      },
      {
        title: { en: 'Evaluate Definite Integral (n ≠ 1)', hi: 'निश्चित समाकल का मूल्यांकन' },
        equation: 'W = C·(V₂^(1−n) − V₁^(1−n)) / (1 − n) = (P₁V₁ − P₂V₂) / (n − 1)',
        note: { en: 'Use C = P₁V₁ⁿ = P₂V₂ⁿ to simplify numerator cleanly.', hi: 'C = P₁V₁ⁿ = P₂V₂ⁿ रखने पर सरल रूप मिलता है।' },
      },
      {
        title: { en: 'Apply First Law Q = ΔU + W', hi: 'प्रथम नियम Q = ΔU + W लागू करें' },
        equation: 'ΔU = m·c_v·(T₂ − T₁) = (P₂V₂ − P₁V₁)/(γ − 1)  ⇒  Q = [(γ − n)/(γ − 1)]·W',
        note: { en: 'Polytropic specific heat c_n = c_v·(γ − n)/(1 − n) can even be negative when 1 < n < γ!', hi: '1 < n < γ के बीच पॉलिट्रोपिक विशिष्ट ऊष्मा ऋणात्मक होती है।' },
      },
    ],
    markingScheme: [
      { en: 'JE Quick Check: Open-system steady-flow shaft work is n × closed-system work!', hi: 'JE शॉर्टकट: खुले तंत्र का शाफ्ट कार्य = n × बंद तंत्र का कार्य!' },
      { en: 'Slope on P–V diagram: dP/dV = −n·(P/V) — adiabatic (γ) is steeper than isothermal (1).', hi: 'P–V ढाल: रुद्धोष्म वक्र समतापी से γ गुना अधिक खड़ा होता है।' },
    ],
  },
  {
    id: 'deriv-rankine',
    simId: 'rankine-cycle',
    chapterNumber: 1,
    classLevel: 'Thermal & Fluid',
    marks: 'JE Core',
    title: {
      en: 'Ideal Rankine Steam Power Cycle Efficiency',
      hi: 'आदर्श रैंकिन भाप शक्ति चक्र दक्षता',
    },
    finalFormula: 'η_R = [(h₁ − h₂) − v_f(P_b − P_c)] / (h₁ − h₄)',
    diagram: 'rankine',
    assumptions: [
      { en: 'Steady flow with negligible kinetic and potential energy changes.', hi: 'स्थायी प्रवाह तथा गतिज व स्थितिज ऊर्जा परिवर्तन नगण्य।' },
      { en: 'Isentropic pump & turbine; constant-pressure boiler & condenser.', hi: 'समएन्ट्रॉपी पंप व टरबाइन; समदाबी बॉयलर व संघनित्र।' },
    ],
    steps: [
      {
        title: { en: 'Turbine Work & Condenser Heat Rejection', hi: 'टरबाइन कार्य व संघनित्र ऊष्मा निष्कासन' },
        equation: 'w_T = h₁ − h₂   |   q_out = h₂ − h₃',
        note: { en: 'Steam expands isentropically (s₁ = s₂) through turbine stages.', hi: 'भाप टरबाइन में समएन्ट्रॉपी (s₁ = s₂) प्रसार करती है।' },
      },
      {
        title: { en: 'Incompressible Pump Work Approximation', hi: 'असंपीड्य पंप कार्य सूत्र' },
        equation: 'w_P = ∫ v dP ≈ v_f3 · (P_boiler − P_cond)   ⇒   h₄ = h₃ + w_P',
        note: { en: 'Work Ratio = (w_T − w_P)/w_T ≈ 0.99 (much higher than Brayton gas turbine!).', hi: 'रैंकिन का कार्य अनुपात ~0.99 होता है जो गैस टरबाइन से कहीं अधिक है।' },
      },
      {
        title: { en: 'Thermal Efficiency & Mean Temp of Heat Addition', hi: 'तापीय दक्षता व ऊष्मा प्रवेश का औसत ताप' },
        equation: 'η_R = (w_T − w_P) / (h₁ − h₄) = 1 − T_cond / T_mean',
        note: { en: 'Regeneration (bleed feedwater heating), superheating, and lower condenser pressure all raise η_R.', hi: 'पुनर्जनन, अतितप्तन और कम संघनित्र दाब रैंकिन दक्षता बढ़ाते हैं।' },
      },
    ],
    markingScheme: [
      { en: 'RVUNL JE Thermal Plant favorite: Back work ratio = w_P / w_T (< 1% in Rankine).', hi: 'RVUNL JE ताप विद्युत गृह का प्रिय प्रश्न: Back Work Ratio = w_P / w_T।' },
      { en: 'Reheating improves dryness fraction x₂ at turbine exit and slightly affects η_R.', hi: 'पुनःतापन (reheating) से निकास भाप की शुष्कता बढ़ती है।' },
    ],
  },
  {
    id: 'deriv-bernoulli',
    simId: 'venturi-bernoulli',
    chapterNumber: 2,
    classLevel: 'Thermal & Fluid',
    marks: 'JE Core',
    title: {
      en: 'Bernoulli’s Equation & Venturimeter Discharge',
      hi: 'बर्नौली समीकरण एवं वेंचुरीमीटर विसर्जन सूत्र',
    },
    finalFormula: 'Q_act = C_d · [A₁A₂ / √(A₁² − A₂²)] · √(2gh)',
    diagram: 'bernoulli',
    assumptions: [
      { en: 'Steady, incompressible, inviscid (frictionless) flow along a streamline.', hi: 'एक धारा-रेखा के अनुदिश स्थायी, असंपीड्य व अश्यान प्रवाह।' },
    ],
    steps: [
      {
        title: { en: 'Integrate Euler’s Equation Along Streamline', hi: 'धारा-रेखा पर ऑयलर समीकरण का समाकलन' },
        equation: 'dP/ρ + v·dv + g·dz = 0   ⇒   P/(ρg) + v²/(2g) + z = H (constant)',
        note: { en: 'Each term represents energy per unit weight (head in meters): pressure + kinetic + datum head.', hi: 'प्रत्येक पद प्रति इकाई भार ऊर्जा (मीटर में शीर्ष) दर्शाता है।' },
      },
      {
        title: { en: 'Substitute Continuity v₁ = (A₂/A₁)·v₂', hi: 'सातत्य समीकरण v₁ = (A₂/A₁)·v₂ रखें' },
        equation: 'h = (P₁ − P₂)/(ρg) = (v₂² / 2g) · [1 − (A₂/A₁)²]',
        note: { en: 'Solve directly for theoretical throat velocity v₂.', hi: 'सैद्धांतिक कंठ वेग v₂ के लिए हल करें।' },
      },
      {
        title: { en: 'Multiply by Throat Area A₂ and C_d', hi: 'क्षेत्रफल A₂ और C_d से गुणा करें' },
        equation: 'Q_act = C_d · A₂ · v₂ = C_d · [A₁A₂ / √(A₁² − A₂²)] · √(2gh)',
        note: { en: 'Venturi diffuser cone angle is 5°–7° (longer than 20° convergent cone) to prevent boundary layer separation!', hi: 'विलगन रोकने हेतु अपसारी शंकु 5°–7° रखा जाता है।' },
      },
    ],
    markingScheme: [
      { en: 'SSC/RRB JE High-Yield: C_d of Venturi = 0.96–0.98 vs Orifice meter = 0.62–0.65.', hi: 'वेंचुरी का C_d = 0.96–0.98 जबकि ऑरिफिस का C_d = 0.62–0.65 होता है।' },
      { en: 'Inclined venturimeter reads the EXACT same manometer deflection for equal Q!', hi: 'झुके हुए वेंचुरीमीटर में भी समान Q के लिए मैनोमीटर पाठ्यांक समान रहता है!' },
    ],
  },
  {
    id: 'deriv-darcy',
    simId: 'pipe-darcy-friction',
    chapterNumber: 2,
    classLevel: 'Thermal & Fluid',
    marks: 'GATE 2M',
    title: {
      en: 'Darcy–Weisbach Head Loss & Hagen–Poiseuille Law',
      hi: 'डार्सी-वाइसबाख घर्षण शीर्ष हानि व हेगन-पॉइसुइल नियम',
    },
    finalFormula: 'h_f = f·L·V²/(2gD)   |   f_lam = 64 / Re',
    diagram: 'darcy',
    assumptions: [
      { en: 'Fully developed steady uniform flow in a circular pipe of diameter D.', hi: 'व्यास D के वृत्ताकार पाइप में पूर्ण विकसित स्थायी प्रवाह।' },
    ],
    steps: [
      {
        title: { en: 'Axial Force Balance on Fluid Element', hi: 'द्रव बेलन पर अक्षीय बल संतुलन' },
        equation: '(P₁ − P₂)·(πD²/4) = τ_w · (πD·L)  ⇒  h_f = 4·τ_w·L / (ρ·g·D)',
        note: { en: 'Wall shear stress τ_w varies linearly from 0 at pipe centerline to τ_w at the wall.', hi: 'पाइप केंद्र पर अपरूपण प्रतिबल शून्य व दीवार पर अधिकतम τ_w होता है।' },
      },
      {
        title: { en: 'Introduce Darcy Friction Factor f = 8·τ_w / (ρV²)', hi: 'डार्सी घर्षण गुणांक f रखें' },
        equation: 'h_f = f · (L / D) · (V² / 2g) = 8·f·L·Q² / (π²·g·D⁵)',
        note: { en: 'In laminar flow (Re < 2000), parabolic velocity u(r) = u_max(1 − r²/R²) gives u_max = 2·V_avg.', hi: 'स्तरीय प्रवाह में वेग प्रोफ़ाइल परवलयाकार और u_max = 2·V_avg होती है।' },
      },
      {
        title: { en: 'Laminar Head Loss → f = 64 / Re', hi: 'स्तरीय शीर्ष हानि से f = 64 / Re' },
        equation: 'h_f = 32·μ·V·L / (ρ·g·D²)  ⇒  f = 64·μ / (ρ·V·D) = 64 / Re',
        note: { en: 'In laminar pipe flow, head loss is proportional to V¹ (NOT V²) and independent of pipe roughness!', hi: 'स्तरीय प्रवाह में h_f ∝ V¹ होता है और पाइप के खुरदरेपन पर निर्भर नहीं करता!' },
      },
    ],
    markingScheme: [
      { en: 'GATE Favorite: Power transmission efficiency through a pipe is maximum (66.7%) when h_f = H/3!', hi: 'पाइप द्वारा अधिकतम शक्ति संचरण दक्षता 66.7% तब होती है जब h_f = H/3 हो!' },
      { en: 'Darcy f = 4 × Fanning friction coefficient C_f.', hi: 'डार्सी f = 4 × फैनिंग घर्षण गुणांक C_f।' },
    ],
  },
  {
    id: 'deriv-pelton',
    simId: 'pelton-turbine',
    chapterNumber: 3,
    classLevel: 'Thermal & Fluid',
    marks: 'JE Core',
    title: {
      en: 'Pelton Wheel Maximum Hydraulic Efficiency',
      hi: 'पेल्टन व्हील अधिकतम द्रवीय दक्षता व्युत्पत्ति',
    },
    finalFormula: 'u_opt = V₁ / 2   |   η_h,max = (1 + k·cos φ) / 2',
    diagram: 'pelton',
    assumptions: [
      { en: 'Jet strikes bucket splitter tangentially at atmospheric pressure (impulse turbine).', hi: 'जेट वायुमंडलीय दाब पर बकेट स्प्लिटर से स्पर्शरेखीय टकराता है।' },
    ],
    steps: [
      {
        title: { en: 'Relative Velocities at Inlet & Outlet', hi: 'प्रवेश व निकास पर सापेक्ष वेग' },
        equation: 'V_r1 = V₁ − u   |   V_r2 = k · (V₁ − u)   |   V_w2 = V_r2·cos φ − u',
        note: { en: 'Bucket friction factor k ≤ 1 reduces relative exit speed slightly.', hi: 'बकेट घर्षण गुणांक k ≤ 1 सापेक्ष निकास वेग को थोड़ा घटाता है।' },
      },
      {
        title: { en: 'Hydraulic Power & Efficiency', hi: 'द्रवीय शक्ति व दक्षता' },
        equation: 'P_h = ρ·Q·(V₁ − u)(1 + k·cos φ)·u   ⇒   η_h = 2·(V₁ − u)·u·(1 + k·cos φ) / V₁²',
        note: { en: 'Jet kinetic power input is ½·ρ·Q·V₁².', hi: 'निवेश जेट शक्ति ½·ρ·Q·V₁² होती है।' },
      },
      {
        title: { en: 'Differentiate w.r.t. Bucket Speed u', hi: 'बकेट वेग u के सापेक्ष अवकलन' },
        equation: 'dη_h / du = 0  ⇒  V₁ − 2u = 0  ⇒  u = V₁ / 2  ⇒  η_h,max = (1 + k·cos φ) / 2',
        note: { en: 'Ideal frictionless 180° deflection (k=1, φ=0°) gives 100% theoretical efficiency.', hi: 'आदर्श 180° विक्षेपण पर सैद्धांतिक दक्षता 100% होती है।' },
      },
    ],
    markingScheme: [
      { en: 'Jet ratio m = D/d ≈ 12; Number of buckets Z = 15 + D/(2d).', hi: 'जेट अनुपात D/d ≈ 12 तथा बकेट संख्या Z = 15 + D/(2d)।' },
      { en: 'Pelton is a High Head (>250 m), Low Specific Speed (N_s = 10–35) tangential impulse turbine.', hi: 'पेल्टन उच्च शीर्ष (>250 m) व निम्न विशिष्ट चाल (10–35) आवेग टरबाइन है।' },
    ],
  },
  {
    id: 'deriv-conduction',
    simId: 'composite-conduction',
    chapterNumber: 4,
    classLevel: 'Thermal & Fluid',
    marks: 'GATE 2M',
    title: {
      en: 'Critical Radius of Insulation (Cylinder & Sphere)',
      hi: 'इंसुलेशन की क्रांतिक त्रिज्या (बेलन व गोला)',
    },
    finalFormula: 'r_c (Cylinder) = k / h   |   r_c (Sphere) = 2·k / h',
    diagram: 'conduction',
    assumptions: [
      { en: 'Steady radial 1-D heat conduction with constant k and outer convection coeff h.', hi: 'नियत k और बाहरी संवहन गुणांक h के साथ स्थायी त्रिज्यीय चालन।' },
    ],
    steps: [
      {
        title: { en: 'Total Radial Thermal Resistance of Insulated Pipe', hi: 'इंसुलेटेड पाइप का कुल तापीय प्रतिरोध' },
        equation: 'R_total = ln(r₂ / r₁) / (2π·k·L) + 1 / (h · 2π·r₂·L)',
        note: { en: 'Adding insulation increases conduction resistance but DECREASES outer convection resistance (larger area 2πr₂L)!', hi: 'इंसुलेशन बढ़ाने से चालन प्रतिरोध बढ़ता है, पर बाहरी संवहन प्रतिरोध घटता है!' },
      },
      {
        title: { en: 'Minimize R_total (Maximum Heat Loss) w.r.t. r₂', hi: 'r₂ के सापेक्ष R_total का न्यूनतम मान' },
        equation: 'dR_total / dr₂ = 1/(2πkL·r₂) − 1/(2πhL·r₂²) = 0  ⇒  r_c = k / h',
        note: { en: 'Verify d²R/dr₂² > 0 at r₂ = k/h → R_total is MINIMUM, meaning heat transfer q is MAXIMUM at r_c!', hi: 'r_c = k/h पर प्रतिरोध न्यूनतम और ऊष्मा हानि अधिकतम होती है!' },
      },
      {
        title: { en: 'Spherical Shell Critical Radius', hi: 'गोलाकार खोल की क्रांतिक त्रिज्या' },
        equation: 'R_sph = (1/r₁ − 1/r₂)/(4πk) + 1/(4πr₂²h)  ⇒  r_c,sphere = 2·k / h',
        note: { en: 'Electrical wires (r₁ < r_c) gain cooling when plastic-insulated; steam pipes (r₁ > r_c) lose less heat!', hi: 'बिजली के तारों (r₁ < r_c) में इंसुलेशन ऊष्मा बढ़ाता है; भाप पाइप (r₁ > r_c) में घटाता है।' },
      },
    ],
    markingScheme: [
      { en: 'Top GATE/SSC JE Trap: At r = r_c, heat transfer is MAXIMUM (not minimum)!', hi: 'सबसे बड़ा ट्रैप: r = r_c पर ऊष्मा स्थानांतरण अधिकतम होता है, न्यूनतम नहीं!' },
    ],
  },
  {
    id: 'deriv-lmtd',
    simId: 'heat-exchanger-lmtd',
    chapterNumber: 4,
    classLevel: 'Thermal & Fluid',
    marks: 'GATE 2M',
    title: {
      en: 'Log Mean Temperature Difference (LMTD) Derivation',
      hi: 'लघुगणकीय माध्य तापांतर (LMTD) व्युत्पत्ति',
    },
    finalFormula: 'ΔT_lm = (θ₁ − θ₂) / ln(θ₁ / θ₂)   |   Q = U·A·ΔT_lm',
    diagram: 'lmtd',
    assumptions: [
      { en: 'Constant overall heat transfer coefficient U and constant fluid specific heats.', hi: 'नियत समग्र ऊष्मा अंतरण गुणांक U व नियत विशिष्ट ऊष्माएँ।' },
      { en: 'Adiabatic outer shell (zero heat loss to surroundings).', hi: 'बाहरी आवरण पूर्णतः ऊष्मारोधी है।' },
    ],
    steps: [
      {
        title: { en: 'Differential Heat Balance Across Strip dA', hi: 'अल्पांश क्षेत्र dA पर ऊष्मा संतुलन' },
        equation: 'dQ = U·θ·dA = −C_h·dT_h = ±C_c·dT_c   where θ = T_h − T_c',
        note: { en: 'Express dθ = dT_h − dT_c = −dQ·(1/C_h ± 1/C_c) = −m·dQ.', hi: 'dθ = dT_h − dT_c को dQ के रूप में लिखें।' },
      },
      {
        title: { en: 'Separate Variables & Integrate From End 1 to End 2', hi: 'चर पृथक कर सिरे 1 से 2 तक समाकलन' },
        equation: '∫(θ₁→θ₂) dθ / θ = −m·U · ∫(0→A) dA   ⇒   ln(θ₂ / θ₁) = −m·U·A',
        note: { en: 'Also total heat Q gives θ₁ − θ₂ = m·Q ⇒ m = (θ₁ − θ₂)/Q.', hi: 'कुल ऊष्मा से m = (θ₁ − θ₂)/Q प्राप्त होता है।' },
      },
      {
        title: { en: 'Substitute m to Obtain LMTD', hi: 'm का मान रखकर LMTD प्राप्त करें' },
        equation: 'Q = U · A · [(θ₁ − θ₂) / ln(θ₁ / θ₂)]',
        note: { en: 'Special GATE Case: Balanced counter-flow (C_h = C_c) gives θ₁ = θ₂ = ΔT_lm (parallel straight lines!).', hi: 'संतुलित प्रति-प्रवाह (C_h = C_c) में ΔT_lm = θ₁ = θ₂ होता है।' },
      },
    ],
    markingScheme: [
      { en: 'For Condenser/Evaporator (phase change), parallel & counter-flow have IDENTICAL LMTD!', hi: 'संघनित्र या वाष्पक में समानांतर और प्रति-प्रवाह का LMTD समान होता है!' },
    ],
  },
  {
    id: 'deriv-otto-diesel',
    simId: 'otto-diesel-cycle',
    chapterNumber: 5,
    classLevel: 'Machines & Production',
    marks: 'JE Core',
    title: {
      en: 'Air-Standard Otto & Diesel Cycle Efficiency',
      hi: 'वायु-मानक ऑटो एवं डीजल चक्र दक्षता',
    },
    finalFormula: 'η_Otto = 1 − 1/r^(γ−1)   |   η_Diesel = 1 − [1/r^(γ−1)]·[(ρ^γ−1)/(γ(ρ−1))]',
    diagram: 'otto-diesel',
    assumptions: [
      { en: 'Air behaves as an ideal gas with constant γ = c_p / c_v = 1.4.', hi: 'वायु नियत γ = 1.4 के साथ आदर्श गैस है।' },
      { en: 'Closed cycle with reversible heat addition replacing combustion.', hi: 'दहन के स्थान पर उत्क्रमणीय ऊष्मा प्रवेश।' },
    ],
    steps: [
      {
        title: { en: 'Compression & Heat Addition Temperatures (Otto)', hi: 'संपीड़न व ऊष्मा प्रवेश ताप (ऑटो)' },
        equation: 'T₂ = T₁·r^(γ−1)   |   T₃ / T₄ = (V₄/V₃)^(γ−1) = r^(γ−1)',
        note: { en: 'Constant-volume heat addition (2→3) and rejection (4→1) use c_v.', hi: 'नियत आयतन ऊष्मा प्रवेश व निष्कासन में c_v प्रयुक्त होता है।' },
      },
      {
        title: { en: 'Simplify Otto Efficiency', hi: 'ऑटो दक्षता सरलीकरण' },
        equation: 'η_Otto = 1 − c_v(T₄ − T₁) / [c_v(T₃ − T₂)] = 1 − 1 / r^(γ−1)',
        note: { en: 'For r = 8 and γ = 1.4, η_Otto = 1 − 8⁻⁰·⁴ = 56.5%.', hi: 'r = 8, γ = 1.4 पर η_Otto = 56.5% होती है।' },
      },
      {
        title: { en: 'Diesel Constant-Pressure Heat Addition (ρ = V₃/V₂)', hi: 'डीजल समदाबी ऊष्मा प्रवेश (ρ = V₃/V₂)' },
        equation: 'Q_in = c_p(T₃ − T₂)   |   T₃ = ρ·T₂   |   T₄ = T₁·ρ^γ  ⇒  η_Diesel = 1 − (1/r^(γ−1))·[(ρ^γ−1)/(γ(ρ−1))]',
        note: { en: 'Since bracket [(ρ^γ−1)/(γ(ρ−1))] > 1 for ρ > 1, Diesel is less efficient than Otto at the SAME r.', hi: 'ρ > 1 हेतु कोष्ठक का मान > 1 होता है, अतः समान r पर ऑटो दक्षता अधिक होती है।' },
      },
    ],
    markingScheme: [
      { en: 'SSC/RRB JE Must-Know: Same r → Otto > Dual > Diesel; Same max P & T → Diesel > Dual > Otto.', hi: 'समान r → ऑटो > डुअल > डीजल; समान अधिकतम P व T → डीजल > डुअल > ऑटो।' },
    ],
  },
  {
    id: 'deriv-belt-friction',
    simId: 'belt-drive-friction',
    chapterNumber: 6,
    classLevel: 'Design & Mechanics',
    marks: 'JE Core',
    title: {
      en: 'Belt Tension Ratio & Maximum Power Speed',
      hi: 'बेल्ट तनाव अनुपात व अधिकतम शक्ति चाल',
    },
    finalFormula: 'T₁ / T₂ = e^(μ·θ)   |   v_opt = √(T_max / 3m)',
    diagram: 'belt-friction',
    assumptions: [
      { en: 'Belt is on the verge of slipping over pulley with uniform friction μ.', hi: 'बेल्ट पुली पर फिसलने की सीमा पर है तथा घर्षण गुणांक μ एकसमान है।' },
    ],
    steps: [
      {
        title: { en: 'Radial & Tangential Balance on Arc dθ', hi: 'अल्पांश चाप dθ पर बल संतुलन' },
        equation: 'dN = T·dθ   and   dT = μ·dN = μ·T·dθ',
        note: { en: 'Small-angle approximation sin(dθ/2) ≈ dθ/2 and cos(dθ/2) ≈ 1.', hi: 'लघु कोण सन्निकटन sin(dθ/2) ≈ dθ/2 का उपयोग करें।' },
      },
      {
        title: { en: 'Integrate Across Angle of Lap θ (radians)', hi: 'संपर्क कोण θ पर समाकलन' },
        equation: 'ln(T₁ / T₂) = μ·θ   ⇒   T₁ / T₂ = e^(μ·θ)   (V-belt: e^(μ·θ / sin β))',
        note: { en: 'Grooved V-belt increases effective friction to μ / sin β (half-groove angle β ≈ 17°–20°).', hi: 'V-बेल्ट में प्रभावी घर्षण बढ़कर μ/sin β हो जाता है।' },
      },
      {
        title: { en: 'Maximize Power With Centrifugal Tension T_c = m·v²', hi: 'अपकेंद्रीय तनाव सहित अधिकतम शक्ति' },
        equation: 'P = (T_max − m·v²)·(1 − e^(−μθ))·v   ⇒   dP/dv = 0  ⇒  T_c = T_max / 3',
        note: { en: 'Initial tension T₀ = (T₁ + T₂ + 2·T_c) / 2.', hi: 'प्रारंभिक तनाव T₀ = (T₁ + T₂ + 2T_c)/2 होता है।' },
      },
    ],
    markingScheme: [
      { en: 'RVUNL/SSC JE Favorite: Ratio T_c / T_max = 1/3 at maximum power transmission!', hi: 'अधिकतम शक्ति पर T_c = T_max / 3 होता है!' },
    ],
  },
  {
    id: 'deriv-flywheel',
    simId: 'flywheel-energy',
    chapterNumber: 6,
    classLevel: 'Design & Mechanics',
    marks: 'JE Core',
    title: {
      en: 'Flywheel Energy Fluctuation & Moment of Inertia',
      hi: 'फ्लाईव्हील ऊर्जा उतार-चढ़ाव एवं जड़त्व आघूर्ण',
    },
    finalFormula: 'ΔE = I · ω² · C_s = 2 · E_mean · C_s',
    diagram: 'flywheel',
    assumptions: [
      { en: 'Rigid rotor flywheel with mean kinetic energy E_mean = ½·I·ω².', hi: 'दृढ़ फ्लाईव्हील जिसकी औसत गतिज ऊर्जा E_mean = ½·I·ω² है।' },
    ],
    steps: [
      {
        title: { en: 'Kinetic Energy Difference Between ω_max & ω_min', hi: 'ω_max व ω_min के बीच गतिज ऊर्जा अंतर' },
        equation: 'ΔE = ½·I·(ω_max² − ω_min²) = ½·I·(ω_max + ω_min)(ω_max − ω_min)',
        note: { en: 'Factor difference of squares cleanly.', hi: 'वर्गों के अंतर का गुणनखंड करें।' },
      },
      {
        title: { en: 'Substitute ω_mean = (ω_max + ω_min)/2 and C_s', hi: 'ω_mean और C_s का प्रतिस्थापन' },
        equation: 'ΔE = I · ω_mean · (C_s · ω_mean) = I · ω_mean² · C_s = 2 · E_mean · C_s',
        note: { en: 'Notice ΔE = 2 · E_mean · C_s is a super-fast 10-second GATE/JE shortcut!', hi: 'ΔE = 2 · E_mean · C_s एक अत्यंत तीव्र 10-सेकंड शॉर्टकट है!' },
      },
    ],
    markingScheme: [
      { en: 'Punching press flywheel supplies energy during the short 10–15% punching stroke and recharges during idle 85%!', hi: 'पंचिंग प्रेस में फ्लाईव्हील केवल पंचिंग स्ट्रोक के दौरान ऊर्जा देता है।' },
    ],
  },
  {
    id: 'deriv-beam-flexure',
    simId: 'beam-sfd-bmd',
    chapterNumber: 7,
    classLevel: 'Design & Mechanics',
    marks: 'GATE 2M',
    title: {
      en: 'Euler–Bernoulli Pure Bending (Flexure) Equation',
      hi: 'ऑयलर-बर्नौली शुद्ध बंकन समीकरण',
    },
    finalFormula: 'M / I = σ / y = E / R',
    diagram: 'beam-flexure',
    assumptions: [
      { en: 'Plane sections before bending remain plane and normal to neutral axis after bending.', hi: 'बंकन के बाद भी समतल परिच्छेद समतल और उदासीन अक्ष के लंबवत रहते हैं।' },
      { en: 'Linear elastic, homogeneous, isotropic material (Hooke’s law σ = E·ε).', hi: 'पदार्थ रैखिक प्रत्यास्थ, समांगी और समदैशिक है।' },
    ],
    steps: [
      {
        title: { en: 'Bending Strain at Distance y From Neutral Axis', hi: 'उदासीन अक्ष से y दूरी पर बंकन विकृति' },
        equation: 'ε_x = [(R + y)·dθ − R·dθ] / (R·dθ) = y / R',
        note: { en: 'Zero longitudinal strain occurs right on the Neutral Axis (which passes through the centroid).', hi: 'उदासीन अक्ष (केंद्रक से गुजरती हुई) पर विकृति शून्य होती है।' },
      },
      {
        title: { en: 'Apply Hooke’s Law σ = E·ε', hi: 'हुक का नियम σ = E·ε लागू करें' },
        equation: 'σ = E · (y / R)   ⇒   σ / y = E / R',
        note: { en: 'Bending stress varies linearly from maximum compression at one face to maximum tension at the opposite face.', hi: 'बंकन प्रतिबल एक सतह पर संपीड़न से दूसरी पर तनाव तक रैखिक बदलता है।' },
      },
      {
        title: { en: 'Integrate Internal Resisting Moment M', hi: 'आंतरिक प्रतिरोधी आघूर्ण M का समाकलन' },
        equation: 'M = ∫ (σ·dA)·y = (E / R) · ∫ y² dA = (E / R) · I   ⇒   M / I = σ / y = E / R',
        note: { en: 'Section modulus Z = I / y_max determines bending strength: σ_max = M / Z.', hi: 'परिच्छेद मापांक Z = I / y_max बंकन सामर्थ्य तय करता है।' },
      },
    ],
    markingScheme: [
      { en: 'Rectangular beam shear stress: τ_max = 1.5 · τ_avg; Circular beam: τ_max = (4/3) · τ_avg.', hi: 'आयताकार बीम: τ_max = 1.5·τ_avg; वृत्ताकार बीम: τ_max = (4/3)·τ_avg।' },
    ],
  },
  {
    id: 'deriv-mohr-circle',
    simId: 'mohrs-circle',
    chapterNumber: 7,
    classLevel: 'Design & Mechanics',
    marks: 'GATE 2M',
    title: {
      en: 'Principal Stresses & Mohr’s Circle Geometry',
      hi: 'मुख्य प्रतिबल एवं मोहर वृत्त ज्यामिति',
    },
    finalFormula: 'σ₁,₂ = (σ_x+σ_y)/2 ± √[((σ_x−σ_y)/2)² + τ_xy²]',
    diagram: 'mohr-circle',
    assumptions: [
      { en: '2D plane stress element (σ_z = 0) in static equilibrium.', hi: 'स्थैतिक संतुलन में द्वि-विमीय समतल प्रतिबल तत्व।' },
    ],
    steps: [
      {
        title: { en: 'Equilibrium of Inclined Wedge at Angle θ', hi: 'कोण θ पर झुके वेज का संतुलन' },
        equation: 'σ_n = (σ_x+σ_y)/2 + [(σ_x−σ_y)/2]·cos 2θ + τ_xy·sin 2θ',
        note: { en: 'Similarly τ_n = −[(σ_x−σ_y)/2]·sin 2θ + τ_xy·cos 2θ.', hi: 'इसी प्रकार τ_n = −[(σ_x−σ_y)/2]·sin 2θ + τ_xy·cos 2θ।' },
      },
      {
        title: { en: 'Eliminate 2θ to Obtain Circle Equation', hi: '2θ को विलोपित कर वृत्त समीकरण प्राप्त करें' },
        equation: '[σ_n − (σ_x+σ_y)/2]² + τ_n² = [(σ_x−σ_y)/2]² + τ_xy² = R²',
        note: { en: 'Center C = ((σ_x+σ_y)/2, 0) always lies strictly on the horizontal σ-axis!', hi: 'केंद्र C हमेशा क्षैतिज σ-अक्ष पर ही स्थित होता है!' },
      },
      {
        title: { en: 'Principal Planes (τ = 0) & Max Shear Planes (45° away)', hi: 'मुख्य तल व अधिकतम अपरूपण तल' },
        equation: 'σ₁ = C + R,  σ₂ = C − R   |   τ_max = R = (σ₁ − σ₂)/2   |   tan(2θ_p) = 2τ_xy/(σ_x−σ_y)',
        note: { en: 'For pure hydrostatic state (σ_x = σ_y = σ, τ_xy = 0), Mohr’s circle shrinks to a single POINT!', hi: 'द्रवस्थैतिक अवस्था (σ_x = σ_y, τ_xy = 0) में मोहर वृत्त एक बिंदु बन जाता है!' },
      },
    ],
    markingScheme: [
      { en: 'Pure shear (σ_x = σ_y = 0, τ_xy = τ) gives σ₁ = +τ, σ₂ = −τ at 45° — why brittle chalk twists and breaks at 45°!', hi: 'शुद्ध अपरूपण में σ₁ = +τ, σ₂ = −τ (45° पर) — इसलिए भंगुर चाक मरोड़ने पर 45° पर टूटती है!' },
    ],
  },
  {
    id: 'deriv-torsion',
    simId: 'shaft-torsion',
    chapterNumber: 7,
    classLevel: 'Design & Mechanics',
    marks: 'JE Core',
    title: {
      en: 'Torsion of Circular Shafts & Angle of Twist',
      hi: 'वृत्ताकार शाफ्ट का मरोड़ एवं ऐंठन कोण',
    },
    finalFormula: 'T / J = τ / r = G·θ / L   |   τ_max = 16T / (πd³)',
    diagram: 'torsion',
    assumptions: [
      { en: 'Circular cross-section remains circular and plane without warping.', hi: 'वृत्ताकार परिच्छेद बिना टेढ़े हुए समतल व वृत्ताकार बना रहता है।' },
    ],
    steps: [
      {
        title: { en: 'Geometric Shear Strain Compatibility', hi: 'ज्यामितीय अपरूपण विकृति संबंध' },
        equation: 'γ = r · θ / L   ⇒   τ = G · γ = G · θ · r / L',
        note: { en: 'Shear stress τ is zero at shaft axis (r = 0) and maximum at outer surface (r = R).', hi: 'अपरूपण प्रतिबल केंद्र पर शून्य व बाहरी सतह पर अधिकतम होता है।' },
      },
      {
        title: { en: 'Integrate Elementary Torque dT = (τ·dA)·r', hi: 'अल्पांश आघूर्ण का समाकलन' },
        equation: 'T = (G·θ / L) · ∫ r² dA = (G·θ / L) · J   ⇒   T / J = τ / r = G·θ / L',
        note: { en: 'Torsional stiffness = G·J / L; torsional rigidity = G·J.', hi: 'मरोड़ कठोरता G·J/L तथा मरोड़ दृढ़ता G·J होती है।' },
      },
    ],
    markingScheme: [
      { en: 'Combined Bending M & Torsion T: Equivalent Torque T_e = √(M² + T²); Equivalent Moment M_e = ½(M + √(M²+T²)).', hi: 'संयुक्त बंकन व मरोड़: T_e = √(M²+T²) तथा M_e = ½(M + √(M²+T²))।' },
    ],
  },
  {
    id: 'deriv-euler-buckling',
    simId: 'euler-buckling',
    chapterNumber: 7,
    classLevel: 'Design & Mechanics',
    marks: 'GATE 2M',
    title: {
      en: 'Euler’s Critical Buckling Load for Slender Columns',
      hi: 'लंबे स्तंभ के लिए ऑयलर का क्रांतिक बकलिंग भार',
    },
    finalFormula: 'P_cr = π² · E · I_min / L_e²',
    diagram: 'euler-buckling',
    assumptions: [
      { en: 'Perfectly straight, concentrically loaded slender column obeying Hooke’s law.', hi: 'पूर्णतः सीधा, संकेंद्रित भारित लंबा स्तंभ।' },
    ],
    steps: [
      {
        title: { en: 'Bending Moment Equation of Buckled Column', hi: 'बकल हुए स्तंभ का बंकन समीकरण' },
        equation: 'E·I · (d²y / dx²) = −P·y   ⇒   d²y/dx² + (P/EI)·y = 0',
        note: { en: 'General solution is y(x) = A·cos(kx) + B·sin(kx) with k = √(P/EI).', hi: 'व्यापक हल y(x) = A·cos(kx) + B·sin(kx) है।' },
      },
      {
        title: { en: 'Apply Pinned–Pinned Boundary Conditions', hi: 'दोनों पिन सिरों की सीमा शर्तें' },
        equation: 'y(0)=0 ⇒ A=0  |  y(L)=0 ⇒ sin(kL)=0 ⇒ kL = π  ⇒  P_cr = π²EI / L²',
        note: { en: 'Column always buckles about the axis of MINIMUM moment of inertia I_min!', hi: 'स्तंभ सदैव न्यूनतम जड़त्व आघूर्ण I_min वाले अक्ष के परितः झुकता है!' },
      },
    ],
    markingScheme: [
      { en: 'End-Condition Multipliers: Fixed-Free = ¼, Hinged-Hinged = 1, Fixed-Hinged = 2, Fixed-Fixed = 4.', hi: 'सिरा गुणक: मुक्त = ¼, पिन = 1, एक स्थिर-एक पिन = 2, दोनों स्थिर = 4।' },
    ],
  },
  {
    id: 'deriv-pressure-vessel',
    simId: 'pressure-vessel',
    chapterNumber: 8,
    classLevel: 'Design & Mechanics',
    marks: 'JE Core',
    title: {
      en: 'Thin Cylindrical & Spherical Pressure Vessel Stresses',
      hi: 'पतले बेलनाकार व गोलाकार दाब पात्र प्रतिबल',
    },
    finalFormula: 'σ_h = pd/(2t)   |   σ_l = pd/(4t)   |   ε_v = (pd/4tE)(5 − 4ν)',
    diagram: 'pressure-vessel',
    assumptions: [
      { en: 'Thin wall assumption d/t > 20 so radial stress σ_r ≈ 0 across thickness.', hi: 'पतली दीवार शर्त d/t > 20 जिससे त्रिज्यीय प्रतिबल नगण्य है।' },
    ],
    steps: [
      {
        title: { en: 'Bursting vs Resisting Force (Hoop Direction)', hi: 'फटने व प्रतिरोधी बल का संतुलन (परिधीय)' },
        equation: 'p · (d · L) = σ_h · (2 · t · L)   ⇒   σ_h = p·d / (2·t)',
        note: { en: 'Two longitudinal wall strips of thickness t resist internal pressure across projected area d·L.', hi: 'दोनों पार्श्व दीवारें दाब बल p·d·L को रोकती हैं।' },
      },
      {
        title: { en: 'End-Cap Axial Balance (Longitudinal Direction)', hi: 'सिरे का अक्षीय संतुलन (अनुदैर्ध्य)' },
        equation: 'p · (πd²/4) = σ_l · (π·d·t)   ⇒   σ_l = p·d / (4·t)',
        note: { en: 'For a thin sphere of diameter d, symmetry gives σ = pd/(4t) in every direction and ε_v = 3(pd/4tE)(1−ν).', hi: 'गोलाकार पात्र में हर दिशा में σ = pd/(4t) होता है।' },
      },
    ],
    markingScheme: [
      { en: 'SSC/RVUNL JE Classic: Volumetric strain ratio (Cylinder / Sphere) = (5 − 4ν) / [3(1 − ν)].', hi: 'बेलन की आयतन विकृति ε_v = (pd/4tE)(5−4ν) और गोले की 3(pd/4tE)(1−ν)।' },
    ],
  },
  {
    id: 'deriv-helical-spring',
    simId: 'helical-spring',
    chapterNumber: 8,
    classLevel: 'Design & Mechanics',
    marks: 'JE Core',
    title: {
      en: 'Close-Coiled Helical Spring Stress & Stiffness',
      hi: 'सघन-कुंडलित हेलिकल स्प्रिंग प्रतिबल व कठोरता',
    },
    finalFormula: 'τ = K_w·8FD/(πd³)   |   δ = 8FD³n/(Gd⁴)   |   k = Gd⁴/(8D³n)',
    diagram: 'helical-spring',
    assumptions: [
      { en: 'Helix angle < 10° so coil wire experiences predominantly pure torsion T = F·D/2.', hi: 'हेलिक्स कोण < 10° जिससे तार पर मुख्यतः शुद्ध मरोड़ T = FD/2 लगता है।' },
    ],
    steps: [
      {
        title: { en: 'Torsional Stress & Wahl Correction Factor', hi: 'मरोड़ प्रतिबल व वाहल संशोधन गुणांक' },
        equation: 'τ_torsion = 16(F·D/2)/(πd³) = 8FD/(πd³)   |   K_w = (4C−1)/(4C−4) + 0.615/C',
        note: { en: 'Spring index C = D/d is typically kept between 4 and 12 in machine design.', hi: 'स्प्रिंग सूचकांक C = D/d सामान्यतः 4 से 12 के बीच रखा जाता है।' },
      },
      {
        title: { en: 'Strain Energy (Castigliano) → Axial Deflection δ', hi: 'विकृति ऊर्जा से अक्षीय विक्षेप δ' },
        equation: 'U = T²·L / (2GJ) = (F·D/2)²·(πDn) / [2G·(πd⁴/32)]  ⇒  δ = ∂U/∂F = 8FD³n / (Gd⁴)',
        note: { en: 'Series springs: 1/k_eq = 1/k₁ + 1/k₂; Parallel springs: k_eq = k₁ + k₂.', hi: 'श्रेणीक्रम में 1/k = 1/k₁+1/k₂ तथा समानांतर में k = k₁+k₂।' },
      },
    ],
    markingScheme: [
      { en: 'If spring wire diameter d is doubled, stiffness k increases by 2⁴ = 16 times!', hi: 'तार का व्यास d दोगुना करने पर कठोरता k, 2⁴ = 16 गुना बढ़ जाती है!' },
    ],
  },
  {
    id: 'deriv-vibration',
    simId: 'damped-vibration',
    chapterNumber: 9,
    classLevel: 'Machines & Production',
    marks: 'GATE 2M',
    title: {
      en: 'Damped SDOF Vibration, Logarithmic Decrement & Isolation',
      hi: 'अवमंदित कंपन, लघुगणकीय ह्रास व विलगन शर्त',
    },
    finalFormula: 'δ = ln(x₁/x₂) = 2πζ / √(1−ζ²)   |   Isolation: ω / ω_n > √2',
    diagram: 'vibration',
    assumptions: [
      { en: 'Linear spring k, viscous damper c, and rigid mass m.', hi: 'रैखिक स्प्रिंग k, श्यान डैम्पर c और दृढ़ द्रव्यमान m।' },
    ],
    steps: [
      {
        title: { en: 'Characteristic Roots of m·ẍ + c·ẋ + k·x = 0', hi: 'अभिलाक्षणिक मूल ज्ञात करें' },
        equation: 's = −ζ·ω_n ± i·ω_n·√(1 − ζ²)   where   ω_n = √(k/m),  c_c = 2√(km)',
        note: { en: 'Damped frequency ω_d = ω_n·√(1 − ζ²) is always slightly lower than natural frequency ω_n.', hi: 'अवमंदित आवृत्ति ω_d सदैव प्राकृतिक आवृत्ति ω_n से कम होती है।' },
      },
      {
        title: { en: 'Logarithmic Decrement Over n Cycles', hi: 'n चक्रों में लघुगणकीय ह्रास' },
        equation: 'δ = (1/n)·ln(x₀ / x_n) = 2πζ / √(1 − ζ²) ≈ 2πζ  (small ζ)',
        note: { en: 'Allows experimental measurement of damping ratio ζ directly from free-decay peak amplitudes.', hi: 'मुक्त क्षय आयामों से सीधे अवमंदन अनुपात ζ निकाला जाता है।' },
      },
      {
        title: { en: 'Force Transmissibility Crossing Point', hi: 'बल संचरणशीलता का संक्रमण बिंदु' },
        equation: 'TR = √[1+(2ζr)²] / √[(1−r²)²+(2ζr)²] = 1  ⇒  (1−r²)² = 1  ⇒  r = √2',
        note: { en: 'Every damping curve passes through (r = √2, TR = 1). Isolation requires r > √2!', hi: 'सभी अवमंदन वक्र (r = √2, TR = 1) से गुजरते हैं; विलगन हेतु r > √2 आवश्यक है।' },
      },
    ],
    markingScheme: [
      { en: 'GATE Classic: For r > √2, increasing damping ζ INCREASES transmitted force (worse isolation)!', hi: 'GATE प्रश्न: r > √2 पर डैम्पिंग बढ़ाने से संचरित बल बढ़ जाता है!' },
    ],
  },
  {
    id: 'deriv-merchant',
    simId: 'merchant-cutting',
    chapterNumber: 10,
    classLevel: 'Machines & Production',
    marks: 'GATE 2M',
    title: {
      en: 'Merchant’s Circle Orthogonal Cutting & Shear Angle',
      hi: 'मर्चेंट वृत्त लंबवत कर्तन एवं अपरूपण कोण',
    },
    finalFormula: 'tan φ = r·cos α / (1 − r·sin α)   |   2φ + β − α = 90°',
    diagram: 'merchant',
    assumptions: [
      { en: 'Continuous ribbon chip with sharp tool and zero built-up edge (2D orthogonal cut).', hi: 'तीक्ष्ण उपकरण से सतत चिप और कोई बिल्ट-अप एज नहीं।' },
    ],
    steps: [
      {
        title: { en: 'Shear Plane Length Geometry → tan φ', hi: 'अपरूपण तल ज्यामिति से tan φ' },
        equation: 'l_s = t₁ / sin φ = t₂ / cos(φ − α)  ⇒  r = t₁/t₂ = sin φ / cos(φ − α)  ⇒  tan φ = r·cos α / (1 − r·sin α)',
        note: { en: 'Shear strain in chip γ_s = cot φ + tan(φ − α).', hi: 'चिप में अपरूपण विकृति γ_s = cot φ + tan(φ − α) होती है।' },
      },
      {
        title: { en: 'Resolve Resultant R Along Tool Face & Shear Plane', hi: 'परिणामी बल R का वियोजन' },
        equation: 'F_c = τ_s · (b·t₁) · cos(β − α) / [sin φ · cos(φ + β − α)]',
        note: { en: 'Cutting force F_c and thrust force F_t form a right triangle whose hypotenuse is the diameter R of Merchant’s Circle.', hi: 'कर्तन बल F_c और थ्रस्ट बल F_t मर्चेंट वृत्त के व्यास R के समकोण घटक हैं।' },
      },
      {
        title: { en: 'Minimum Energy Principle dF_c / dφ = 0', hi: 'न्यूनतम ऊर्जा सिद्धांत dF_c / dφ = 0' },
        equation: 'cos(2φ + β − α) = 0   ⇒   2φ + β − α = 90°',
        note: { en: 'Modified Lee–Shaffer relation is φ + β − α = 45°.', hi: 'ली-शेफर समीकरण φ + β − α = 45° होता है।' },
      },
    ],
    markingScheme: [
      { en: 'GATE Numerical Staple: Velocity triangle V_s = V·cos α / cos(φ − α) and V_c = r·V.', hi: 'वेग त्रिभुज: चिप वेग V_c = r·V और अपरूपण वेग V_s = V·cos α / cos(φ−α)।' },
    ],
  },
];
