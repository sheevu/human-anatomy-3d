import React, { useState } from 'react';
import { LabReportJsonRow, SAMPLE_VERIFIED_LAB_REPORT } from '../../data/biomarkerMap';
import { parseAnyLabReportFile } from '../../services/clientReportParser';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FileText,
  FlaskConical,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';

interface ReportUploadLandingProps {
  onLaunchExplorer: (rows: LabReportJsonRow[], title: string, previewSnippet?: string) => void;
}

const PRESET_REPORTS: {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  rows: LabReportJsonRow[];
}[] = [
  {
    id: 'metabolic-full',
    title: 'Comprehensive Metabolic, Lipid & Organ Panel',
    subtitle: '9 biomarkers across Liver, Heart, Kidneys, Lungs & Brain (Dr. Lal PathLabs / SRL)',
    badge: 'Recommended Demo',
    rows: SAMPLE_VERIFIED_LAB_REPORT,
  },
  {
    id: 'cardio-renal',
    title: 'Senior Cardio-Renal Watch Panel',
    subtitle: 'Focus on Serum Creatinine (1.52 mg/dL), eGFR (54 mL/min), LDL (138 mg/dL), SpO2 (97%)',
    badge: 'Renal + Cardiac',
    rows: [
      { biomarker: 'Serum Creatinine', value: 1.52, unit: 'mg/dL', refMin: 0.7, refMax: 1.3, labSource: 'SRL Diagnostics', testDate: '2026-12-05' },
      { biomarker: 'eGFR', value: 54, unit: 'mL/min', refMin: 60, refMax: 120, labSource: 'SRL Diagnostics', testDate: '2026-12-05' },
      { biomarker: 'LDL Cholesterol', value: 138, unit: 'mg/dL', refMin: 0, refMax: 100, labSource: 'SRL Diagnostics', testDate: '2026-12-05' },
      { biomarker: 'SpO2', value: 97, unit: '%', refMin: 95, refMax: 100, labSource: 'Apollo Vitals', testDate: '2026-12-05' },
    ],
  },
  {
    id: 'hepatic-neuro',
    title: 'Hepatic & Neuro-Vitamin Screening',
    subtitle: 'ALT (68 U/L), AST (52 U/L), Bilirubin (0.9 mg/dL), Vitamin B12 (158 pg/mL)',
    badge: 'Liver + Brain',
    rows: [
      { biomarker: 'ALT (SGPT)', value: 68, unit: 'U/L', refMin: 7, refMax: 56, labSource: 'Apollo Diagnostics', testDate: '2026-12-08' },
      { biomarker: 'AST (SGOT)', value: 52, unit: 'U/L', refMin: 10, refMax: 40, labSource: 'Apollo Diagnostics', testDate: '2026-12-08' },
      { biomarker: 'Bilirubin', value: 0.9, unit: 'mg/dL', refMin: 0.2, refMax: 1.2, labSource: 'Apollo Diagnostics', testDate: '2026-12-08' },
      { biomarker: 'Vitamin B12', value: 158, unit: 'pg/mL', refMin: 200, refMax: 900, labSource: 'Apollo Diagnostics', testDate: '2026-12-08' },
    ],
  },
];

export function ReportUploadLanding({ onLaunchExplorer }: ReportUploadLandingProps) {
  const [isParsing, setIsParsing] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<{
    title: string;
    fileName: string;
    fileType: string;
    rows: LabReportJsonRow[];
    rawSnippet: string;
  } | null>(null);
  const [pasteText, setPasteText] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsing(true);
    const result = await parseAnyLabReportFile(file);
    setParsedPreview(result);
    setIsParsing(false);
  };

  const handleParsePasted = async () => {
    if (!pasteText.trim()) return;
    const blob = new Blob([pasteText], { type: 'text/plain' });
    const file = new File([blob], 'pasted-report.txt', { type: 'text/plain' });
    setIsParsing(true);
    const result = await parseAnyLabReportFile(file);
    setParsedPreview(result);
    setIsParsing(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[radial-gradient(ellipse_at_top,#0f2942_0%,#080E17_60%,#050911_100%)] text-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col justify-center gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_24px_rgba(56,189,248,0.25)]">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  VedaShield AI
                </h1>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-bold uppercase tracking-wider">
                  Step 1 · Lab Report Intake
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400">
                Upload any PDF, JSON, CSV, or text lab report — parsed 100% offline in your browser before launching the 3D Full-Body Digital Twin.
              </p>
            </div>
          </div>
        </div>

        {/* Main 2-Column Intake Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: File / PDF / Text Dropzone */}
          <div className="lg:col-span-7 glass-panel rounded-2xl border border-cyan-400/25 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black tracking-widest uppercase text-cyan-300 flex items-center gap-2">
                <UploadCloud className="w-4 h-4" />
                Upload PDF, JSON, CSV, Image, or Text Report
              </span>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-2 py-0.5 rounded-full">
                Zero External APIs
              </span>
            </div>

            <label className="flex flex-col items-center justify-center gap-2.5 p-7 rounded-xl border-2 border-dashed border-cyan-400/35 bg-[#081320]/80 hover:bg-[#0b1b2d]/90 hover:border-cyan-300/70 cursor-pointer transition-all text-center">
              <UploadCloud className="w-10 h-10 text-cyan-300" />
              <div className="text-sm font-bold text-white">
                {isParsing ? 'Parsing biomarkers client-side...' : 'Click to choose Lab Report PDF / JSON / TXT / CSV'}
              </div>
              <p className="text-xs text-slate-400 max-w-md">
                Extracts ALT/SGPT, AST/SGOT, Bilirubin, LDL/HDL, Creatinine, eGFR, SpO2, Vitamin B12, Vitamin D3 & Glucose locally with pdf.js.
              </p>
              <input
                type="file"
                accept=".pdf,.json,.txt,.csv,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {/* Quick Paste Lab Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Or paste raw lab report text:</span>
                <button
                  type="button"
                  onClick={handleParsePasted}
                  disabled={!pasteText.trim()}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold hover:bg-cyan-500/30 disabled:opacity-40"
                >
                  Parse Text
                </button>
              </div>
              <textarea
                rows={3}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Example: ALT (SGPT): 68 U/L, LDL Cholesterol: 148 mg/dL, Serum Creatinine: 1.42 mg/dL, Vitamin B12: 158 pg/mL"
                className="w-full rounded-xl bg-[#07101b] border border-slate-700/80 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            {parsedPreview && (
              <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Parsed {parsedPreview.rows.length} biomarkers from {parsedPreview.fileName} ({parsedPreview.fileType})
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      onLaunchExplorer(
                        parsedPreview.rows,
                        parsedPreview.title,
                        parsedPreview.rawSnippet
                      )
                    }
                    className="px-3.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-[0_0_20px_rgba(56,189,248,0.4)]"
                  >
                    <span>Open 3D Full Body</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {parsedPreview.rows.map((r, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-[10px] font-mono text-slate-200"
                    >
                      {r.biomarker}: {r.value} {r.unit}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Instant Clickable Sample Reports */}
          <div className="lg:col-span-5 glass-panel rounded-2xl border border-cyan-400/25 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black tracking-widest uppercase text-cyan-300 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4" />
                  Or Click a Verified Sample Report
                </span>
              </div>

              <div className="space-y-2.5">
                {PRESET_REPORTS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => onLaunchExplorer(preset.rows, preset.title)}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-700/80 bg-[#081320]/90 hover:bg-[#0d1f33] hover:border-cyan-400/60 transition-all group space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-white group-hover:text-cyan-200 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span>{preset.title}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 shrink-0">
                        {preset.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{preset.subtitle}</p>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-cyan-300 pt-0.5">
                      <Sparkles className="w-3 h-3" />
                      <span>Click to launch Full-Body 3D View →</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[10px] text-slate-400 flex items-start gap-2">
              <Activity className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                Visual representation of verified lab report values for educational exploration only. Not a medical diagnosis.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
