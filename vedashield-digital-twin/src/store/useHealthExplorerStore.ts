import { create } from 'zustand';
import { OrganId, RegionPresetKey, SystemLayerKey } from '../data/anatomyCatalog';
import { FAMILY_PROFILES, HealthReport, SAMPLE_HEALTH_REPORTS } from '../data/sampleHealthGraph';
import {
  EvaluatedBiomarkerRow,
  LabReportJsonRow,
  SAMPLE_VERIFIED_LAB_REPORT,
} from '../data/biomarkerMap';

export type ViewMode = 'assembled' | 'exploded' | 'peel' | 'clipping';
export type ClipAxis = 'axial' | 'sagittal' | 'coronal';

interface HealthExplorerState {
  activeProfileId: string;
  selectedOrganId: OrganId | null;
  hoveredOrganId: OrganId | null;
  activeRegionPreset: RegionPresetKey;
  viewMode: ViewMode;
  explodeFactor: number;
  ghostMode: boolean;
  clipPlane: {
    enabled: boolean;
    axis: ClipAxis;
    offset: number;
  };
  crossSectionOrgans: Record<string, boolean>;
  layers: Record<SystemLayerKey, boolean>;
  language: 'en' | 'hi';
  timelineIndex: number;
  customReports: HealthReport[];
  consentByProfile: Record<string, boolean>;
  showCallouts: boolean;
  accessibleIndexOpen: boolean;
  labReportRows: LabReportJsonRow[];
  selectedBiomarkerId: string | null;
  hiddenOrgans: OrganId[];
  isolateMode: boolean;
  animationsEnabled: boolean;
  quizOpen: boolean;

  setLanguage: (lang: 'en' | 'hi') => void;
  selectOrgan: (id: OrganId | null) => void;
  hideSelectedOrgan: () => void;
  undoHideOrgan: () => void;
  setIsolateMode: (val: boolean) => void;
  setAnimationsEnabled: (val: boolean) => void;
  setQuizOpen: (val: boolean) => void;
  selectBiomarker: (row: EvaluatedBiomarkerRow | null) => void;
  loadSampleLabReport: () => void;
  setCustomLabReport: (rows: LabReportJsonRow[]) => void;
  setHoveredOrgan: (id: OrganId | null) => void;
  setRegionPreset: (preset: RegionPresetKey) => void;
  setViewMode: (mode: ViewMode) => void;
  setExplodeFactor: (val: number) => void;
  setGhostMode: (val: boolean) => void;
  setClipPlane: (patch: Partial<HealthExplorerState['clipPlane']>) => void;
  toggleOrganCrossSection: (id: OrganId) => void;
  toggleLayer: (key: SystemLayerKey) => void;
  setTimelineIndex: (idx: number) => void;
  setShowCallouts: (val: boolean) => void;
  setAccessibleIndexOpen: (val: boolean) => void;
  addExtractedReport: (report: HealthReport) => void;
  setConsent: (profileId: string, val: boolean) => void;
  switchProfile: (profileId: string) => void;
  resetCameraAndView: () => void;
}

const DEFAULT_LAYERS: Record<SystemLayerKey, boolean> = {
  skin: true,
  skeletal: true,
  cardiopulmonary: true,
  digestive: true,
  renal: true,
  vascular: true,
};

export const useHealthExplorerStore = create<HealthExplorerState>((set) => ({
  activeProfileId: FAMILY_PROFILES[0].id,
  selectedOrganId: null,
  hoveredOrganId: null,
  activeRegionPreset: 'full_body',
  viewMode: 'assembled',
  explodeFactor: 0,
  ghostMode: false,
  clipPlane: { enabled: false, axis: 'axial', offset: 1.15 },
  crossSectionOrgans: {},
  layers: { ...DEFAULT_LAYERS },
  language: 'en',
  timelineIndex: 1, // default to latest for self
  customReports: [],
  consentByProfile: {},
  showCallouts: true,
  accessibleIndexOpen: false,
  labReportRows: SAMPLE_VERIFIED_LAB_REPORT,
  selectedBiomarkerId: null,
  hiddenOrgans: [],
  isolateMode: false,
  animationsEnabled: true,
  quizOpen: false,

  setLanguage: (language) => set({ language }),

  hideSelectedOrgan: () =>
    set((s) =>
      s.selectedOrganId && !s.hiddenOrgans.includes(s.selectedOrganId)
        ? {
            hiddenOrgans: [...s.hiddenOrgans, s.selectedOrganId],
            selectedOrganId: null,
            ghostMode: false,
          }
        : s
    ),

  undoHideOrgan: () =>
    set((s) => ({
      hiddenOrgans: s.hiddenOrgans.slice(0, -1),
    })),

  setIsolateMode: (isolateMode) => set({ isolateMode }),

  setAnimationsEnabled: (animationsEnabled) => set({ animationsEnabled }),

  setQuizOpen: (quizOpen) => set({ quizOpen }),

  selectOrgan: (id) =>
    set({
      selectedOrganId: id,
      selectedBiomarkerId: null,
      ghostMode: Boolean(id),
    }),

  selectBiomarker: (row) =>
    set({
      selectedOrganId: row ? row.organId : null,
      selectedBiomarkerId: row ? row.id : null,
      ghostMode: Boolean(row),
    }),

  loadSampleLabReport: () =>
    set({
      labReportRows: SAMPLE_VERIFIED_LAB_REPORT,
      selectedBiomarkerId: null,
    }),

  setCustomLabReport: (rows) =>
    set({
      labReportRows: rows,
      selectedBiomarkerId: null,
      selectedOrganId: null,
      ghostMode: false,
    }),

  setHoveredOrgan: (hoveredOrganId) => set({ hoveredOrganId }),

  setRegionPreset: (activeRegionPreset) =>
    set({
      activeRegionPreset,
      selectedOrganId: null,
      ghostMode: false,
    }),

  setViewMode: (mode) =>
    set((s) => ({
      viewMode: mode,
      explodeFactor: mode === 'exploded' ? Math.max(s.explodeFactor, 0.55) : 0,
      clipPlane:
        mode === 'clipping'
          ? { ...s.clipPlane, enabled: true }
          : { ...s.clipPlane, enabled: false },
    })),

  setExplodeFactor: (val) =>
    set({
      explodeFactor: Math.min(1, Math.max(0, val)),
      viewMode: val > 0.02 ? 'exploded' : 'assembled',
    }),

  setGhostMode: (ghostMode) => set({ ghostMode }),

  setClipPlane: (patch) =>
    set((s) => ({
      clipPlane: { ...s.clipPlane, ...patch },
    })),

  toggleOrganCrossSection: (id) =>
    set((s) => ({
      crossSectionOrgans: {
        ...s.crossSectionOrgans,
        [id]: !s.crossSectionOrgans[id],
      },
    })),

  toggleLayer: (key) =>
    set((s) => ({
      layers: { ...s.layers, [key]: !s.layers[key] },
    })),

  setTimelineIndex: (timelineIndex) => set({ timelineIndex: Math.max(0, timelineIndex) }),

  setShowCallouts: (showCallouts) => set({ showCallouts }),

  setAccessibleIndexOpen: (accessibleIndexOpen) => set({ accessibleIndexOpen }),

  addExtractedReport: (report) =>
    set((s) => {
      const nextReports = [...SAMPLE_HEALTH_REPORTS, ...s.customReports, report].filter(
        (r) => r.profileId === report.profileId
      );
      return {
        customReports: [...s.customReports, report],
        timelineIndex: Math.max(0, nextReports.length - 1),
      };
    }),

  setConsent: (profileId, val) =>
    set((s) => ({
      consentByProfile: { ...s.consentByProfile, [profileId]: val },
    })),

  // Strict Profile Isolation: purge previous 3D highlights, drawers & consent
  switchProfile: (profileId) =>
    set((s) => {
      const profileReports = [...SAMPLE_HEALTH_REPORTS, ...s.customReports].filter(
        (r) => r.profileId === profileId
      );
      return {
        activeProfileId: profileId,
        selectedOrganId: null,
        hoveredOrganId: null,
        activeRegionPreset: 'full_body',
        viewMode: 'assembled',
        explodeFactor: 0,
        ghostMode: false,
        crossSectionOrgans: {},
        clipPlane: { enabled: false, axis: 'axial', offset: 1.15 },
        timelineIndex: Math.max(0, profileReports.length - 1),
        consentByProfile: { ...s.consentByProfile, [profileId]: false },
      };
    }),

  resetCameraAndView: () =>
    set({
      selectedOrganId: null,
      hoveredOrganId: null,
      activeRegionPreset: 'full_body',
      viewMode: 'assembled',
      explodeFactor: 0,
      ghostMode: false,
      crossSectionOrgans: {},
      clipPlane: { enabled: false, axis: 'axial', offset: 1.15 },
      layers: { ...DEFAULT_LAYERS },
    }),
}));
