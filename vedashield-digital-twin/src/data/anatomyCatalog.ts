export type OrganId =
  | 'brain'
  | 'thymus'
  | 'trachea'
  | 'esophagus'
  | 'right_lung'
  | 'left_lung'
  | 'heart'
  | 'aorta_vena_cava'
  | 'diaphragm'
  | 'liver'
  | 'gallbladder'
  | 'stomach'
  | 'duodenum'
  | 'pancreas'
  | 'spleen'
  | 'large_intestine'
  | 'small_intestine'
  | 'appendix'
  | 'left_kidney'
  | 'right_kidney'
  | 'adrenal_glands'
  | 'ureters'
  | 'thoracic_spine'
  | 'lumbar_spine'
  | 'ribs'
  | 'pelvis';

export type CavityKey = 'thorax' | 'abdomen' | 'renal' | 'skeletal';
export type SystemLayerKey =
  | 'skin'
  | 'skeletal'
  | 'cardiopulmonary'
  | 'digestive'
  | 'renal'
  | 'vascular';

export type RegionPresetKey = 'full_body' | 'thorax' | 'abdomen' | 'renal' | 'skeletal';

export interface OrganCatalogItem {
  id: OrganId;
  nameEn: string;
  nameHi: string;
  scientificName: string;
  cavity: CavityKey;
  systemLayer: Exclude<SystemLayerKey, 'skin'>;
  position: [number, number, number];
  explodeVector: [number, number, number];
  cameraFocus: {
    position: [number, number, number];
    target: [number, number, number];
  };
  calloutOffset: [number, number, number];
  baseColor: string;
  roughness: number;
  metalness: number;
  summaryEn: string;
  summaryHi: string;
  supportsCrossSection?: boolean;
  optionalGlbPath?: string;
}

export const REGION_PRESETS: Record<
  RegionPresetKey,
  {
    key: RegionPresetKey;
    labelEn: string;
    labelHi: string;
    cameraPos: [number, number, number];
    cameraTarget: [number, number, number];
    boxCenter: [number, number, number];
    boxSize: [number, number, number];
  }
> = {
  full_body: {
    key: 'full_body',
    labelEn: 'Full Body',
    labelHi: 'संपूर्ण शरीर',
    cameraPos: [0, 0.92, 2.25],
    cameraTarget: [0, 0.90, 0],
    boxCenter: [0, 0.92, 0],
    boxSize: [0.68, 1.62, 0.42],
  },
  thorax: {
    key: 'thorax',
    labelEn: 'Thorax',
    labelHi: 'वक्ष (छाती)',
    cameraPos: [0.08, 1.30, 0.68],
    cameraTarget: [0, 1.25, 0.01],
    boxCenter: [0, 1.26, 0.01],
    boxSize: [0.42, 0.36, 0.28],
  },
  abdomen: {
    key: 'abdomen',
    labelEn: 'Abdomen',
    labelHi: 'उदर (पेट)',
    cameraPos: [0.06, 1.03, 0.66],
    cameraTarget: [0, 1.00, 0.02],
    boxCenter: [0, 1.00, 0.02],
    boxSize: [0.40, 0.32, 0.28],
  },
  renal: {
    key: 'renal',
    labelEn: 'Renal',
    labelHi: 'गुर्दे व मूत्र तंत्र',
    cameraPos: [0.0, 1.05, -0.68],
    cameraTarget: [0, 1.02, -0.05],
    boxCenter: [0, 1.02, -0.05],
    boxSize: [0.34, 0.28, 0.22],
  },
  skeletal: {
    key: 'skeletal',
    labelEn: 'Skeletal',
    labelHi: 'कंकाल तंत्र',
    cameraPos: [0.55, 1.05, 1.55],
    cameraTarget: [0, 0.98, 0],
    boxCenter: [0, 0.98, 0],
    boxSize: [0.52, 1.25, 0.34],
  },
};

export const ANATOMY_CATALOG: Record<OrganId, OrganCatalogItem> = {
  brain: {
    id: 'brain',
    nameEn: 'Brain / Neuro-Metabolic',
    nameHi: 'मस्तिष्क (दिमाग)',
    scientificName: 'Encephalon',
    cavity: 'thorax',
    systemLayer: 'cardiopulmonary',
    position: [0.0, 1.60, -0.01],
    explodeVector: [0.0, 0.28, 0.04],
    cameraFocus: { position: [0.10, 1.62, 0.48], target: [0.0, 1.60, -0.01] },
    calloutOffset: [0.22, 0.08, 0.04],
    baseColor: '#e58e99',
    roughness: 0.34,
    metalness: 0.04,
    summaryEn: 'Central neuro-metabolic hub sensitive to Vitamin B12, Vitamin D3, and blood glucose balance.',
    summaryHi: 'मस्तिष्क व तंत्रिका केंद्र जो विटामिन B12, D3 और ब्लड शुगर से प्रभावित होता है।',
  },
  // THORAX
  thymus: {
    id: 'thymus',
    nameEn: 'Thymus Gland',
    nameHi: 'थाइमस ग्रंथि',
    scientificName: 'Thymus',
    cavity: 'thorax',
    systemLayer: 'cardiopulmonary',
    position: [0.0, 1.37, 0.05],
    explodeVector: [0.0, 0.14, 0.26],
    cameraFocus: { position: [0.08, 1.38, 0.44], target: [0.0, 1.37, 0.05] },
    calloutOffset: [-0.22, 0.08, 0.04],
    baseColor: '#d4a373',
    roughness: 0.42,
    metalness: 0.04,
    summaryEn: 'Upper chest immune organ that matures T-lymphocyte immune cells.',
    summaryHi: 'छाती के ऊपरी भाग की ग्रंथि जो शरीर की प्रतिरक्षा कोशिकाओं को विकसित करती है।',
  },
  trachea: {
    id: 'trachea',
    nameEn: 'Trachea',
    nameHi: 'श्वासनली (ट्रैकिया)',
    scientificName: 'Trachea',
    cavity: 'thorax',
    systemLayer: 'cardiopulmonary',
    position: [0.0, 1.39, 0.01],
    explodeVector: [0.0, 0.16, 0.12],
    cameraFocus: { position: [0.12, 1.40, 0.48], target: [0.0, 1.39, 0.01] },
    calloutOffset: [0.22, 0.10, 0.04],
    baseColor: '#94a3b8',
    roughness: 0.35,
    metalness: 0.08,
    summaryEn: 'Cartilage-ringed windpipe delivering inhaled air to the left and right bronchi.',
    summaryHi: 'कार्टिलेज छल्लों से बनी वायु नली जो सांस की हवा को दोनों फेफड़ों तक पहुंचाती है।',
  },
  esophagus: {
    id: 'esophagus',
    nameEn: 'Esophagus',
    nameHi: 'ग्रासनली (ईसोफेगस)',
    scientificName: 'Oesophagus',
    cavity: 'thorax',
    systemLayer: 'digestive',
    position: [0.01, 1.31, -0.025],
    explodeVector: [0.04, 0.06, -0.18],
    cameraFocus: { position: [0.16, 1.31, 0.50], target: [0.01, 1.31, -0.02] },
    calloutOffset: [0.24, 0.04, 0.0],
    baseColor: '#c07a7a',
    roughness: 0.45,
    metalness: 0.04,
    summaryEn: 'Muscular food conduit passing behind the trachea into the stomach.',
    summaryHi: 'भोजन को मुंह से आमाशय (पेट) तक पहुंचाने वाली मांसपेशीय नली।',
  },
  right_lung: {
    id: 'right_lung',
    nameEn: 'Right Lung',
    nameHi: 'दायां फेफड़ा',
    scientificName: 'Pulmo dexter',
    cavity: 'thorax',
    systemLayer: 'cardiopulmonary',
    position: [-0.09, 1.27, 0.01],
    explodeVector: [-0.26, 0.06, 0.10],
    cameraFocus: { position: [-0.24, 1.29, 0.56], target: [-0.09, 1.27, 0.01] },
    calloutOffset: [-0.24, 0.06, 0.04],
    baseColor: '#38bdf8',
    roughness: 0.25,
    metalness: 0.08,
    supportsCrossSection: true,
    summaryEn: 'Three-lobed translucent respiratory organ housing the right bronchial tree for oxygen exchange.',
    summaryHi: 'तीन पालियों वाला दायां फेफड़ा जो ऑक्सीजन को रक्त के हीमोग्लोबिन में पहुंचाता है।',
  },
  left_lung: {
    id: 'left_lung',
    nameEn: 'Left Lung',
    nameHi: 'बायां फेफड़ा',
    scientificName: 'Pulmo sinister',
    cavity: 'thorax',
    systemLayer: 'cardiopulmonary',
    position: [0.09, 1.27, 0.01],
    explodeVector: [0.26, 0.06, 0.10],
    cameraFocus: { position: [0.24, 1.29, 0.56], target: [0.09, 1.27, 0.01] },
    calloutOffset: [0.24, 0.06, 0.04],
    baseColor: '#38bdf8',
    roughness: 0.25,
    metalness: 0.08,
    summaryEn: 'Two-lobed left lung shaped with a cardiac notch to cradle the heart.',
    summaryHi: 'दो पालियों वाला बायां फेफड़ा जो हृदय के साथ मिलकर श्वसन गैस विनिमय करता है।',
  },
  heart: {
    id: 'heart',
    nameEn: 'Heart',
    nameHi: 'हृदय (दिल)',
    scientificName: 'Cor',
    cavity: 'thorax',
    systemLayer: 'cardiopulmonary',
    position: [0.025, 1.24, 0.035],
    explodeVector: [0.05, 0.05, 0.30],
    cameraFocus: { position: [0.12, 1.26, 0.48], target: [0.025, 1.24, 0.035] },
    calloutOffset: [0.22, -0.02, 0.06],
    baseColor: '#b93b47',
    roughness: 0.30,
    metalness: 0.06,
    supportsCrossSection: true,
    summaryEn: 'Four-chambered muscular pump driving systemic circulation; tracked by lipid & BP markers.',
    summaryHi: 'चार कक्षों वाला पंप जो पूरे शरीर में रक्त पहुंचाता है; कोलेस्ट्रॉल व बीपी से जुड़ा प्रमुख अंग।',
  },
  aorta_vena_cava: {
    id: 'aorta_vena_cava',
    nameEn: 'Aorta & Vena Cava',
    nameHi: 'महाधमनी व वेना कावा',
    scientificName: 'Aorta & Vena Cava',
    cavity: 'thorax',
    systemLayer: 'vascular',
    position: [0.0, 1.16, -0.01],
    explodeVector: [0.0, 0.0, -0.22],
    cameraFocus: { position: [0.14, 1.18, 0.58], target: [0.0, 1.16, -0.01] },
    calloutOffset: [-0.24, 0.0, 0.02],
    baseColor: '#c84b58',
    roughness: 0.28,
    metalness: 0.1,
    summaryEn: 'Central arterial and venous trunks carrying blood between heart chambers and major organs.',
    summaryHi: 'शरीर की मुख्य धमनी और शिरा नलिकाएं जो हृदय और अंगों के बीच रक्त प्रवाह बनाए रखती हैं।',
  },
  diaphragm: {
    id: 'diaphragm',
    nameEn: 'Diaphragm',
    nameHi: 'डायाफ्राम',
    scientificName: 'Diaphragma',
    cavity: 'thorax',
    systemLayer: 'cardiopulmonary',
    position: [0.0, 1.15, 0.01],
    explodeVector: [0.0, -0.04, 0.18],
    cameraFocus: { position: [0.10, 1.17, 0.58], target: [0.0, 1.15, 0.01] },
    calloutOffset: [-0.25, -0.03, 0.02],
    baseColor: '#9e5358',
    roughness: 0.45,
    metalness: 0.04,
    summaryEn: 'Dome-shaped breathing muscle separating the chest cavity from abdominal viscera.',
    summaryHi: 'छाती और पेट को अलग करने वाली गुंबदनुमा प्रमुख श्वसन मांसपेशी।',
  },

  // ABDOMEN & METABOLIC
  liver: {
    id: 'liver',
    nameEn: 'Liver',
    nameHi: 'यकृत (लिवर)',
    scientificName: 'Hepar',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [-0.065, 1.09, 0.035],
    explodeVector: [-0.28, 0.04, 0.22],
    cameraFocus: { position: [-0.16, 1.11, 0.50], target: [-0.065, 1.09, 0.035] },
    calloutOffset: [-0.24, 0.05, 0.04],
    baseColor: '#8d4332',
    roughness: 0.26,
    metalness: 0.05,
    summaryEn: 'Metabolic hub processing nutrients, lipid synthesis, and clearing medicines (SGPT/SGOT/Bilirubin).',
    summaryHi: 'मेटाबॉलिज्म, पित्त निर्माण और दवाओं की सफाई का मुख्य केंद्र (SGPT/SGOT व बिलीरुबिन)।',
  },
  gallbladder: {
    id: 'gallbladder',
    nameEn: 'Gallbladder',
    nameHi: 'पित्ताशय (गॉलब्लैडर)',
    scientificName: 'Vesica biliaris',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [-0.045, 1.045, 0.055],
    explodeVector: [-0.22, -0.08, 0.28],
    cameraFocus: { position: [-0.12, 1.05, 0.44], target: [-0.045, 1.045, 0.055] },
    calloutOffset: [-0.22, -0.05, 0.05],
    baseColor: '#4d7c4f',
    roughness: 0.30,
    metalness: 0.06,
    summaryEn: 'Pear-shaped sac storing concentrated bile from the liver to emulsify dietary fats.',
    summaryHi: 'लिवर से बने पित्त को संचित कर भोजन की वसा को पचाने में सहायता करने वाली थैली।',
  },
  stomach: {
    id: 'stomach',
    nameEn: 'Stomach',
    nameHi: 'आमाशय (पेट)',
    scientificName: 'Gaster',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [0.06, 1.08, 0.03],
    explodeVector: [0.24, 0.04, 0.24],
    cameraFocus: { position: [0.16, 1.10, 0.50], target: [0.06, 1.08, 0.03] },
    calloutOffset: [0.24, 0.05, 0.04],
    baseColor: '#c97a63',
    roughness: 0.34,
    metalness: 0.04,
    summaryEn: 'J-shaped muscular sac mixing food with gastric acid and digestive enzymes.',
    summaryHi: 'भोजन को पाचक अम्ल व एंजाइम के साथ मिलाने वाला प्रमुख पाचन अंग।',
  },
  duodenum: {
    id: 'duodenum',
    nameEn: 'Duodenum',
    nameHi: 'ग्रहणी (ड्यूओडेनम)',
    scientificName: 'Duodenum',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [-0.01, 1.015, 0.02],
    explodeVector: [-0.08, -0.06, 0.26],
    cameraFocus: { position: [0.02, 1.02, 0.46], target: [-0.01, 1.015, 0.02] },
    calloutOffset: [-0.22, -0.02, 0.04],
    baseColor: '#d18e72',
    roughness: 0.38,
    metalness: 0.04,
    summaryEn: 'C-shaped first loop of small intestine curving around the pancreatic head.',
    summaryHi: 'छोटी आंत का पहला हिस्सा जो अग्न्याशय के सिर के चारों ओर मुड़ा होता है।',
  },
  pancreas: {
    id: 'pancreas',
    nameEn: 'Pancreas & Duct',
    nameHi: 'अग्न्याशय (पैंक्रियाज)',
    scientificName: 'Pancreas',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [0.01, 1.03, 0.005],
    explodeVector: [0.0, -0.02, 0.34],
    cameraFocus: { position: [0.08, 1.04, 0.44], target: [0.01, 1.03, 0.005] },
    calloutOffset: [0.24, 0.0, 0.04],
    baseColor: '#d9a441',
    roughness: 0.36,
    metalness: 0.04,
    supportsCrossSection: true,
    summaryEn: 'Produces insulin for blood glucose control (HbA1c / FBS) and digestive enzymes via its central duct.',
    summaryHi: 'इंसुलिन बनाकर ब्लड शुगर (HbA1c व ग्लूकोज) को संतुलित रखने वाला प्रमुख अंग।',
  },
  spleen: {
    id: 'spleen',
    nameEn: 'Spleen',
    nameHi: 'तिल्ली (प्लीहा / स्प्लीन)',
    scientificName: 'Splen',
    cavity: 'abdomen',
    systemLayer: 'cardiopulmonary',
    position: [0.115, 1.09, -0.015],
    explodeVector: [0.30, 0.04, -0.08],
    cameraFocus: { position: [0.24, 1.10, 0.46], target: [0.115, 1.09, -0.015] },
    calloutOffset: [0.22, 0.04, 0.02],
    baseColor: '#7c2d50',
    roughness: 0.28,
    metalness: 0.06,
    summaryEn: 'Filters aging red blood cells and supports white blood cell immune surveillance.',
    summaryHi: 'पुरानी लाल रक्त कोशिकाओं को छानने और रोग प्रतिरोधक क्षमता में सहायक अंग।',
  },
  large_intestine: {
    id: 'large_intestine',
    nameEn: 'Large Intestine (Colon)',
    nameHi: 'बड़ी आंत (कोलन)',
    scientificName: 'Intestinum crassum',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [0.0, 0.91, 0.02],
    explodeVector: [0.0, -0.14, 0.20],
    cameraFocus: { position: [0.0, 0.92, 0.60], target: [0.0, 0.91, 0.02] },
    calloutOffset: [-0.26, -0.04, 0.04],
    baseColor: '#b57b6c',
    roughness: 0.42,
    metalness: 0.03,
    summaryEn: 'Ascending, transverse, and descending colon segments regulating water absorption and stool formation.',
    summaryHi: 'पानी और खनिज सोखने वाली बड़ी आंत के आरोही, अनुप्रस्थ और अवरोही भाग।',
  },
  small_intestine: {
    id: 'small_intestine',
    nameEn: 'Small Intestine',
    nameHi: 'छोटी आंत',
    scientificName: 'Intestinum tenue',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [0.0, 0.90, 0.03],
    explodeVector: [0.0, -0.12, 0.30],
    cameraFocus: { position: [0.04, 0.91, 0.54], target: [0.0, 0.90, 0.03] },
    calloutOffset: [0.26, -0.04, 0.04],
    baseColor: '#c98e7c',
    roughness: 0.40,
    metalness: 0.03,
    summaryEn: 'Coiled absorptive tract where nutrients and oral medicines enter the bloodstream.',
    summaryHi: 'पोषक तत्वों और मुंह से ली जाने वाली दवाओं को रक्त में अवशोषित करने वाला मुख्य मार्ग।',
  },
  appendix: {
    id: 'appendix',
    nameEn: 'Appendix',
    nameHi: 'अपेंडिक्स',
    scientificName: 'Appendix vermiformis',
    cavity: 'abdomen',
    systemLayer: 'digestive',
    position: [-0.085, 0.835, 0.035],
    explodeVector: [-0.18, -0.16, 0.22],
    cameraFocus: { position: [-0.16, 0.85, 0.44], target: [-0.085, 0.835, 0.035] },
    calloutOffset: [-0.22, -0.08, 0.04],
    baseColor: '#a66b5e',
    roughness: 0.42,
    metalness: 0.03,
    summaryEn: 'Slender pouch at the junction of small and large intestine housing gut lymphoid tissue.',
    summaryHi: 'छोटी और बड़ी आंत के जोड़ पर स्थित छोटी नलिका जो आंत की प्रतिरक्षा से जुड़ी है।',
  },

  // RENAL & ENDOCRINE
  right_kidney: {
    id: 'right_kidney',
    nameEn: 'Right Kidney',
    nameHi: 'दायां गुर्दा',
    scientificName: 'Ren dexter',
    cavity: 'renal',
    systemLayer: 'renal',
    position: [-0.06, 1.03, -0.045],
    explodeVector: [-0.22, -0.02, -0.22],
    cameraFocus: { position: [-0.18, 1.05, -0.46], target: [-0.06, 1.03, -0.045] },
    calloutOffset: [-0.22, 0.02, -0.04],
    baseColor: '#8f3a3a',
    roughness: 0.30,
    metalness: 0.05,
    supportsCrossSection: true,
    summaryEn: 'Right renal filter regulating creatinine, electrolytes, and water-soluble medication clearance.',
    summaryHi: 'रक्त से क्रिएटिनिन और अपशिष्ट छानने व पानी-लवण संतुलन रखने वाला दायां गुर्दा।',
  },
  left_kidney: {
    id: 'left_kidney',
    nameEn: 'Left Kidney',
    nameHi: 'बायां गुर्दा',
    scientificName: 'Ren sinister',
    cavity: 'renal',
    systemLayer: 'renal',
    position: [0.06, 1.05, -0.045],
    explodeVector: [0.22, -0.02, -0.22],
    cameraFocus: { position: [0.18, 1.07, -0.46], target: [0.06, 1.05, -0.045] },
    calloutOffset: [0.22, 0.02, -0.04],
    baseColor: '#8f3a3a',
    roughness: 0.30,
    metalness: 0.05,
    supportsCrossSection: true,
    summaryEn: 'Left renal filter; toggle cross-section to inspect outer Renal Cortex and inner Medulla.',
    summaryHi: 'बायां गुर्दा — क्रॉस-सेक्शन द्वारा इसके बाहरी कॉर्टेक्स और भीतरी मेडुला को देखा जा सकता है।',
  },
  adrenal_glands: {
    id: 'adrenal_glands',
    nameEn: 'Adrenal Glands',
    nameHi: 'अधिवृक्क (एड्रेनल) ग्रंथियां',
    scientificName: 'Glandulae suprarenales',
    cavity: 'renal',
    systemLayer: 'renal',
    position: [0.0, 1.095, -0.045],
    explodeVector: [0.0, 0.12, -0.20],
    cameraFocus: { position: [0.0, 1.11, -0.46], target: [0.0, 1.095, -0.045] },
    calloutOffset: [0.22, 0.08, -0.02],
    baseColor: '#d4a338',
    roughness: 0.38,
    metalness: 0.04,
    summaryEn: 'Triangular endocrine caps atop each kidney producing cortisol, aldosterone, and adrenaline.',
    summaryHi: 'दोनों गुर्दों के ऊपर स्थित ग्रंथियां जो तनाव, रक्तचाप व खनिज संतुलन हार्मोन बनाती हैं।',
  },
  ureters: {
    id: 'ureters',
    nameEn: 'Ureters & Bladder',
    nameHi: 'मूत्रवाहिनी व मूत्राशय',
    scientificName: 'Ureteres & Vesica urinaria',
    cavity: 'renal',
    systemLayer: 'renal',
    position: [0.0, 0.85, -0.01],
    explodeVector: [0.0, -0.18, 0.18],
    cameraFocus: { position: [0.06, 0.88, 0.56], target: [0.0, 0.85, -0.01] },
    calloutOffset: [0.22, -0.08, 0.02],
    baseColor: '#b57b65',
    roughness: 0.36,
    metalness: 0.04,
    summaryEn: 'Twin muscular tubes carrying filtered urine from both kidneys down to the bladder.',
    summaryHi: 'दोनों गुर्दों से छने हुए मूत्र को मूत्राशय तक ले जाने वाली नलिकाएं।',
  },

  // SKELETAL & CORE
  thoracic_spine: {
    id: 'thoracic_spine',
    nameEn: 'Thoracic Spine',
    nameHi: 'वक्ष मेरुदंड (थोरैसिक स्पाइन)',
    scientificName: 'Columna thoracica',
    cavity: 'skeletal',
    systemLayer: 'skeletal',
    position: [0.0, 1.26, -0.08],
    explodeVector: [0.0, 0.04, -0.28],
    cameraFocus: { position: [0.24, 1.26, -0.58], target: [0.0, 1.26, -0.08] },
    calloutOffset: [-0.24, 0.04, -0.04],
    baseColor: '#e7e0d0',
    roughness: 0.45,
    metalness: 0.05,
    summaryEn: 'Twelve vertebral segments with cushioning discs anchoring the ribcage.',
    summaryHi: 'पसलियों को सहारा देने वाली ऊपरी पीठ की 12 कशेरुकाएं और डिस्क।',
  },
  lumbar_spine: {
    id: 'lumbar_spine',
    nameEn: 'Lumbar Spine & Discs',
    nameHi: 'कमर मेरुदंड (लंबर स्पाइन)',
    scientificName: 'Columna lumbalis',
    cavity: 'skeletal',
    systemLayer: 'skeletal',
    position: [0.0, 1.00, -0.07],
    explodeVector: [0.0, -0.04, -0.28],
    cameraFocus: { position: [0.24, 1.00, -0.54], target: [0.0, 1.00, -0.07] },
    calloutOffset: [-0.24, -0.02, -0.04],
    baseColor: '#e7e0d0',
    roughness: 0.45,
    metalness: 0.05,
    summaryEn: 'Five load-bearing lower back vertebrae separated by intervertebral discs.',
    summaryHi: 'निचली पीठ की 5 मजबूत कशेरुकाएं और उनके बीच की गद्दीदार डिस्क।',
  },
  ribs: {
    id: 'ribs',
    nameEn: 'Ribcage',
    nameHi: 'पसलियां (रिबकेज)',
    scientificName: 'Cavea thoracis',
    cavity: 'skeletal',
    systemLayer: 'skeletal',
    position: [0.0, 1.26, 0.02],
    explodeVector: [0.0, 0.08, 0.24],
    cameraFocus: { position: [0.22, 1.28, 0.72], target: [0.0, 1.26, 0.02] },
    calloutOffset: [-0.26, 0.08, 0.04],
    baseColor: '#ede6d6',
    roughness: 0.42,
    metalness: 0.05,
    summaryEn: 'Protective curved bony cage shielding the heart, lungs, and upper liver.',
    summaryHi: 'हृदय, फेफड़ों और लिवर के ऊपरी हिस्से की सुरक्षा करने वाला अस्थि पिंजर।',
  },
  pelvis: {
    id: 'pelvis',
    nameEn: 'Pelvis',
    nameHi: 'श्रोणि अस्थि (पेल्विस)',
    scientificName: 'Pelvis',
    cavity: 'skeletal',
    systemLayer: 'skeletal',
    position: [0.0, 0.80, -0.01],
    explodeVector: [0.0, -0.22, -0.12],
    cameraFocus: { position: [0.18, 0.84, 0.68], target: [0.0, 0.80, -0.01] },
    calloutOffset: [0.24, -0.06, 0.02],
    baseColor: '#e7e0d0',
    roughness: 0.46,
    metalness: 0.05,
    summaryEn: 'Basin-shaped skeletal ring supporting the spine and lower abdominal organs.',
    summaryHi: 'रीढ़ की हड्डी और निचले पेट के अंगों को सहारा देने वाली कूल्हे की हड्डी।',
  },
};

export const ORGAN_LIST = Object.values(ANATOMY_CATALOG);
