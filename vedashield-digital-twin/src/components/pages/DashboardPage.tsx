import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Droplet,
  FileText,
  HeartPulse,
  Pill,
  ShieldAlert,
  TrendingUp,
  User,
} from 'lucide-react';
import { useHealthExplorerStore } from '../../store/useHealthExplorerStore';
import {
  FAMILY_PROFILES,
  GOVERNANCE_COLORS,
  SAMPLE_HEALTH_REPORTS,
  resolveHealthGraph,
} from '../../data/sampleHealthGraph';
import { ORGAN_LIST, OrganId } from '../../data/anatomyCatalog';

interface DashboardPageProps {
  onOpenExplorer: (organId?: OrganId) => void;
  onOpenUpload: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onOpenExplorer,
  onOpenUpload,
}) => {
  const { activeProfileId, switchProfile, customReports, language } =
    useHealthExplorerStore();
  const isHi = language === 'hi';

  const profile =
    FAMILY_PROFILES.find((p) => p.id === activeProfileId) || FAMILY_PROFILES[0];

  const profileReports = useMemo(
    () =>
      [...SAMPLE_HEALTH_REPORTS, ...customReports]
        .filter((r) => r.profileId === activeProfileId)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [activeProfileId, customReports]
  );

  const latestIdx = Math.max(0, profileReports.length - 1);
  const healthGraph = useMemo(
    () => resolveHealthGraph(profileReports, latestIdx),
    [profileReports, latestIdx]
  );
  const latestReport = profileReports[latestIdx] || null;

  const stats = useMemo(() => {
    const entries = Object.values(healthGraph);
    const attention = entries.filter((e) => e.state === 'attention').length;
    const normal = entries.filter((e) => e.state === 'info' || e.state === 'trend').length;
    const meds = entries.filter((e) => e.state === 'medication').length;
    const total = Math.max(1, attention + normal + meds);
    const score = Math.round(((normal + meds * 0.8) / total) * 100);
    return { attention, normal, meds, total: entries.length, score };
  }, [healthGraph]);

  const highlightedOrgans = useMemo(
    () =>
      Object.entries(healthGraph)
        .filter(([, v]) => v.state !== 'neutral')
        .map(([id, v]) => ({
          id: id as OrganId,
          meta: ORGAN_LIST.find((o) => o.id === id)!,
          ...v,
        }))
        .filter((o) => Boolean(o.meta)),
    [healthGraph]
  );

  const circumference = 2 * Math.PI * 36;
  const strokeDashoffset = circumference - (stats.score / 100) * circumference;

  return (
    <div className="min-h-full bg-[#080E17] text-slate-100 p-4 sm:p-6 pb-24 max-w-5xl mx-auto space-y-5">
      {/* Profile Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-cyan-400" />
            {isHi ? 'व्यक्तिगत स्वास्थ्य डैशबोर्ड' : 'Personal Health Dashboard'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {isHi
              ? 'प्रोफ़ाइल के अनुसार बायोमार्कर, अंग स्थिति और रुझान'
              : 'Profile-specific biomarkers, organ infographics, and clinical trends'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FAMILY_PROFILES.map((p) => (
            <button
              key={p.id}
              onClick={() => switchProfile(p.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                p.id === activeProfileId
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-[#0D1522] text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {p.name} ({p.relationship})
            </button>
          ))}
        </div>
      </div>

      {/* User Profile Card + Infographic Score Ring */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 p-4 sm:p-5 rounded-2xl bg-[#0D1522] border border-slate-800 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg"
                style={{ backgroundColor: profile.avatarColor }}
              >
                <User className="w-6 h-6" />
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold text-white">{profile.name}</div>
                <div className="text-xs text-slate-400">
                  {profile.relationship} · {profile.age} yrs ·{' '}
                  <span className="text-rose-300 font-semibold inline-flex items-center gap-1">
                    <Droplet className="w-3 h-3" /> {profile.bloodGroup}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => onOpenExplorer()}
              className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0"
            >
              <span>{isHi ? '3D ट्विन खोलें' : 'Open 3D Twin'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {profile.conditions.map((c) => (
              <span
                key={c}
                className="px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] text-slate-300"
              >
                {c}
              </span>
            ))}
          </div>
        </div>

        {/* SVG Readiness / Balance Ring */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0D1522] border border-slate-800 flex items-center gap-4">
          <div className="relative w-24 h-24 shrink-0">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r="36"
                stroke="#1E293B"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="44"
                cy="44"
                r="36"
                stroke="#38BDF8"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-extrabold text-white">{stats.score}%</span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400">
                {isHi ? 'संतुलन' : 'In-Range'}
              </span>
            </div>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-sky-300">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              <span>{stats.normal} {isHi ? 'सामान्य' : 'Normal'}</span>
            </div>
            <div className="flex items-center gap-2 text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>{stats.attention} {isHi ? 'समीक्षा' : 'Review'}</span>
            </div>
            <div className="flex items-center gap-2 text-purple-300">
              <span className="w-2 h-2 rounded-full bg-purple-400" />
              <span>{stats.meds} {isHi ? 'दवा मार्ग' : 'Medication'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#0D1522] border border-slate-800">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            {isHi ? 'कुल रिपोर्ट' : 'Total Reports'}
          </div>
          <div className="text-xl font-bold text-white mt-1">{profileReports.length}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#0D1522] border border-slate-800">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            {isHi ? 'बायोमार्कर' : 'Biomarkers'}
          </div>
          <div className="text-xl font-bold text-white mt-1">
            {latestReport ? latestReport.rows.length : 0}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#0D1522] border border-slate-800">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            {isHi ? 'डॉक्टर समीक्षा' : 'Needs Review'}
          </div>
          <div className="text-xl font-bold text-amber-300 mt-1">{stats.attention}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#0D1522] border border-slate-800">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Pill className="w-3.5 h-3.5 text-purple-400" />
            {isHi ? 'दवाइयां' : 'Medications'}
          </div>
          <div className="text-xl font-bold text-purple-300 mt-1">
            {latestReport ? latestReport.medications.length : 0}
          </div>
        </div>
      </div>

      {/* Organ Infographic Breakdown */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#0D1522] border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            {isHi ? 'अंग-वार स्थिति (3D पर क्लिक करें)' : 'Organ-Wise Visual Summary'}
          </h2>
          <button
            onClick={onOpenUpload}
            className="text-xs text-cyan-300 hover:underline font-semibold"
          >
            {isHi ? '+ नई रिपोर्ट अपलोड करें' : '+ Upload New Report'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {highlightedOrgans.map((org) => {
            const gov = GOVERNANCE_COLORS[org.state];
            const barWidth =
              org.state === 'attention' ? '82%' : org.state === 'medication' ? '68%' : '95%';
            return (
              <button
                key={org.id}
                onClick={() => onOpenExplorer(org.id)}
                className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 text-left transition-all space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {isHi ? org.meta.nameHi : org.meta.nameEn}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    style={{
                      backgroundColor: `${gov.hex}22`,
                      color: gov.hex,
                    }}
                  >
                    {isHi ? gov.labelHi : gov.labelEn}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: barWidth, backgroundColor: gov.hex }}
                  />
                </div>
                <div className="text-[11px] text-slate-400">
                  {org.rows.length > 0
                    ? `${org.rows[0].name}: ${org.rows[0].value} ${org.rows[0].unit}`
                    : org.medications[0]?.brandName || 'Active pathway'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
