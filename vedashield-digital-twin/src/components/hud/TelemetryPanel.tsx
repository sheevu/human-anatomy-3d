import React, { useMemo, useState } from 'react';
import { ANATOMY_CATALOG, OrganId } from '../../data/anatomyCatalog';
import {
  FAMILY_PROFILES,
  GOVERNANCE_COLORS,
  HealthReport,
  OrganGovernanceSummary,
} from '../../data/sampleHealthGraph';
import { useHealthExplorerStore } from '../../store/useHealthExplorerStore';
import { resolveLabReportRows } from '../../data/biomarkerMap';
import { LabReportExplorer } from './LabReportExplorer';
import {
  Activity,
  AlertTriangle,
  Check,
  Copy,
  FileText,
  HelpCircle,
  MessageCircle,
  Pill,
  Scissors,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';

interface TelemetryPanelProps {
  profileReports: HealthReport[];
  healthGraph: Record<OrganId, OrganGovernanceSummary>;
}

const PROVENANCE_BADGE = {
  EXPLICIT: 'bg-sky-950/90 text-sky-300 border-sky-500/60',
  DERIVED: 'bg-emerald-950/90 text-emerald-300 border-emerald-500/60',
  INFERRED: 'bg-purple-950/90 text-purple-300 border-purple-500/60',
} as const;

export function TelemetryPanel({ profileReports, healthGraph }: TelemetryPanelProps) {
  const {
    activeProfileId,
    selectedOrganId,
    language,
    timelineIndex,
    crossSectionOrgans,
    consentByProfile,
    labReportRows,
    selectOrgan,
    toggleOrganCrossSection,
    setConsent,
  } = useHealthExplorerStore();

  const [copied, setCopied] = useState(false);
  const evaluatedLabRows = useMemo(() => resolveLabReportRows(labReportRows), [labReportRows]);

  const profile = FAMILY_PROFILES.find((p) => p.id === activeProfileId) || FAMILY_PROFILES[0];
  const sortedReports = useMemo(
    () => [...profileReports].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [profileReports]
  );
  const activeReport =
    sortedReports[Math.min(Math.max(timelineIndex, 0), Math.max(0, sortedReports.length - 1))] || null;

  const selectedItem = selectedOrganId ? ANATOMY_CATALOG[selectedOrganId] : null;
  const selectedGov = selectedOrganId ? healthGraph[selectedOrganId] : null;
  const hasConsented = Boolean(consentByProfile[activeProfileId]);

  // Longitudinal Sparkline series for active organ or primary lab metric
  const sparklinePoints = useMemo(() => {
    const series: { date: string; label: string; value: number }[] = [];
    sortedReports.forEach((rep) => {
      const targetRow = selectedOrganId
        ? rep.rows.find((r) => r.organId === selectedOrganId)
        : rep.rows[0];
      if (targetRow) {
        series.push({
          date: rep.date,
          label: targetRow.name,
          value: targetRow.numericValue,
        });
      }
    });
    return series;
  }, [sortedReports, selectedOrganId]);

  const whatsappSummary = useMemo(() => {
    if (!activeReport) return '';
    const attentionRows = activeReport.rows.filter((r) => r.status !== 'within');
    const lines = [
      `VedaShield AI - Clinician Summary (${profile.name}, ${profile.relationship})`,
      `Report: ${activeReport.title} (${activeReport.date})`,
      `Lab: ${activeReport.labName}`,
      '',
      attentionRows.length > 0
        ? `Items for Doctor Review:\n${attentionRows
            .map((r) => `- ${r.name}: ${r.value} ${r.unit} (Ref: ${r.range}) [${r.provenance}]`)
            .join('\n')}`
        : 'All documented biomarkers are within printed reference limits.',
      '',
      'Educational telemetry summary only. Not a diagnosis or prescription.',
    ];
    return lines.join('\n');
  }, [activeReport, profile]);

  return (
    <aside className="glass-panel rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3.5 h-full overflow-y-auto custom-scrollbar">
      {/* 1. DETERMINISTIC LAB REPORT EXPLORER (ZERO EXTERNAL LLM API CALLS) */}
      <LabReportExplorer evaluatedRows={evaluatedLabRows} />

      {/* 2. LONGITUDINAL TREND SPARKLINE */}
      {sparklinePoints.length > 0 && (
        <section className="rounded-xl border border-[#1E293B] bg-[#0B1320]/80 p-3 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <TrendingUp className="w-3.5 h-3.5" />
              {sparklinePoints[0].label} Trend
            </span>
            <span className="font-mono text-slate-400">{sparklinePoints.length} point(s)</span>
          </div>
          <div className="h-14 w-full flex items-end gap-2 px-1">
            {sparklinePoints.map((pt, i) => {
              const max = Math.max(...sparklinePoints.map((p) => p.value), 1);
              const pct = Math.max(20, Math.round((pt.value / max) * 100));
              return (
                <div key={pt.date + i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[9px] font-mono text-sky-300">{pt.value}</span>
                  <div
                    className="w-full rounded-t bg-gradient-to-t from-sky-500/30 to-emerald-400/80 border-t border-emerald-300 transition-all"
                    style={{ height: `${pct * 0.35}px` }}
                  />
                  <span className="text-[8px] font-mono text-slate-500">{pt.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. "WHY AM I SEEING THIS?" BILINGUAL EVIDENCE & SAFETY DRAWER */}
      {selectedItem && selectedGov ? (
        <section className="rounded-xl border border-sky-500/40 bg-[#0B1320]/90 p-3 space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: GOVERNANCE_COLORS[selectedGov.state].hex }}
                />
                <h3 className="font-bold text-sm text-white">
                  {language === 'hi' ? selectedItem.nameHi : selectedItem.nameEn}
                </h3>
              </div>
              <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                {selectedItem.scientificName} · {selectedItem.cavity.toUpperCase()}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                  GOVERNANCE_COLORS[selectedGov.state].badgeClass
                }`}
              >
                {language === 'hi'
                  ? GOVERNANCE_COLORS[selectedGov.state].labelHi
                  : GOVERNANCE_COLORS[selectedGov.state].labelEn}
              </span>
              <button
                onClick={() => selectOrgan(null)}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                title="Close Organ Drawer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Toggleable Internal Cross-Section (Kidneys, Heart, Pancreas, Right Lung) */}
          {selectedItem.supportsCrossSection && (
            <button
              onClick={() => toggleOrganCrossSection(selectedItem.id)}
              className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all ${
                crossSectionOrgans[selectedItem.id]
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-sky-500/50'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>
                {crossSectionOrgans[selectedItem.id]
                  ? 'Hide Internal Sagittal Cross-Section'
                  : 'Reveal Internal Cross-Section (Cortex / Duct / Chambers)'}
              </span>
            </button>
          )}

          {/* Bilingual Plain-Language Summary */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs space-y-1">
            <p className="text-slate-200">{selectedItem.summaryEn}</p>
            <p className="text-emerald-300/90 text-[11px] border-t border-slate-800 pt-1">
              {selectedItem.summaryHi}
            </p>
          </div>

          {/* Provenance & Raw Biomarkers */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <HelpCircle className="w-3 h-3 text-sky-400" />
              <span>Why am I seeing this?</span>
            </div>

            {selectedGov.rows.length > 0 ? (
              selectedGov.rows.map((r) => (
                <div
                  key={r.id}
                  className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{r.name}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-black border ${
                        PROVENANCE_BADGE[r.provenance]
                      }`}
                    >
                      {r.provenance}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span style={{ color: GOVERNANCE_COLORS[selectedGov.state].hex }}>
                      {r.value} {r.unit}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Ref: {r.range} · {r.reportDate}
                    </span>
                  </div>
                  {r.deltaText && (
                    <div className="text-[10px] text-emerald-300 font-semibold">{r.deltaText}</div>
                  )}
                  <p className="text-[10px] text-slate-400">
                    {language === 'hi' ? r.clinicalNoteHi : r.clinicalNoteEn}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-[11px] text-slate-400 italic">
                No direct lab parameter recorded for this organ in the selected date report.
              </p>
            )}
          </div>

          {/* Linked Allopathic Medications */}
          {selectedGov.medications.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1">
                <Pill className="w-3 h-3" />
                <span>Linked Medications (Purple Clearance Pathway)</span>
              </div>
              {selectedGov.medications.map((med) => (
                <div
                  key={med.brandName}
                  className="p-2 rounded-lg bg-purple-950/25 border border-purple-500/40 text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-200">
                      {med.brandName} → {med.genericMolecule}
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-purple-950 border border-purple-500/60 text-purple-200">
                      INFERRED
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-300">
                    {language === 'hi' ? med.mechanismHi : med.mechanismEn}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Ayurveda & Integrative Safety Notes */}
          <div className="p-2.5 rounded-lg bg-teal-950/25 border border-teal-700/40 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Ayurveda & Integrative Safety Notes</span>
            </div>
            <p className="text-[10px] text-amber-200/90 flex items-start gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Strictly non-substitutive. Never stop or alter prescribed doses based on herbal context.
              </span>
            </p>
            {selectedGov.herbWarnings.map((h) => (
              <div
                key={h.herbName}
                className="p-2 rounded bg-slate-900/90 border border-amber-600/40 text-[10px] space-y-0.5"
              >
                <div className="font-bold text-amber-300 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  <span>
                    {h.herbName} ({h.herbHi})
                  </span>
                </div>
                <p className="text-slate-300">{language === 'hi' ? h.guidanceHi : h.guidanceEn}</p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-[#1E293B] bg-[#0B1320]/60 p-3 text-xs text-slate-300 flex items-start gap-2">
          <Activity className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-white">Select any 3D organ or biomarker chip</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Hover or click any structure in the Digital Twin to glide the camera, reveal Ghost Mode, and inspect deterministic provenance.
            </p>
          </div>
        </section>
      )}

      {/* 4. CONSENT-GATED WHATSAPP CLINICIAN SUMMARY */}
      {activeReport && (
        <section className="rounded-xl border border-[#1E293B] bg-[#0B1320]/80 p-3 space-y-2 mt-auto">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-400">
            <span className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Clinician Summary ({profile.relationship})
            </span>
          </div>

          <label className="flex items-start gap-2 text-[10px] text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasConsented}
              onChange={(e) => setConsent(activeProfileId, e.target.checked)}
              className="mt-0.5 accent-emerald-500"
            />
            <span>
              I confirm consent to share <strong>{profile.name}</strong>'s summary for doctor review.
            </span>
          </label>

          <div className="flex items-center gap-2">
            <button
              disabled={!hasConsented}
              onClick={() => {
                navigator.clipboard?.writeText(whatsappSummary);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="flex-1 py-1.5 px-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-[11px] font-bold flex items-center justify-center gap-1.5 text-slate-200"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              disabled={!hasConsented}
              onClick={() => {
                const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappSummary)}`;
                window.open(url, '_blank', 'noopener,noreferrer');
              }}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-[11px] font-bold flex items-center justify-center gap-1.5 text-white"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>
        </section>
      )}
    </aside>
  );
}
