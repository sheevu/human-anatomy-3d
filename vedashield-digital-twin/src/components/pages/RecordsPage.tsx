import React from 'react';
import { Users, FileText, ArrowRight, Calendar } from 'lucide-react';
import { useHealthExplorerStore } from '../../store/useHealthExplorerStore';
import { FAMILY_PROFILES, SAMPLE_HEALTH_REPORTS } from '../../data/sampleHealthGraph';

interface RecordsPageProps {
  onOpenExplorer: () => void;
}

export const RecordsPage: React.FC<RecordsPageProps> = ({ onOpenExplorer }) => {
  const {
    activeProfileId,
    switchProfile,
    customReports,
    setTimelineIndex,
    language,
  } = useHealthExplorerStore();

  const isHi = language === 'hi';
  const reports = [...SAMPLE_HEALTH_REPORTS, ...customReports]
    .filter((r) => r.profileId === activeProfileId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="min-h-full bg-[#080E17] text-slate-100 p-4 sm:p-6 pb-24 max-w-4xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-cyan-400" />
          {isHi ? 'परिवार और स्वास्थ्य रिकॉर्ड' : 'Family & Health Records'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          {isHi
            ? 'प्रोफ़ाइल चुनें और किसी भी रिपोर्ट को 3D डिजिटल ट्विन में देखें।'
            : 'Select a family profile and open any report directly in the 3D Digital Twin.'}
        </p>
      </div>

      {/* Profile Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {FAMILY_PROFILES.map((p) => {
          const active = p.id === activeProfileId;
          return (
            <button
              key={p.id}
              onClick={() => switchProfile(p.id)}
              className={`p-3 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                  : 'bg-[#0D1522] border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-bold">{p.name}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{p.relationship}</div>
            </button>
          );
        })}
      </div>

      {/* Reports List */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {isHi ? `उपलब्ध रिपोर्ट (${reports.length})` : `Available Reports (${reports.length})`}
        </h2>

        {reports.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#0D1522] border border-slate-800 text-center text-sm text-slate-400">
            {isHi ? 'इस प्रोफ़ाइल के लिए कोई रिपोर्ट नहीं मिली।' : 'No reports found for this profile yet.'}
          </div>
        ) : (
          reports.map((rep, idx) => (
            <div
              key={rep.id}
              className="p-4 rounded-2xl bg-[#0D1522] border border-slate-800 hover:border-cyan-500/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{rep.title}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {rep.date}
                  </span>
                  <span>{rep.labName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 text-[11px]">
                    {rep.rows.length} {isHi ? 'बायोमार्कर' : 'biomarkers'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setTimelineIndex(Math.max(0, reports.length - 1 - idx));
                  onOpenExplorer();
                }}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors shrink-0"
              >
                <span>{isHi ? '3D में देखें' : 'View in 3D'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
