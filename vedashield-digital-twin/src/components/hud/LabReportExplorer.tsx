import React, { useMemo, useState } from 'react';
import {
  EvaluatedBiomarkerRow,
  LabReportJsonRow,
  VISUAL_STATUS_RULES,
} from '../../data/biomarkerMap';
import { useHealthExplorerStore } from '../../store/useHealthExplorerStore';
import { FileJson, FlaskConical, RotateCcw, ShieldAlert, Upload } from 'lucide-react';

interface LabReportExplorerProps {
  evaluatedRows: EvaluatedBiomarkerRow[];
}

export function LabReportExplorer({ evaluatedRows }: LabReportExplorerProps) {
  const {
    selectedBiomarkerId,
    selectedOrganId,
    selectBiomarker,
    loadSampleLabReport,
    setCustomLabReport,
  } = useHealthExplorerStore();

  const [uploadError, setUploadError] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<'sample' | 'custom'>('sample');

  const groupedByOrgan = useMemo(() => {
    const groups: Record<string, EvaluatedBiomarkerRow[]> = {};
    evaluatedRows.forEach((row) => {
      if (!groups[row.organGroupLabel]) groups[row.organGroupLabel] = [];
      groups[row.organGroupLabel].push(row);
    });
    return Object.entries(groups);
  }, [evaluatedRows]);

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const arr: LabReportJsonRow[] = Array.isArray(parsed) ? parsed : parsed?.rows || [];
      if (!Array.isArray(arr) || arr.length === 0) {
        setUploadError('JSON must be a non-empty array of { biomarker, value, unit, refMin, refMax, labSource }.');
        return;
      }
      setCustomLabReport(arr);
      setSourceMode('custom');
    } catch {
      setUploadError('Invalid JSON format. Please upload valid structured lab JSON.');
    }
  };

  return (
    <div className="rounded-xl border border-cyan-400/25 bg-[#091522]/90 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black tracking-widest uppercase text-cyan-300 flex items-center gap-1.5">
          <FlaskConical className="w-3.5 h-3.5" />
          Lab Report Explorer (Offline)
        </span>
        <span className="text-[9px] font-mono text-slate-400">{evaluatedRows.length} biomarkers</span>
      </div>

      {/* Load Sample Report / Upload JSON Report Toggle */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => {
            loadSampleLabReport();
            setSourceMode('sample');
            setUploadError('');
          }}
          className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all flex items-center justify-center gap-1 ${
            sourceMode === 'sample'
              ? 'bg-cyan-500/20 border-cyan-300 text-white'
              : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          <span>Load Sample Report</span>
        </button>

        <label
          className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border cursor-pointer transition-all flex items-center justify-center gap-1 ${
            sourceMode === 'custom'
              ? 'bg-cyan-500/20 border-cyan-300 text-white'
              : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          <Upload className="w-3 h-3" />
          <span>Upload JSON Report</span>
          <input type="file" accept=".json,application/json" onChange={handleJsonUpload} className="hidden" />
        </label>
      </div>

      {uploadError && (
        <div className="p-2 rounded-lg bg-amber-950/60 border border-amber-500/50 text-[10px] text-amber-200 flex items-center gap-1.5">
          <FileJson className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Parsed Biomarkers Grouped by Organ */}
      <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-0.5">
        {groupedByOrgan.map(([organLabel, rows]) => (
          <div key={organLabel} className="space-y-1">
            <div className="text-[9px] font-black uppercase tracking-wider text-slate-400 px-1">
              {organLabel}
            </div>
            {rows.map((row) => {
              const rule = VISUAL_STATUS_RULES[row.status];
              const isSelected = selectedBiomarkerId === row.id || selectedOrganId === row.organId;
              return (
                <button
                  key={row.id}
                  onClick={() => selectBiomarker(row)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 transition-all ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-300 text-white shadow-[0_0_12px_rgba(0,240,255,0.2)]'
                      : 'bg-slate-900/70 border-slate-800 text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: rule.colorHex }}
                      />
                      <span className="truncate">{row.biomarker}</span>
                    </div>
                    <div className="text-[9px] font-mono text-slate-400 truncate">
                      Ref: {row.refMin}–{row.refMax} {row.unit} · {row.labSource}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono font-black text-xs" style={{ color: rule.colorHex }}>
                      {row.value} {row.unit}
                    </div>
                    <div className="text-[8px] uppercase font-bold text-slate-400">
                      {row.status}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Neutral Disclaimer Footer */}
      <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 text-[9px] text-slate-400 flex items-start gap-1.5 leading-snug">
        <ShieldAlert className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          Visual representation of verified lab report values for educational exploration only. Not a medical diagnosis.
        </span>
      </div>
    </div>
  );
}
