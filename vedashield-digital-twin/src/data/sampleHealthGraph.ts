import { OrganId } from './anatomyCatalog';

export type ProfileRelationship = 'Self' | 'Father' | 'Mother' | 'Spouse';
export type ProvenanceTier = 'EXPLICIT' | 'DERIVED' | 'INFERRED';
export type VisualAttentionState = 'neutral' | 'info' | 'attention' | 'medication' | 'trend';
export type RangeStatus = 'within' | 'high' | 'low';

export interface FamilyProfile {
  id: string;
  name: string;
  relationship: ProfileRelationship;
  age: number;
  bloodGroup: string;
  conditions: string[];
  avatarColor: string;
}

export interface BiomarkerRecord {
  id: string;
  name: string;
  value: string;
  numericValue: number;
  unit: string;
  range: string;
  status: RangeStatus;
  organId: OrganId;
  provenance: ProvenanceTier;
  clinicalNoteEn: string;
  clinicalNoteHi: string;
}

export interface MedicationEntry {
  brandName: string;
  genericMolecule: string;
  clearanceSites: OrganId[];
  mechanismEn: string;
  mechanismHi: string;
}

export interface HerbSafetyWarning {
  herbName: string;
  herbHi: string;
  riskLevel: 'critical' | 'moderate' | 'mild';
  interactingDrugs: string[];
  relevantOrgans: OrganId[];
  guidanceEn: string;
  guidanceHi: string;
}

export interface HealthReport {
  id: string;
  profileId: string;
  title: string;
  date: string;
  labName: string;
  type: 'lab' | 'prescription' | 'imaging';
  rows: BiomarkerRecord[];
  medications: MedicationEntry[];
  sourcePreviewLabel?: string;
}

export const GOVERNANCE_COLORS: Record<
  VisualAttentionState,
  { hex: string; badgeClass: string; labelEn: string; labelHi: string }
> = {
  neutral: {
    hex: '#64748b',
    badgeClass: 'bg-slate-800/80 border-slate-600 text-slate-300',
    labelEn: 'Neutral (No Data)',
    labelHi: 'कोई डेटा नहीं',
  },
  info: {
    hex: '#38BDF8',
    badgeClass: 'bg-sky-950/80 border-sky-500/60 text-sky-300',
    labelEn: 'Information (Normal)',
    labelHi: 'सामान्य रिकॉर्ड',
  },
  attention: {
    hex: '#F59E0B',
    badgeClass: 'bg-amber-950/80 border-amber-500/70 text-amber-300',
    labelEn: 'Attention (Doctor Review)',
    labelHi: 'डॉक्टर समीक्षा हेतु',
  },
  medication: {
    hex: '#A855F7',
    badgeClass: 'bg-purple-950/80 border-purple-500/70 text-purple-300',
    labelEn: 'Medication Pathway',
    labelHi: 'दवा कार्य/निकासी स्थल',
  },
  trend: {
    hex: '#10B981',
    badgeClass: 'bg-emerald-950/80 border-emerald-500/70 text-emerald-300',
    labelEn: 'Favorable Trend',
    labelHi: 'सकारात्मक सुधार',
  },
};

export const FAMILY_PROFILES: FamilyProfile[] = [
  {
    id: 'self',
    name: 'Rahul Sharma',
    relationship: 'Self',
    age: 41,
    bloodGroup: 'B+',
    conditions: ['Prediabetes monitoring', 'Borderline LDL'],
    avatarColor: '#38BDF8',
  },
  {
    id: 'father',
    name: 'Rajesh Sharma',
    relationship: 'Father',
    age: 68,
    bloodGroup: 'O+',
    conditions: ['Hypertension', 'Type 2 Diabetes', 'Renal eGFR watch'],
    avatarColor: '#F59E0B',
  },
  {
    id: 'mother',
    name: 'Sunita Sharma',
    relationship: 'Mother',
    age: 64,
    bloodGroup: 'A+',
    conditions: ['Hypothyroidism', 'Mild Anemia'],
    avatarColor: '#10B981',
  },
  {
    id: 'spouse',
    name: 'Priya Sharma',
    relationship: 'Spouse',
    age: 38,
    bloodGroup: 'AB+',
    conditions: ['Routine annual preventive wellness'],
    avatarColor: '#A855F7',
  },
];

export const AYURVEDIC_SAFETY_NOTES: HerbSafetyWarning[] = [
  {
    herbName: 'Giloy (Tinospora cordifolia)',
    herbHi: 'गिलोय / गुडूची',
    riskLevel: 'moderate',
    interactingDrugs: ['Metformin', 'Glimepiride', 'Paracetamol', 'Atorvastatin'],
    relevantOrgans: ['liver', 'pancreas'],
    guidanceEn:
      'Non-substitutive note: Unstandardized Giloy extracts have been linked to rare idiosyncratic liver enzyme elevations and may additively lower blood glucose with diabetes drugs.',
    guidanceHi:
      'केवल सुरक्षा सूचना: बिना मानकीकृत गिलोय सत्व से लिवर एंजाइम बढ़ने व शुगर अधिक घटने का जोखिम हो सकता है। दवा बंद न करें।',
  },
  {
    herbName: 'Concentrated Curcumin (Haldi Extract)',
    herbHi: 'करक्यूमिन / हल्दी सत्व',
    riskLevel: 'critical',
    interactingDrugs: ['Aspirin', 'Clopidogrel', 'Atorvastatin', 'UDCA'],
    relevantOrgans: ['liver', 'gallbladder', 'heart'],
    guidanceEn:
      'Culinary turmeric is safe, but high-dose piperine-enhanced curcumin capsules may inhibit platelet clotting and alter CYP3A4 hepatic drug clearance.',
    guidanceHi:
      'भोजन में हल्दी सुरक्षित है, परंतु उच्च-खुराक करक्यूमिन कैप्सूल खून पतला करने वाली दवाओं व लिवर मेटाबॉलिज्म को प्रभावित कर सकते हैं।',
  },
  {
    herbName: 'Ashwagandha (Withania somnifera)',
    herbHi: 'अश्वगंधा',
    riskLevel: 'moderate',
    interactingDrugs: ['Levothyroxine', 'Telmisartan', 'Amlodipine'],
    relevantOrgans: ['thymus', 'heart', 'left_kidney'],
    guidanceEn:
      'May stimulate thyroid hormone levels or mildly lower blood pressure alongside antihypertensives. Inform your physician before concurrent supplement use.',
    guidanceHi:
      'थायराइड व बीपी की दवाओं के साथ अश्वगंधा लेने से पहले डॉक्टर को अवश्य बताएं। किसी भी निर्धारित दवा के विकल्प के रूप में उपयोग न करें।',
  },
];

export const SAMPLE_HEALTH_REPORTS: HealthReport[] = [
  // SELF: Longitudinal improvement on Liver (ALT 68 -> 36) + Metabolic Pancreas/Heart attention
  {
    id: 'rep-self-1',
    profileId: 'self',
    title: 'Liver Function & Abdominal Panel',
    date: '2026-07-15',
    labName: 'Apollo Diagnostics, Mumbai',
    type: 'lab',
    sourcePreviewLabel: 'apollo-lft-jul2026.pdf',
    medications: [
      {
        brandName: 'UDCA 300mg',
        genericMolecule: 'Ursodeoxycholic Acid',
        clearanceSites: ['liver', 'gallbladder'],
        mechanismEn: 'Supports bile acid flow and protects hepatic cells.',
        mechanismHi: 'पित्त प्रवाह को सुगम बनाकर लिवर कोशिकाओं की सहायता करता है।',
      },
      {
        brandName: 'Pan-D',
        genericMolecule: 'Pantoprazole + Domperidone',
        clearanceSites: ['stomach', 'duodenum'],
        mechanismEn: 'Reduces gastric acid secretion in the stomach lining.',
        mechanismHi: 'आमाशय में अतिरिक्त एसिड को कम करता है।',
      },
    ],
    rows: [
      {
        id: 's1-alt',
        name: 'ALT / SGPT',
        value: '68',
        numericValue: 68,
        unit: 'U/L',
        range: '7 - 56',
        status: 'high',
        organId: 'liver',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Mildly above reference range; physician advised lifestyle review.',
        clinicalNoteHi: 'सामान्य सीमा से थोड़ा अधिक; जीवनशैली व आहार सुधार की सलाह।',
      },
      {
        id: 's1-bili',
        name: 'Total Bilirubin',
        value: '0.9',
        numericValue: 0.9,
        unit: 'mg/dL',
        range: '0.2 - 1.2',
        status: 'within',
        organId: 'gallbladder',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Normal biliary clearance.',
        clinicalNoteHi: 'पित्त निकासी सामान्य।',
      },
      {
        id: 's1-amy',
        name: 'Serum Amylase',
        value: '64',
        numericValue: 64,
        unit: 'U/L',
        range: '28 - 100',
        status: 'within',
        organId: 'pancreas',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Normal pancreatic enzyme baseline.',
        clinicalNoteHi: 'अग्न्याशय एंजाइम सामान्य।',
      },
    ],
  },
  {
    id: 'rep-self-2',
    profileId: 'self',
    title: 'Comprehensive Metabolic & Lipid Panel',
    date: '2026-09-20',
    labName: 'Dr. Lal PathLabs, New Delhi',
    type: 'lab',
    sourcePreviewLabel: 'lalpath-metabolic-sep2026.pdf',
    medications: [
      {
        brandName: 'Glycomet 500 SR',
        genericMolecule: 'Metformin Hydrochloride',
        clearanceSites: ['pancreas', 'liver', 'left_kidney', 'right_kidney'],
        mechanismEn: 'Improves insulin sensitivity; cleared unchanged via kidneys.',
        mechanismHi: 'इंसुलिन संवेदनशीलता सुधारता है और गुर्दों द्वारा बाहर निकलता है।',
      },
      {
        brandName: 'Atorva 10',
        genericMolecule: 'Atorvastatin 10mg',
        clearanceSites: ['liver', 'heart'],
        mechanismEn: 'Lowers hepatic LDL cholesterol production.',
        mechanismHi: 'लिवर में एलडीएल कोलेस्ट्रॉल निर्माण कम करता है।',
      },
    ],
    rows: [
      {
        id: 's2-alt',
        name: 'ALT / SGPT',
        value: '36',
        numericValue: 36,
        unit: 'U/L',
        range: '7 - 56',
        status: 'within',
        organId: 'liver',
        provenance: 'DERIVED',
        clinicalNoteEn: 'Normalized from 68 U/L in July 2026.',
        clinicalNoteHi: 'जुलाई 2026 के 68 U/L से घटकर सामान्य स्तर पर।',
      },
      {
        id: 's2-hba1c',
        name: 'HbA1c',
        value: '6.4',
        numericValue: 6.4,
        unit: '%',
        range: '< 5.7',
        status: 'high',
        organId: 'pancreas',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Prediabetes glycemic range for physician discussion.',
        clinicalNoteHi: 'प्रीडायबिटीज श्रेणी; डॉक्टर से समीक्षा हेतु।',
      },
      {
        id: 's2-fbs',
        name: 'Fasting Blood Glucose',
        value: '118',
        numericValue: 118,
        unit: 'mg/dL',
        range: '70 - 99',
        status: 'high',
        organId: 'pancreas',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Impaired fasting glucose.',
        clinicalNoteHi: 'फास्टिंग शुगर सामान्य से अधिक।',
      },
      {
        id: 's2-ldl',
        name: 'LDL Cholesterol',
        value: '142',
        numericValue: 142,
        unit: 'mg/dL',
        range: '< 100',
        status: 'high',
        organId: 'heart',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Elevated LDL marker; review diet and statin plan.',
        clinicalNoteHi: 'एलडीएल कोलेस्ट्रॉल बढ़ा हुआ; आहार व दवा की समीक्षा करें।',
      },
      {
        id: 's2-creat',
        name: 'Serum Creatinine',
        value: '0.94',
        numericValue: 0.94,
        unit: 'mg/dL',
        range: '0.7 - 1.3',
        status: 'within',
        organId: 'left_kidney',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Healthy renal filtration.',
        clinicalNoteHi: 'गुर्दे की छानने की क्षमता सामान्य।',
      },
    ],
  },

  // FATHER: Renal & Cardiac focus
  {
    id: 'rep-father-1',
    profileId: 'father',
    title: 'Renal & Cardiac Senior Care Panel',
    date: '2026-09-10',
    labName: 'SRL Diagnostics, Lucknow',
    type: 'lab',
    sourcePreviewLabel: 'srl-renal-sep2026.pdf',
    medications: [
      {
        brandName: 'Telma 40',
        genericMolecule: 'Telmisartan 40mg',
        clearanceSites: ['heart', 'aorta_vena_cava', 'left_kidney', 'right_kidney'],
        mechanismEn: 'Relaxes blood vessels to support healthy blood pressure and kidney protection.',
        mechanismHi: 'रक्तचाप नियंत्रित रखकर हृदय और गुर्दों की सुरक्षा करता है।',
      },
    ],
    rows: [
      {
        id: 'f1-creat',
        name: 'Serum Creatinine',
        value: '1.52',
        numericValue: 1.52,
        unit: 'mg/dL',
        range: '0.7 - 1.3',
        status: 'high',
        organId: 'right_kidney',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Slightly above upper limit; review hydration & eGFR with nephrologist.',
        clinicalNoteHi: 'सामान्य सीमा से थोड़ा अधिक; डॉक्टर से eGFR की समीक्षा करें।',
      },
      {
        id: 'f1-egfr',
        name: 'Estimated GFR',
        value: '54',
        numericValue: 54,
        unit: 'mL/min',
        range: '> 60',
        status: 'low',
        organId: 'left_kidney',
        provenance: 'DERIVED',
        clinicalNoteEn: 'Derived renal filtration metric for routine monitoring.',
        clinicalNoteHi: 'क्रिएटिनिन से निकाला गया गुर्दा फ़िल्टरेशन मान।',
      },
      {
        id: 'f1-bnp',
        name: 'Lipid Profile (Triglycerides)',
        value: '138',
        numericValue: 138,
        unit: 'mg/dL',
        range: '< 150',
        status: 'within',
        organId: 'heart',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Lipid triglycerides within target range.',
        clinicalNoteHi: 'ट्राइग्लिसराइड्स सामान्य सीमा में।',
      },
    ],
  },

  // MOTHER: Hemoglobin / Pulmonary Oxygenation
  {
    id: 'rep-mother-1',
    profileId: 'mother',
    title: 'CBC & Hemogram Profile',
    date: '2026-08-28',
    labName: 'Max Pathology, Gurugram',
    type: 'lab',
    sourcePreviewLabel: 'max-cbc-aug2026.pdf',
    medications: [
      {
        brandName: 'Thyronorm 50mcg',
        genericMolecule: 'Levothyroxine Sodium',
        clearanceSites: ['thymus', 'heart'],
        mechanismEn: 'Morning thyroid replacement supporting metabolic rate.',
        mechanismHi: 'मेटाबॉलिज्म व ऊर्जा संतुलन के लिए सुबह खाली पेट ली जाने वाली दवा।',
      },
    ],
    rows: [
      {
        id: 'm1-hb',
        name: 'Hemoglobin',
        value: '10.6',
        numericValue: 10.6,
        unit: 'g/dL',
        range: '12.0 - 15.5',
        status: 'low',
        organId: 'right_lung',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Mild anemia; discuss iron-rich diet and ferritin testing.',
        clinicalNoteHi: 'हल्का एनीमिया; आयरन व फेरिटिन जांच की सलाह।',
      },
      {
        id: 'm1-wbc',
        name: 'WBC Total Count',
        value: '7200',
        numericValue: 7200,
        unit: '/cumm',
        range: '4000 - 11000',
        status: 'within',
        organId: 'spleen',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Normal immune white cell count.',
        clinicalNoteHi: 'श्वेत रक्त कोशिकाएं सामान्य।',
      },
    ],
  },

  // SPOUSE: All normal baseline
  {
    id: 'rep-spouse-1',
    profileId: 'spouse',
    title: 'Annual Preventive Wellness Panel',
    date: '2026-09-05',
    labName: 'Metropolis Healthcare, Pune',
    type: 'lab',
    sourcePreviewLabel: 'metropolis-annual-sep2026.pdf',
    medications: [],
    rows: [
      {
        id: 'sp-fbs',
        name: 'Fasting Blood Glucose',
        value: '88',
        numericValue: 88,
        unit: 'mg/dL',
        range: '70 - 99',
        status: 'within',
        organId: 'pancreas',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Normal fasting glucose.',
        clinicalNoteHi: 'फास्टिंग शुगर बिल्कुल सामान्य।',
      },
      {
        id: 'sp-alt',
        name: 'ALT / SGPT',
        value: '22',
        numericValue: 22,
        unit: 'U/L',
        range: '7 - 56',
        status: 'within',
        organId: 'liver',
        provenance: 'EXPLICIT',
        clinicalNoteEn: 'Healthy liver enzyme baseline.',
        clinicalNoteHi: 'लिवर एंजाइम सामान्य।',
      },
    ],
  },
];

export interface OrganGovernanceSummary {
  organId: OrganId;
  state: VisualAttentionState;
  rows: (BiomarkerRecord & { reportDate: string; reportTitle: string; deltaText?: string })[];
  medications: MedicationEntry[];
  herbWarnings: HerbSafetyWarning[];
}

export function resolveHealthGraph(
  reports: HealthReport[],
  timelineIndex: number
): Record<OrganId, OrganGovernanceSummary> {
  const sorted = [...reports].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const clamped = sorted.length > 0 ? Math.min(Math.max(timelineIndex, 0), sorted.length - 1) : -1;
  const current = clamped >= 0 ? sorted[clamped] : null;
  const previous = clamped > 0 ? sorted[clamped - 1] : null;

  const map = {} as Record<OrganId, OrganGovernanceSummary>;

  const allOrganIds: OrganId[] = [
    'thymus', 'trachea', 'esophagus', 'right_lung', 'left_lung', 'heart', 'aorta_vena_cava', 'diaphragm',
    'liver', 'gallbladder', 'stomach', 'duodenum', 'pancreas', 'spleen', 'large_intestine', 'small_intestine', 'appendix',
    'left_kidney', 'right_kidney', 'adrenal_glands', 'ureters',
    'thoracic_spine', 'lumbar_spine', 'ribs', 'pelvis',
  ];

  allOrganIds.forEach((organId) => {
    const rows = (current?.rows || [])
      .filter((r) => r.organId === organId)
      .map((r) => {
        const prevRow = previous?.rows.find((pr) => pr.name === r.name);
        let favorable = false;
        let deltaText: string | undefined;
        if (prevRow) {
          deltaText = `${prevRow.value} ${prevRow.unit} (${previous?.date}) → ${r.value} ${r.unit}`;
          if (
            (prevRow.status === 'high' && r.numericValue < prevRow.numericValue) ||
            (prevRow.status === 'low' && r.numericValue > prevRow.numericValue)
          ) {
            favorable = true;
          }
        }
        return {
          ...r,
          provenance: favorable ? ('DERIVED' as ProvenanceTier) : r.provenance,
          reportDate: current?.date || '',
          reportTitle: current?.title || '',
          deltaText,
          favorable,
        };
      });

    const medications = (current?.medications || []).filter((m) =>
      m.clearanceSites.includes(organId)
    );

    const herbWarnings = AYURVEDIC_SAFETY_NOTES.filter(
      (h) =>
        h.relevantOrgans.includes(organId) ||
        medications.some((m) =>
          h.interactingDrugs.some((d) =>
            m.genericMolecule.toLowerCase().includes(d.toLowerCase()) ||
            m.brandName.toLowerCase().includes(d.toLowerCase())
          )
        )
    );

    const hasAttention = rows.some((r) => (r.status === 'high' || r.status === 'low') && !r.favorable);
    const hasTrend = rows.some((r) => r.favorable);

    let state: VisualAttentionState = 'neutral';
    if (hasAttention) state = 'attention';
    else if (hasTrend) state = 'trend';
    else if (medications.length > 0 && rows.length === 0) state = 'medication';
    else if (rows.length > 0) state = 'info';
    else if (medications.length > 0) state = 'medication';

    map[organId] = {
      organId,
      state,
      rows,
      medications,
      herbWarnings,
    };
  });

  return map;
}
