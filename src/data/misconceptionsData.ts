import { BilingualText } from '../types/physics';

export interface PhysicsMisconception {
  id: string;
  category: 'Thermal & Fluid' | 'SOM & Design' | 'IC Engines & TOM' | 'Manufacturing';
  title: BilingualText;
  wrongStatement: BilingualText;
  studentTrap: BilingualText;
  whyWrong: BilingualText;
  correctLaw: BilingualText;
  quickCheck: BilingualText;
  simId: string;
}

export const PHYSICS_MISCONCEPTIONS: PhysicsMisconception[] = [
  {
    id: 'm-otto-diesel-same-r',
    category: 'IC Engines & TOM',
    title: { en: 'Otto vs Diesel Efficiency: Same r vs Same Peak P & T', hi: 'ऑटो बनाम डीजल दक्षता: समान r बनाम समान अधिकतम P व T' },
    wrongStatement: {
      en: '“Diesel engines are ALWAYS more efficient than Otto engines at the same compression ratio r.”',
      hi: '“समान संपीड़न अनुपात r पर भी डीजल चक्र हमेशा ऑटो चक्र से अधिक दक्ष होता है।”',
    },
    studentTrap: { en: 'Confusing real diesel engines (high r = 18) with thermodynamic comparison at equal r.', hi: 'वास्तविक उच्च-r डीजल इंजन की तुलना समान-r चक्र से कर देना।' },
    whyWrong: {
      en: 'At the SAME compression ratio r, the Diesel cut-off factor [(ρ^γ−1)/(γ(ρ−1))] is > 1, which REDUCES efficiency compared to Otto! Real diesel engines beat petrol engines only because they run at much higher compression ratios (16–22 vs 8–10) without knocking.',
      hi: 'समान r पर डीजल का कट-ऑफ गुणक > 1 होने से η_Diesel < η_Otto होती है। वास्तविक डीजल इंजन केवल उच्च r के कारण अधिक दक्ष होते हैं।',
    },
    correctLaw: {
      en: 'Same r: η_Otto > η_Dual > η_Diesel.  Same Max P & Max T: η_Diesel > η_Dual > η_Otto.',
      hi: 'समान r: η_Otto > η_Dual > η_Diesel | समान अधिकतम P व T: η_Diesel > η_Dual > η_Otto।',
    },
    quickCheck: { en: 'Tested repeatedly in RVUNL JE, SSC JE, RRB JE, and GATE ME!', hi: 'RVUNL JE, SSC JE, RRB JE और GATE ME का सबसे लोकप्रिय प्रश्न!' },
    simId: 'otto-diesel-cycle',
  },
  {
    id: 'm-carnot-celsius',
    category: 'Thermal & Fluid',
    title: { en: 'Using °C Instead of Kelvin in Carnot Efficiency', hi: 'कार्नो दक्षता में केल्विन की जगह °C रख देना' },
    wrongStatement: {
      en: '“A Carnot engine working between 400°C and 100°C has efficiency η = 1 − 100/400 = 75%.”',
      hi: '“400°C और 100°C के बीच कार्यरत कार्नो इंजन की दक्षता 1 − 100/400 = 75% है।”',
    },
    studentTrap: { en: 'Forgetting to add 273.15 before taking temperature ratios.', hi: 'ताप अनुपात लेने से पहले 273.15 जोड़ना भूल जाना।' },
    whyWrong: {
      en: 'Thermodynamic temperature ratios are ONLY valid on the absolute Kelvin scale. Converting: T_H = 673 K, T_L = 373 K ⇒ η = 1 − 373/673 = 44.6% (not 75%!).',
      hi: 'ऊष्मागतिकी अनुपात केवल परम केल्विन पैमाने पर मान्य हैं। 673 K व 373 K रखने पर सही उत्तर 44.6% आता है!',
    },
    correctLaw: {
      en: 'Always convert T(K) = T(°C) + 273.15 in Carnot η, COP, Ideal Gas Law, and Stefan-Boltzmann T⁴!',
      hi: 'कार्नो η, COP, आदर्श गैस व विकिरण T⁴ में सदैव केल्विन (K) का प्रयोग करें।',
    },
    quickCheck: { en: 'Only temperature DIFFERENCES (ΔT = T₁ − T₂) have the same value in °C and K.', hi: 'केवल तापांतर ΔT का मान °C और K में समान होता है।' },
    simId: 'carnot-cycle',
  },
  {
    id: 'm-critical-insulation',
    category: 'Thermal & Fluid',
    title: { en: 'Does Adding Insulation Always Reduce Heat Loss?', hi: 'क्या इंसुलेशन बढ़ाने से ऊष्मा हानि हमेशा घटती है?' },
    wrongStatement: {
      en: '“Wrapping more insulation around any pipe or electrical wire ALWAYS decreases heat transfer to air.”',
      hi: '“किसी भी पाइप या तार पर अधिक इंसुलेशन चढ़ाने से ऊष्मा हानि सदैव कम होती है।”',
    },
    studentTrap: { en: 'Ignoring outer convection surface area 2πrL growing as radius increases.', hi: 'त्रिज्या बढ़ने पर बाहरी संवहन क्षेत्रफल 2πrL के बढ़ने को नजरअंदाज करना।' },
    whyWrong: {
      en: 'Below critical radius r_c = k/h (cylinder) or 2k/h (sphere), adding insulation lowers outer convection resistance FASTER than it raises conduction resistance—so heat loss INCREASES until r = r_c!',
      hi: 'क्रांतिक त्रिज्या r_c = k/h से कम त्रिज्या पर इंसुलेशन लगाने से संवहन प्रतिरोध तेजी से घटता है और ऊष्मा हानि बढ़ती है!',
    },
    correctLaw: {
      en: 'At r = r_c = k/h, total thermal resistance is MINIMUM and heat transfer is MAXIMUM!',
      hi: 'r = r_c = k/h पर कुल प्रतिरोध न्यूनतम तथा ऊष्मा अंतरण अधिकतम होता है!',
    },
    quickCheck: { en: 'Thin copper wires (r₁ < r_c) cool better with PVC insulation; large steam pipes (r₁ > r_c) conserve heat.', hi: 'पतले तार (r₁ < r_c) इंसुलेशन से बेहतर ठंडे होते हैं; बड़े भाप पाइप (r₁ > r_c) ऊष्मा बचाते हैं।' },
    simId: 'composite-conduction',
  },
  {
    id: 'm-lmtd-counterflow',
    category: 'Thermal & Fluid',
    title: { en: 'Can Cold Fluid Leave Hotter Than Hot Fluid Exit?', hi: 'क्या ठंडा द्रव गर्म द्रव के निकास ताप से अधिक गर्म हो सकता है?' },
    wrongStatement: {
      en: '“In any heat exchanger, the cold fluid outlet temperature T_c,out can NEVER exceed the hot fluid outlet T_h,out.”',
      hi: '“किसी भी हीट एक्सचेंजर में ठंडे द्रव का निकास ताप कभी गर्म द्रव के निकास ताप से अधिक नहीं हो सकता।”',
    },
    studentTrap: { en: 'Thinking only of parallel-flow heat exchangers.', hi: 'केवल समानांतर प्रवाह (parallel-flow) के बारे में सोचना।' },
    whyWrong: {
      en: 'In a COUNTER-FLOW heat exchanger, the leaving cold fluid exchanges heat with the incoming hottest fluid (T_h,in), so T_c,out can easily exceed T_h,out (temperature cross) without violating the 2nd Law!',
      hi: 'प्रति-प्रवाह (counter-flow) में निकलता ठंडा द्रव सबसे गर्म प्रवेशित द्रव से ऊष्मा लेता है, अतः T_c,out > T_h,out संभव है।',
    },
    correctLaw: {
      en: 'Parallel flow: T_c,out < T_h,out always. Counter-flow: T_c,out > T_h,out is possible & gives higher LMTD!',
      hi: 'समानांतर: T_c,out < T_h,out सदैव। प्रति-प्रवाह: T_c,out > T_h,out संभव व LMTD उच्चतम!',
    },
    quickCheck: { en: 'Exception: For a condenser or boiler (constant-T phase change), parallel and counter-flow give identical LMTD.', hi: 'अपवाद: संघनित्र/बॉयलर में दोनों का LMTD बराबर होता है।' },
    simId: 'heat-exchanger-lmtd',
  },
  {
    id: 'm-pelton-180',
    category: 'Thermal & Fluid',
    title: { en: 'Why Pelton Buckets Deflect by 165° Instead of 180°', hi: 'पेल्टन बकेट 180° की बजाय 165° विक्षेपण क्यों रखते हैं?' },
    wrongStatement: {
      en: '“Since η_max = (1 + cos φ)/2 peaks at φ = 0° (180° deflection), real Pelton wheels are built with 180° buckets.”',
      hi: '“चूँकि φ = 0° (180°) पर दक्षता 100% है, इसलिए वास्तविक पेल्टन बकेट 180° के बनाए जाते हैं।”',
    },
    studentTrap: { en: 'Forgetting physical interference with the following bucket on the wheel.', hi: 'अगले आने वाले बकेट से टकराव की अनदेखी करना।' },
    whyWrong: {
      en: 'If water reversed exactly 180°, the exiting jet would slam straight into the back of the oncoming bucket, creating a braking torque and ruining efficiency!',
      hi: 'यदि जल ठीक 180° मुड़े, तो वह पीछे आते अगले बकेट से टकराकर ब्रेक बल पैदा कर देगा!',
    },
    correctLaw: {
      en: 'Practical Pelton deflection angle is 160°–165° (exit vane angle φ = 15°–20°) at speed ratio u/V₁ ≈ 0.45–0.50.',
      hi: 'व्यावहारिक पेल्टन विक्षेपण कोण 160°–165° (φ = 15°–20°) रखा जाता है।',
    },
    quickCheck: { en: 'Optimal jet-to-wheel speed ratio is u = V₁ / 2 for maximum hydraulic efficiency.', hi: 'अधिकतम द्रवीय दक्षता के लिए बकेट चाल u = V₁/2 होती है।' },
    simId: 'pelton-turbine',
  },
  {
    id: 'm-euler-yield',
    category: 'SOM & Design',
    title: { en: 'Does Stronger Yield Steel Increase Euler Buckling Load?', hi: 'क्या उच्च पराभव सामर्थ्य से ऑयलर बकलिंग भार बढ़ता है?' },
    wrongStatement: {
      en: '“Replacing mild steel (S_y = 250 MPa) with high-strength alloy steel (S_y = 750 MPa) triples the buckling load of a long slender column.”',
      hi: '“माइल्ड स्टील की जगह उच्च सामर्थ्य अलॉय स्टील लगाने से लंबे स्तंभ का बकलिंग भार 3 गुना बढ़ जाता है।”',
    },
    studentTrap: { en: 'Confusing elastic instability (governed by E) with material yielding (governed by S_y).', hi: 'प्रत्यास्थ बकलिंग (E) और पराभव सामर्थ्य (S_y) में भ्रम।' },
    whyWrong: {
      en: 'Euler’s load P_cr = π²·E·I_min / L_e² depends ONLY on Young’s Modulus E (nearly identical ~205 GPa for ALL steels!), geometry I_min, and effective length L_e—NOT on yield strength S_y!',
      hi: 'ऑयलर भार P_cr = π²EI/L_e² केवल यंग मापांक E पर निर्भर है (जो सभी स्टील हेतु ~205 GPa समान है), S_y पर नहीं!',
    },
    correctLaw: {
      en: 'Long slender columns fail by elastic buckling (depend on E & I_min); short columns fail by crushing (depend on S_y).',
      hi: 'लंबे स्तंभ प्रत्यास्थ बकलिंग (E, I_min) से और छोटे स्तंभ संपीड़न पराभव (S_y) से विफल होते हैं।',
    },
    quickCheck: { en: 'To raise Euler load, switch to a hollow circular/I-section (higher I_min) or fix the column ends (4× load)!', hi: 'बकलिंग भार बढ़ाने हेतु खोखला/I-खंड चुनें या सिरे स्थिर (4× भार) करें!' },
    simId: 'euler-buckling',
  },
  {
    id: 'm-hollow-solid-shaft',
    category: 'SOM & Design',
    title: { en: 'Hollow vs Solid Shaft of Equal Weight & Material', hi: 'समान भार की खोखली बनाम ठोस शाफ्ट' },
    wrongStatement: {
      en: '“A solid steel shaft is stronger in torsion than a hollow steel shaft of the exact same mass per meter.”',
      hi: '“समान द्रव्यमान प्रति मीटर के लिए ठोस शाफ्ट खोखली शाफ्ट से अधिक मरोड़ सहन करती है।”',
    },
    studentTrap: { en: 'Forgetting that core material near r = 0 carries almost zero shear stress.', hi: 'यह भूलना कि केंद्र (r = 0) के पास का पदार्थ लगभग शून्य प्रतिबल सहता है।' },
    whyWrong: {
      en: 'In torsion, shear stress τ = Tr/J is zero at the center and highest at the outer rim. Moving metal outward into a hollow ring increases outer diameter D and polar modulus Z_p = J/R dramatically!',
      hi: 'मरोड़ में प्रतिबल केंद्र पर शून्य व बाहरी सतह पर अधिकतम होता है। धातु को बाहर रखने से ध्रुवीय मापांक Z_p बहुत बढ़ जाता है!',
    },
    correctLaw: {
      en: 'For identical weight, length, and material: Torque capacity T_hollow / T_solid = (1 + k²) / √(1 − k²) > 1 always!',
      hi: 'समान भार के लिए खोखली शाफ्ट की मरोड़ सामर्थ्य सदैव ठोस शाफ्ट से अधिक होती है!',
    },
    quickCheck: { en: 'Same reason truck propeller shafts and bicycle frames are hollow tubes, not solid bars!', hi: 'इसी कारण प्रोपेलर शाफ्ट व साइकिल फ्रेम खोखली नलियों के बने होते हैं!' },
    simId: 'shaft-torsion',
  },
  {
    id: 'm-thin-cylinder-shear',
    category: 'SOM & Design',
    title: { en: 'Absolute Max Shear Stress in a Thin Cylindrical Vessel', hi: 'पतले बेलनाकार दाब पात्र में निरपेक्ष अधिकतम अपरूपण प्रतिबल' },
    wrongStatement: {
      en: '“In a thin cylindrical pressure vessel, maximum shear stress anywhere in the wall is (σ_h − σ_l)/2 = pd/(8t).”',
      hi: '“पतले बेलनाकार पात्र में अधिकतम अपरूपण प्रतिबल (σ_h − σ_l)/2 = pd/(8t) होता है।”',
    },
    studentTrap: { en: 'Forgetting the 3rd principal stress σ₃ = σ_r ≈ 0 in 3D Mohr’s circle!', hi: '3D मोहर वृत्त में तीसरे मुख्य प्रतिबल σ₃ = 0 को भूल जाना!' },
    whyWrong: {
      en: 'pd/(8t) is only the IN-PLANE maximum shear stress. Because radial stress σ₃ ≈ 0, the absolute 3D maximum shear stress is (σ_max − σ_min)/2 = (σ_h − 0)/2 = pd/(4t)—DOUBLE the in-plane value!',
      hi: 'pd/(8t) केवल समतल में अधिकतम अपरूपण है; σ₃ = 0 लेने पर निरपेक्ष 3D अधिकतम अपरूपण (σ_h − 0)/2 = pd/(4t) होता है!',
    },
    correctLaw: {
      en: 'In-plane τ_max = pd/(8t)  |  Absolute 3D τ_max = pd/(4t)  (classic GATE ME 2-mark question!).',
      hi: 'समतल τ_max = pd/(8t) | निरपेक्ष 3D τ_max = pd/(4t) (GATE ME का प्रसिद्ध प्रश्न!)।',
    },
    quickCheck: { en: 'In a thin SPHERE (σ₁ = σ₂ = pd/4t, σ₃ = 0), in-plane shear = 0, yet 3D τ_max = pd/(8t)!', hi: 'पतले गोले में समतल अपरूपण = 0, परंतु 3D τ_max = pd/(8t) होता है!' },
    simId: 'pressure-vessel',
  },
  {
    id: 'm-spring-cut-half',
    category: 'SOM & Design',
    title: { en: 'Cutting a Helical Spring into Two Equal Halves', hi: 'हेलिकल स्प्रिंग को दो बराबर टुकड़ों में काटना' },
    wrongStatement: {
      en: '“Cutting a spring of stiffness k in half gives two weaker springs, each of stiffness k/2.”',
      hi: '“कठोरता k वाली स्प्रिंग को आधा काटने पर प्रत्येक टुकड़े की कठोरता k/2 रह जाती है।”',
    },
    studentTrap: { en: 'Confusing cutting a spring with connecting two full springs in series.', hi: 'स्प्रिंग काटने को दो स्प्रिंग श्रेणीक्रम में जोड़ने से भ्रमित करना।' },
    whyWrong: {
      en: 'Spring stiffness k = G·d⁴ / (8·D³·n) is INVERSELY proportional to the number of active coils n. Halving n makes each half TWICE as stiff (2k)!',
      hi: 'कठोरता k = Gd⁴/(8D³n) सक्रिय फेरों n के व्युत्क्रमानुपाती है। n आधा करने पर कठोरता दोगुनी (2k) हो जाती है!',
    },
    correctLaw: {
      en: 'Cutting a spring into N equal pieces gives each piece stiffness N·k; placing both halves in parallel yields 4k!',
      hi: 'N बराबर टुकड़े करने पर प्रत्येक की कठोरता N·k तथा दोनों आधे टुकड़े समानांतर लगाने पर 4k मिलती है!',
    },
    quickCheck: { en: 'Verify: Two springs of 2k back in series give (2k × 2k)/(2k + 2k) = k (original spring!).', hi: 'जाँच: 2k की दो स्प्रिंग श्रेणीक्रम में वापस मूल कठोरता k देती हैं!' },
    simId: 'helical-spring',
  },
  {
    id: 'm-vibration-damping-isolation',
    category: 'IC Engines & TOM',
    title: { en: 'Does More Damping Always Improve Vibration Isolation?', hi: 'क्या अधिक डैम्पिंग हमेशा कंपन विलगन बेहतर बनाती है?' },
    wrongStatement: {
      en: '“Adding heavier damping ζ to a machine isolator ALWAYS reduces the force transmitted to the floor.”',
      hi: '“मशीन आइसोलेटर में अवमंदन ζ बढ़ाने से फर्श पर जाने वाला कंपन बल सदैव कम होता है।”',
    },
    studentTrap: { en: 'Assuming damping helps equally below and above frequency ratio r = √2.', hi: 'r < √2 और r > √2 दोनों क्षेत्रों में डैम्पिंग का समान प्रभाव मान लेना।' },
    whyWrong: {
      en: 'Damping reduces peak response near resonance (r < √2), BUT in the isolation zone (r = ω/ω_n > √2), adding damping actually INCREASES transmissibility TR because the damper force c·ω·X grows with frequency!',
      hi: 'अनुनाद (r < √2) पर डैम्पिंग लाभकारी है, पर विलगन क्षेत्र (r > √2) में डैम्पिंग बढ़ाने से संचरित बल TR बढ़ जाता है!',
    },
    correctLaw: {
      en: 'Isolation (TR < 1) occurs ONLY for r > √2 (1.414), where LOW damping gives the best floor isolation.',
      hi: 'विलगन (TR < 1) केवल r > √2 पर होता है और यहाँ कम डैम्पिंग बेहतर विलगन देती है।',
    },
    quickCheck: { en: 'All TR curves intersect cleanly at (r = √2, TR = 1) regardless of damping ratio ζ!', hi: 'सभी TR वक्र (r = √2, TR = 1) बिंदु पर एक-दूसरे को काटते हैं।' },
    simId: 'damped-vibration',
  },
  {
    id: 'm-blanking-piercing-clearance',
    category: 'Manufacturing',
    title: { en: 'Die vs Punch Clearance in Blanking & Piercing', hi: 'ब्लैंकिंग व पियर्सिंग में डाई बनाम पंच क्लीयरेंस' },
    wrongStatement: {
      en: '“In both blanking and piercing, the punch is always made smaller than the nominal size by 2c.”',
      hi: '“ब्लैंकिंग और पियर्सिंग दोनों में पंच को नाममात्र आकार से 2c छोटा बनाया जाता है।”',
    },
    studentTrap: { en: 'Not distinguishing which piece (slug vs sheet hole) is the final desired product.', hi: 'वांछित उत्पाद (ब्लैंक बनाम शीट का छेद) में अंतर न करना।' },
    whyWrong: {
      en: 'In BLANKING, the cut-out disc is the product, so the DIE matches exact blank size D and clearance is subtracted from the PUNCH (D − 2c). In PIERCING (punching), the HOLE in the sheet is the product, so the PUNCH matches exact hole size d and clearance is added to the DIE (d + 2c)!',
      hi: 'ब्लैंकिंग में कटा टुकड़ा उत्पाद है, अतः डाई = D व पंच = D−2c; पियर्सिंग में छेद उत्पाद है, अतः पंच = d व डाई = d+2c!',
    },
    correctLaw: {
      en: 'Mnemonic: “Blanking → Clearance on Punch (D−2c); Piercing → Clearance on Die (d+2c).”',
      hi: 'सूत्र: ब्लैंकिंग में क्लीयरेंस पंच पर; पियर्सिंग में क्लीयरेंस डाई पर!',
    },
    quickCheck: { en: 'Shear is provided on the DIE in blanking and on the PUNCH in piercing to keep the product flat!', hi: 'उत्पाद को समतल रखने हेतु ब्लैंकिंग में डाई पर व पियर्सिंग में पंच पर शियर दिया जाता है!' },
    simId: 'rolling-sheetmetal',
  },
  {
    id: 'm-chvorinov-sphere',
    category: 'Manufacturing',
    title: { en: 'Which Casting Shape Solidifies Last (Best Riser)?', hi: 'कौन-सी कास्टिंग आकृति सबसे देर से जमती है?' },
    wrongStatement: {
      en: '“For the same molten metal volume, a flat plate and a sphere solidify in nearly the same time.”',
      hi: '“समान पिघली धातु के आयतन के लिए चपटी प्लेट और गोला लगभग समान समय में जमते हैं।”',
    },
    studentTrap: { en: 'Ignoring the squared surface-area denominator in Chvorinov’s rule t_s = k(V/A)².', hi: 'श्वोरिनोव नियम t_s = k(V/A)² में पृष्ठ क्षेत्रफल के वर्ग को भूलना।' },
    whyWrong: {
      en: 'Chvorinov’s solidification time scales with (V/A)². A sphere has the MINIMUM surface area A for a given volume V, so a sphere stays molten longest—while a thin plate with huge area freezes first!',
      hi: 'समान आयतन हेतु गोले का पृष्ठ क्षेत्रफल A न्यूनतम होता है, अतः (V/A)² अधिकतम होने से गोला सबसे देर से जमता है!',
    },
    correctLaw: {
      en: 'Solidification time order for equal V: Sphere > Cylinder (H=D) > Cube > Flat Plate.',
      hi: 'समान आयतन पर जमने के समय का क्रम: गोला > बेलन (H=D) > घन > चपटी प्लेट।',
    },
    quickCheck: { en: 'Modulus of riser (V/A)_riser must always exceed (V/A)_casting so the riser feeds liquid metal last!', hi: 'राइजर का मॉड्यूलस (V/A) हमेशा कास्टिंग से अधिक होना चाहिए!' },
    simId: 'casting-welding',
  },
];
