import { OrganId } from './anatomyCatalog';

export type BiomarkerVisualStatus = 'optimal' | 'attention' | 'elevated';

export type LabMeshId =
  | 'liver_mesh'
  | 'heart_mesh'
  | 'kidney_left'
  | 'kidney_right'
  | 'lungs_mesh'
  | 'brain_mesh';

export interface BiomarkerCatalogEntry {
  biomarker: string;
  aliases: string[];
  meshId: LabMeshId;
  organId: OrganId;
  organGroupLabel: string;
  defaultUnit: string;
  refMin: number;
  refMax: number;
}

export interface LabReportJsonRow {
  biomarker: string;
  value: number;
  unit: string;
  refMin: number;
  refMax: number;
  labSource: string;
  testDate?: string;
}

export interface EvaluatedBiomarkerRow extends LabReportJsonRow {
  id: string;
  meshId: LabMeshId;
  organId: OrganId;
  organGroupLabel: string;
  status: BiomarkerVisualStatus;
}

export const VISUAL_STATUS_RULES: Record<
  BiomarkerVisualStatus,
  {
    label: string;
    colorHex: string;
    emissiveHex: string;
    pulseSpeed: number; // 1.0x optimal, 1.3x attention, 1.6x elevated
    particlesEnabled: boolean;
  }
> = {
  optimal: {
    label: 'Within Reference Range',
    colorHex: '#00f0ff',
    emissiveHex: '#00a8b5',
    pulseSpeed: 1.0,
    particlesEnabled: false,
  },
  attention: {
    label: 'Borderline / Slightly Out of Range',
    colorHex: '#ffaa00',
    emissiveHex: '#b45309',
    pulseSpeed: 1.3,
    particlesEnabled: false,
  },
  elevated: {
    label: 'Significantly Out of Range',
    colorHex: '#ff3b5c',
    emissiveHex: '#be123c',
    pulseSpeed: 1.6,
    particlesEnabled: true,
  },
};

export const BIOMARKER_MAP: BiomarkerCatalogEntry[] = [
  // Liver (liver_mesh)
  {
    biomarker: 'ALT (SGPT)',
    aliases: ['alt', 'sgpt', 'alanine aminotransferase'],
    meshId: 'liver_mesh',
    organId: 'liver',
    organGroupLabel: 'Liver',
    defaultUnit: 'U/L',
    refMin: 7,
    refMax: 56,
  },
  {
    biomarker: 'AST (SGOT)',
    aliases: ['ast', 'sgot', 'aspartate aminotransferase'],
    meshId: 'liver_mesh',
    organId: 'liver',
    organGroupLabel: 'Liver',
    defaultUnit: 'U/L',
    refMin: 10,
    refMax: 40,
  },
  {
    biomarker: 'Bilirubin',
    aliases: ['bilirubin', 'total bilirubin'],
    meshId: 'liver_mesh',
    organId: 'liver',
    organGroupLabel: 'Liver',
    defaultUnit: 'mg/dL',
    refMin: 0.2,
    refMax: 1.2,
  },
  {
    biomarker: 'Alkaline Phosphatase',
    aliases: ['alkaline phosphatase', 'alp'],
    meshId: 'liver_mesh',
    organId: 'liver',
    organGroupLabel: 'Liver',
    defaultUnit: 'U/L',
    refMin: 44,
    refMax: 147,
  },

  // Heart / Cardiovascular (heart_mesh)
  {
    biomarker: 'LDL Cholesterol',
    aliases: ['ldl', 'ldl cholesterol'],
    meshId: 'heart_mesh',
    organId: 'heart',
    organGroupLabel: 'Heart / Cardiovascular',
    defaultUnit: 'mg/dL',
    refMin: 0,
    refMax: 100,
  },
  {
    biomarker: 'HDL',
    aliases: ['hdl', 'hdl cholesterol'],
    meshId: 'heart_mesh',
    organId: 'heart',
    organGroupLabel: 'Heart / Cardiovascular',
    defaultUnit: 'mg/dL',
    refMin: 40,
    refMax: 100,
  },
  {
    biomarker: 'Triglycerides',
    aliases: ['triglycerides', 'tg'],
    meshId: 'heart_mesh',
    organId: 'heart',
    organGroupLabel: 'Heart / Cardiovascular',
    defaultUnit: 'mg/dL',
    refMin: 0,
    refMax: 150,
  },
  {
    biomarker: 'hs-CRP',
    aliases: ['hs-crp', 'crp', 'high sensitivity crp'],
    meshId: 'heart_mesh',
    organId: 'heart',
    organGroupLabel: 'Heart / Cardiovascular',
    defaultUnit: 'mg/L',
    refMin: 0,
    refMax: 3.0,
  },
  {
    biomarker: 'Troponin',
    aliases: ['troponin', 'troponin i', 'hs-troponin'],
    meshId: 'heart_mesh',
    organId: 'heart',
    organGroupLabel: 'Heart / Cardiovascular',
    defaultUnit: 'ng/mL',
    refMin: 0,
    refMax: 0.04,
  },

  // Kidneys (kidney_left, kidney_right)
  {
    biomarker: 'Serum Creatinine',
    aliases: ['creatinine', 'serum creatinine'],
    meshId: 'kidney_right',
    organId: 'right_kidney',
    organGroupLabel: 'Kidneys',
    defaultUnit: 'mg/dL',
    refMin: 0.7,
    refMax: 1.3,
  },
  {
    biomarker: 'eGFR',
    aliases: ['egfr', 'estimated gfr'],
    meshId: 'kidney_left',
    organId: 'left_kidney',
    organGroupLabel: 'Kidneys',
    defaultUnit: 'mL/min',
    refMin: 60,
    refMax: 120,
  },
  {
    biomarker: 'Blood Urea Nitrogen (BUN)',
    aliases: ['bun', 'blood urea nitrogen', 'urea'],
    meshId: 'kidney_right',
    organId: 'right_kidney',
    organGroupLabel: 'Kidneys',
    defaultUnit: 'mg/dL',
    refMin: 7,
    refMax: 20,
  },
  {
    biomarker: 'Uric Acid',
    aliases: ['uric acid'],
    meshId: 'kidney_left',
    organId: 'left_kidney',
    organGroupLabel: 'Kidneys',
    defaultUnit: 'mg/dL',
    refMin: 3.5,
    refMax: 7.2,
  },

  // Lungs / Respiratory (lungs_mesh)
  {
    biomarker: 'SpO2',
    aliases: ['spo2', 'oxygen saturation'],
    meshId: 'lungs_mesh',
    organId: 'right_lung',
    organGroupLabel: 'Lungs / Respiratory',
    defaultUnit: '%',
    refMin: 95,
    refMax: 100,
  },
  {
    biomarker: 'Arterial Blood Gas (pO2)',
    aliases: ['po2', 'pco2', 'abg', 'arterial blood gas'],
    meshId: 'lungs_mesh',
    organId: 'right_lung',
    organGroupLabel: 'Lungs / Respiratory',
    defaultUnit: 'mmHg',
    refMin: 75,
    refMax: 100,
  },

  // Brain / Neuro-Metabolic (brain_mesh)
  {
    biomarker: 'Vitamin B12',
    aliases: ['vitamin b12', 'b12', 'cobalamin'],
    meshId: 'brain_mesh',
    organId: 'brain',
    organGroupLabel: 'Brain / Neuro-Metabolic',
    defaultUnit: 'pg/mL',
    refMin: 200,
    refMax: 900,
  },
  {
    biomarker: 'Vitamin D3',
    aliases: ['vitamin d3', 'vitamin d', '25-oh vitamin d'],
    meshId: 'brain_mesh',
    organId: 'brain',
    organGroupLabel: 'Brain / Neuro-Metabolic',
    defaultUnit: 'ng/mL',
    refMin: 30,
    refMax: 100,
  },
  {
    biomarker: 'Fasting Glucose / HbA1c',
    aliases: ['fasting glucose', 'hba1c', 'glucose', 'blood sugar'],
    meshId: 'brain_mesh',
    organId: 'brain',
    organGroupLabel: 'Brain / Neuro-Metabolic',
    defaultUnit: 'mg/dL',
    refMin: 70,
    refMax: 99,
  },
];

export const MESH_TO_ORGAN_ID: Record<LabMeshId, OrganId> = {
  liver_mesh: 'liver',
  heart_mesh: 'heart',
  kidney_left: 'left_kidney',
  kidney_right: 'right_kidney',
  lungs_mesh: 'right_lung',
  brain_mesh: 'brain',
};

export const SAMPLE_VERIFIED_LAB_REPORT: LabReportJsonRow[] = [
  {
    biomarker: 'ALT (SGPT)',
    value: 68,
    unit: 'U/L',
    refMin: 7,
    refMax: 56,
    labSource: 'Dr. Lal PathLabs (NABL Verified)',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'Bilirubin',
    value: 0.9,
    unit: 'mg/dL',
    refMin: 0.2,
    refMax: 1.2,
    labSource: 'Dr. Lal PathLabs (NABL Verified)',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'LDL Cholesterol',
    value: 148,
    unit: 'mg/dL',
    refMin: 0,
    refMax: 100,
    labSource: 'Dr. Lal PathLabs (NABL Verified)',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'HDL',
    value: 46,
    unit: 'mg/dL',
    refMin: 40,
    refMax: 100,
    labSource: 'Dr. Lal PathLabs (NABL Verified)',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'Serum Creatinine',
    value: 1.42,
    unit: 'mg/dL',
    refMin: 0.7,
    refMax: 1.3,
    labSource: 'SRL Diagnostics (Verified)',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'eGFR',
    value: 74,
    unit: 'mL/min',
    refMin: 60,
    refMax: 120,
    labSource: 'SRL Diagnostics (Verified)',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'SpO2',
    value: 98,
    unit: '%',
    refMin: 95,
    refMax: 100,
    labSource: 'Apollo Clinical Vitals',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'Vitamin B12',
    value: 158,
    unit: 'pg/mL',
    refMin: 200,
    refMax: 900,
    labSource: 'Dr. Lal PathLabs (NABL Verified)',
    testDate: '2026-12-01',
  },
  {
    biomarker: 'Fasting Glucose / HbA1c',
    value: 112,
    unit: 'mg/dL',
    refMin: 70,
    refMax: 99,
    labSource: 'Dr. Lal PathLabs (NABL Verified)',
    testDate: '2026-12-01',
  },
];

/**
 * Pure TypeScript threshold comparator (zero external LLM calls, non-diagnostic).
 * Within [refMin, refMax] -> 'optimal'
 * Up to 20% outside reference span -> 'attention'
 * >20% outside reference span -> 'elevated'
 */
export function evaluateBiomarkerStatus(
  value: number,
  refMin: number,
  refMax: number
): BiomarkerVisualStatus {
  if (value >= refMin && value <= refMax) return 'optimal';
  const span = Math.max(refMax - refMin, Math.abs(refMax) * 0.25, 1);
  const distance = value < refMin ? refMin - value : value - refMax;
  return distance / span > 0.2 ? 'elevated' : 'attention';
}

export function resolveLabReportRows(rows: LabReportJsonRow[]): EvaluatedBiomarkerRow[] {
  return rows
    .map((row, idx) => {
      const q = row.biomarker.toLowerCase();
      const match = BIOMARKER_MAP.find(
        (entry) =>
          entry.biomarker.toLowerCase() === q ||
          entry.aliases.some((alias) => q.includes(alias))
      );
      if (!match) return null;
      return {
        ...row,
        id: `lab-${idx}-${match.meshId}`,
        meshId: match.meshId,
        organId: match.organId,
        organGroupLabel: match.organGroupLabel,
        status: evaluateBiomarkerStatus(row.value, row.refMin, row.refMax),
      };
    })
    .filter((x): x is EvaluatedBiomarkerRow => x !== null);
}

const STATUS_PRIORITY: Record<BiomarkerVisualStatus, number> = {
  elevated: 3,
  attention: 2,
  optimal: 1,
};

export function aggregateOrganLabStatuses(
  evaluatedRows: EvaluatedBiomarkerRow[]
): Partial<Record<OrganId, { status: BiomarkerVisualStatus; rows: EvaluatedBiomarkerRow[] }>> {
  const grouped: Partial<Record<OrganId, { status: BiomarkerVisualStatus; rows: EvaluatedBiomarkerRow[] }>> = {};
  for (const row of evaluatedRows) {
    const existing = grouped[row.organId];
    if (!existing) {
      grouped[row.organId] = { status: row.status, rows: [row] };
    } else {
      existing.rows.push(row);
      if (STATUS_PRIORITY[row.status] > STATUS_PRIORITY[existing.status]) {
        existing.status = row.status;
      }
    }
  }
  return grouped;
}
