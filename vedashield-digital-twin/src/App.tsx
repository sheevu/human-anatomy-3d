import React, { useMemo, useState } from 'react';
import {
  ORGAN_LIST,
  RegionPresetKey,
  SystemLayerKey,
} from './data/anatomyCatalog';
import {
  FAMILY_PROFILES,
  GOVERNANCE_COLORS,
  SAMPLE_HEALTH_REPORTS,
  resolveHealthGraph,
} from './data/sampleHealthGraph';
import { useHealthExplorerStore, ViewMode } from './store/useHealthExplorerStore';
import { AnatomyScene } from './components/canvas/AnatomyScene';
import { TelemetryPanel } from './components/hud/TelemetryPanel';
import { ReportUploadLanding } from './components/landing/ReportUploadLanding';
import { AnatomyQuizModal } from './components/hud/AnatomyQuizModal';
import { AuthModal } from './components/auth/AuthModal';
import { RecordsPage } from './components/pages/RecordsPage';
import { MedsSafetyPage } from './components/pages/MedsSafetyPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { DashboardPage } from './components/pages/DashboardPage';
import {
  Activity,
  ArrowLeft,
  Award,
  Box,
  Calendar,
  Eye,
  EyeOff,
  FileUp,
  Globe,
  Layers,
  LayoutDashboard,
  List,
  PanelRightClose,
  PanelRightOpen,
  Pill,
  RotateCcw,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
  Undo2,
  Users,
  X,
} from 'lucide-react';

type BottomSystemPill = 'all' | 'skeletal' | 'digestive' | 'circulatory' | 'respiratory' | 'nervous';

export default function App() {
  const {
    activeProfileId,
    selectedOrganId,
    viewMode,
    explodeFactor,
    clipPlane,
    layers,
    language,
    timelineIndex,
    customReports,
    showCallouts,
    accessibleIndexOpen,
    hiddenOrgans,
    isolateMode,
    quizOpen,
    setLanguage,
    selectOrgan,
    hideSelectedOrgan,
    undoHideOrgan,
    setIsolateMode,
    setQuizOpen,
    setRegionPreset,
    setViewMode,
    setExplodeFactor,
    setClipPlane,
    toggleLayer,
    setTimelineIndex,
    setShowCallouts,
    setAccessibleIndexOpen,
    switchProfile,
    resetCameraAndView,
  } = useHealthExplorerStore();

  const [activeBottomPill, setActiveBottomPill] = useState<BottomSystemPill>('all');
  const [telemetryOpen, setTelemetryOpen] = useState(true);
  const [viewPage, setViewPage] = useState<'upload' | 'dashboard' | 'explorer' | 'records' | 'meds' | 'settings'>('upload');
  const [authOpen, setAuthOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const setCustomLabReport = useHealthExplorerStore((s) => s.setCustomLabReport);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ORGAN_LIST.filter(
      (o) =>
        o.nameEn.toLowerCase().includes(q) ||
        o.nameHi.toLowerCase().includes(q) ||
        o.scientificName.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const profileReports = useMemo(
    () =>
      [...SAMPLE_HEALTH_REPORTS, ...customReports]
        .filter((r) => r.profileId === activeProfileId)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [activeProfileId, customReports]
  );

  const healthGraph = useMemo(
    () => resolveHealthGraph(profileReports, timelineIndex),
    [profileReports, timelineIndex]
  );

  const renderMobileNav = () => (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#0A111C]/95 backdrop-blur-md border-t border-slate-800/90 px-2 py-1.5 flex items-center justify-around sm:justify-center sm:gap-4">
      {[
        { id: 'upload' as const, label: language === 'hi' ? 'अपलोड' : 'Upload', icon: FileUp },
        { id: 'dashboard' as const, label: language === 'hi' ? 'डैशबोर्ड' : 'Dashboard', icon: LayoutDashboard },
        { id: 'explorer' as const, label: language === 'hi' ? '3D ट्विन' : '3D Twin', icon: Box },
        { id: 'records' as const, label: language === 'hi' ? 'रिकॉर्ड' : 'Records', icon: Users },
        { id: 'meds' as const, label: language === 'hi' ? 'दवाइयां' : 'Meds', icon: Pill },
        { id: 'settings' as const, label: language === 'hi' ? 'शेयर' : 'Share', icon: Settings },
      ].map((tab) => {
        const Icon = tab.icon;
        const active = viewPage === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setViewPage(tab.id)}
            className={`flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 px-3 py-1.5 rounded-xl text-[10px] sm:text-xs font-semibold transition-colors ${
              active
                ? 'text-cyan-300 bg-cyan-500/15'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );

  if (viewPage === 'upload') {
    return (
      <>
        <ReportUploadLanding
          onLaunchExplorer={(rows) => {
            setCustomLabReport(rows);
            resetCameraAndView();
            setViewPage('explorer');
          }}
        />
        {renderMobileNav()}
        <AuthModal
          isOpen={authOpen}
          onLoginAsGuest={() => setAuthOpen(false)}
          onLoginWithGoogle={() => setAuthOpen(false)}
        />
      </>
    );
  }

  if (viewPage === 'dashboard') {
    return (
      <div className="h-screen w-screen overflow-y-auto bg-[#080E17]">
        <DashboardPage
          onOpenExplorer={(organId) => {
            if (organId) selectOrgan(organId);
            setViewPage('explorer');
          }}
          onOpenUpload={() => setViewPage('upload')}
        />
        {renderMobileNav()}
      </div>
    );
  }

  if (viewPage === 'records') {
    return (
      <div className="h-screen w-screen overflow-y-auto bg-[#080E17]">
        <RecordsPage onOpenExplorer={() => setViewPage('explorer')} />
        {renderMobileNav()}
      </div>
    );
  }

  if (viewPage === 'meds') {
    return (
      <div className="h-screen w-screen overflow-y-auto bg-[#080E17]">
        <MedsSafetyPage
          onInspectOrgan={(organId) => {
            selectOrgan(organId);
            setViewPage('explorer');
          }}
        />
        {renderMobileNav()}
      </div>
    );
  }

  if (viewPage === 'settings') {
    return (
      <div className="h-screen w-screen overflow-y-auto bg-[#080E17]">
        <SettingsPage />
        {renderMobileNav()}
      </div>
    );
  }

  const activeReport =
    profileReports[Math.min(Math.max(timelineIndex, 0), Math.max(0, profileReports.length - 1))] ||
    null;

  const handleSystemPill = (pill: BottomSystemPill) => {
    setActiveBottomPill(pill);
    if (pill === 'all') {
      resetCameraAndView();
      return;
    }
    const presetMap: Record<Exclude<BottomSystemPill, 'all'>, RegionPresetKey> = {
      skeletal: 'skeletal',
      digestive: 'abdomen',
      circulatory: 'thorax',
      respiratory: 'thorax',
      nervous: 'full_body',
    };
    setRegionPreset(presetMap[pill]);
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[radial-gradient(ellipse_at_top,#0f2942_0%,#08111c_55%,#050b12_100%)] text-slate-100 overflow-x-hidden lg:overflow-hidden">
      {/* Top Holographic Header & Family Care Switcher */}
      <header className="glass-panel border-b border-cyan-400/20 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 z-30 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(56,189,248,0.25)]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-black tracking-wide uppercase text-white">
                VedaShield AI
              </h1>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-bold">
                ANATOMY EXPLORER 3D
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              Sudarshan AI Labs · Interactive Clinical Digital Twin
            </p>
          </div>
        </div>

        {/* Family Care Profile Switcher (Purges 3D Highlights & Consents Immediately) */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
          {FAMILY_PROFILES.map((prof) => {
            const isActive = prof.id === activeProfileId;
            return (
              <button
                key={prof.id}
                onClick={() => switchProfile(prof.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition-all shrink-0 ${
                  isActive
                    ? 'bg-cyan-500/20 border-cyan-300 text-white shadow-[0_0_14px_rgba(56,189,248,0.3)]'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: prof.avatarColor }}
                />
                <span>{prof.relationship}</span>
              </button>
            );
          })}
        </div>

        {/* Language, Organ Index, Telemetry Toggle & Reset */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewPage('upload')}
            className="px-2.5 py-1 rounded-xl border border-cyan-400/30 bg-cyan-500/15 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 flex items-center gap-1"
            title="Upload / Switch Lab Report"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload Report</span>
          </button>
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="px-2.5 py-1 rounded-xl border border-cyan-400/25 bg-slate-900/80 text-[11px] font-bold text-cyan-200 hover:border-cyan-300 flex items-center gap-1"
            title="Toggle English / Hindi Labels"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'EN' : 'हिं'}</span>
          </button>
          <button
            onClick={() => setAccessibleIndexOpen(!accessibleIndexOpen)}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 ${
              accessibleIndexOpen
                ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                : 'border-cyan-400/25 bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Index</span>
          </button>
          <button
            onClick={() => setTelemetryOpen(!telemetryOpen)}
            className="hidden lg:flex px-2.5 py-1 rounded-xl border border-cyan-400/25 bg-slate-900/80 text-[11px] font-bold text-cyan-200 hover:border-cyan-300 items-center gap-1"
          >
            {telemetryOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span>Telemetry</span>
          </button>
          <button
            onClick={() => handleSystemPill('all')}
            className="px-2.5 py-1 rounded-xl border border-cyan-400/25 bg-slate-900/80 text-[11px] font-bold text-slate-300 hover:text-white flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 lg:min-h-0 gap-2.5 p-2.5">
        {/* Hero Glassmorphic ANATOMY EXPLORER Frame */}
        <section
          className={`${
            telemetryOpen ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12'
          } relative rounded-2xl border border-cyan-400/25 bg-[#091522]/85 shadow-[0_0_45px_rgba(56,189,248,0.12)] overflow-hidden flex flex-col min-h-[500px] lg:min-h-0`}
        >
          {/* Inside-Frame Top Bar: ANATOMY EXPLORER + Search + Exploration Modes + Hide/Isolate/Quiz */}
          <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
              <div className="px-3 py-1 rounded-xl bg-[#09192b]/80 border border-cyan-400/25 backdrop-blur-md text-[11px] font-bold tracking-widest uppercase text-cyan-100 flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-cyan-300" />
                <span className="hidden sm:inline">ANATOMY EXPLORER</span>
              </div>

              {/* Intelligent Structure Search */}
              <div className="relative">
                <div className="flex items-center bg-[#09192b]/85 border border-cyan-400/30 rounded-xl px-2.5 py-1 backdrop-blur-md">
                  <Search className="w-3.5 h-3.5 text-cyan-300 mr-1.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search organ..."
                    className="bg-transparent text-[11px] text-white placeholder-slate-400 focus:outline-none w-28 sm:w-36"
                  />
                </div>
                {searchMatches.length > 0 && (
                  <div className="absolute left-0 top-full mt-1 w-56 glass-panel rounded-xl border border-cyan-400/40 p-1 shadow-2xl z-40">
                    {searchMatches.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          selectOrgan(m.id);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] text-slate-200 hover:bg-cyan-500/20 hover:text-white flex items-center justify-between"
                      >
                        <span>{language === 'hi' ? m.nameHi : m.nameEn}</span>
                        <span className="text-[9px] font-mono text-cyan-300">{m.cavity}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="glass-panel rounded-full px-2 py-1 flex items-center gap-1 pointer-events-auto flex-wrap">
              {(
                [
                  { id: 'assembled', label: 'Assembled', icon: Eye },
                  { id: 'exploded', label: 'Exploded', icon: Sparkles },
                  { id: 'peel', label: 'Layer Peel', icon: Layers },
                  { id: 'clipping', label: 'Slice', icon: Scissors },
                ] as { id: ViewMode; label: string; icon: React.ComponentType<any> }[]
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => setViewMode(m.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all ${
                      viewMode === m.id
                        ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.5)]'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span className="hidden md:inline">{m.label}</span>
                  </button>
                );
              })}
              <button
                onClick={() => setIsolateMode(!isolateMode)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                  isolateMode ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
                title="Isolate Selected Organ"
              >
                <Target className="w-3 h-3" />
                <span className="hidden xl:inline">Isolate</span>
              </button>
              <button
                onClick={hideSelectedOrgan}
                disabled={!selectedOrganId}
                className="px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 text-slate-300 hover:text-white disabled:opacity-40"
                title="Hide Selected Organ"
              >
                <EyeOff className="w-3 h-3" />
              </button>
              <button
                onClick={undoHideOrgan}
                disabled={hiddenOrgans.length === 0}
                className="px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 text-amber-300 disabled:opacity-40"
                title="Undo Hide"
              >
                <Undo2 className="w-3 h-3" />
              </button>
              <button
                onClick={() => setQuizOpen(true)}
                className="px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 text-emerald-300 hover:bg-emerald-500/20"
                title="Open 3D Anatomy Quiz"
              >
                <Award className="w-3 h-3" />
                <span className="hidden xl:inline">Quiz</span>
              </button>
              <button
                onClick={() => setShowCallouts(!showCallouts)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                  showCallouts ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Tag className="w-3 h-3" />
                <span className="hidden sm:inline">Labels</span>
              </button>
            </div>
          </div>

          {/* Interactive Mode Sub-HUDs */}
          {viewMode === 'exploded' && (
            <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 glass-panel rounded-xl px-3 py-1.5 flex items-center gap-2.5 text-xs">
              <span className="text-[10px] font-bold uppercase text-cyan-300">Radial Explode:</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                className="w-28 accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono text-[10px] text-white">{Math.round(explodeFactor * 100)}%</span>
            </div>
          )}

          {viewMode === 'peel' && (
            <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 glass-panel rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px]">
              {(
                [
                  { id: 'skin', label: 'Skin Shell' },
                  { id: 'skeletal', label: 'Skeletal' },
                  { id: 'cardiopulmonary', label: 'Cardiopulmonary' },
                  { id: 'digestive', label: 'Digestive' },
                  { id: 'renal', label: 'Renal' },
                  { id: 'vascular', label: 'Vascular' },
                ] as { id: SystemLayerKey; label: string }[]
              ).map((l) => (
                <button
                  key={l.id}
                  onClick={() => toggleLayer(l.id)}
                  className={`px-2 py-0.5 rounded-lg font-bold border transition-all ${
                    layers[l.id]
                      ? 'bg-cyan-500/20 border-cyan-300 text-cyan-100'
                      : 'bg-slate-900 border-slate-700 text-slate-500 line-through'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}

          {viewMode === 'clipping' && (
            <div className="absolute top-14 left-1/2 -translate-x-1/2 z-20 glass-panel rounded-xl px-3 py-1.5 flex items-center gap-2 text-[10px]">
              {(['axial', 'sagittal', 'coronal'] as const).map((ax) => (
                <button
                  key={ax}
                  onClick={() =>
                    setClipPlane({ axis: ax, offset: ax === 'axial' ? 1.15 : 0.0 })
                  }
                  className={`px-2 py-0.5 rounded font-bold uppercase ${
                    clipPlane.axis === ax ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {ax}
                </button>
              ))}
              <input
                type="range"
                min={clipPlane.axis === 'axial' ? 0.4 : -0.25}
                max={clipPlane.axis === 'axial' ? 1.7 : 0.25}
                step="0.02"
                value={clipPlane.offset}
                onChange={(e) => setClipPlane({ offset: parseFloat(e.target.value) })}
                className="w-24 accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono text-cyan-300">{clipPlane.offset.toFixed(2)}m</span>
            </div>
          )}

          {/* Accessible 2D Organ Index Fallback Drawer */}
          {accessibleIndexOpen && (
            <div className="absolute top-14 left-3 bottom-24 w-64 z-30 glass-panel rounded-xl p-3 flex flex-col gap-2 overflow-y-auto custom-scrollbar">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="text-xs font-bold text-white">2D Organ Index ({ORGAN_LIST.length})</span>
                <button onClick={() => setAccessibleIndexOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {ORGAN_LIST.map((org) => {
                const st = healthGraph[org.id]?.state || 'neutral';
                return (
                  <button
                    key={org.id}
                    onClick={() => selectOrgan(org.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between transition-all ${
                      selectedOrganId === org.id
                        ? 'bg-cyan-500/20 border-cyan-300 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="truncate">{language === 'hi' ? org.nameHi : org.nameEn}</span>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: GOVERNANCE_COLORS[st].hex }}
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* 3D Canvas */}
          <div className="flex-1 min-h-0">
            <AnatomyScene healthGraph={healthGraph} />
          </div>

          {/* Reference-Style Bottom Glowing System Pills (SKELETAL | DIGESTIVE | CIRCULATORY | RESPIRATORY | NERVOUS) */}
          <div className="absolute bottom-11 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 max-w-[96%] overflow-x-auto px-2 py-1">
            {(
              [
                { id: 'skeletal', label: 'SKELETAL' },
                { id: 'digestive', label: 'DIGESTIVE' },
                { id: 'circulatory', label: 'CIRCULATORY' },
                { id: 'respiratory', label: 'RESPIRATORY' },
                { id: 'nervous', label: 'NERVOUS' },
                { id: 'all', label: 'FULL BODY' },
              ] as { id: BottomSystemPill; label: string }[]
            ).map((pill) => {
              const isActive = activeBottomPill === pill.id;
              return (
                <button
                  key={pill.id}
                  onClick={() => handleSystemPill(pill.id)}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase border backdrop-blur-md transition-all shrink-0 ${
                    isActive
                      ? 'bg-cyan-100/25 border-cyan-200 text-white shadow-[0_0_20px_rgba(125,211,252,0.55)]'
                      : 'bg-[#09192b]/75 border-cyan-400/25 text-slate-200 hover:border-cyan-300/60 hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Slim Bottom Timeline Scrubber + 5-State Governance Legend */}
          <div className="glass-panel border-t border-cyan-400/20 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="flex items-center gap-2 text-[10px]">
              <Calendar className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="font-mono font-bold text-white">
                {activeReport ? `${activeReport.date} · ${activeReport.title}` : 'No reports'}
              </span>
              {profileReports.length > 1 && (
                <div className="flex items-center gap-1.5 pl-1">
                  <input
                    type="range"
                    min={0}
                    max={profileReports.length - 1}
                    step={1}
                    value={timelineIndex}
                    onChange={(e) => setTimelineIndex(parseInt(e.target.value, 10))}
                    className="w-20 sm:w-28 accent-emerald-400 cursor-pointer"
                    aria-label="Longitudinal Timeline Scrubber"
                  />
                  <span className="font-mono text-slate-400">
                    {timelineIndex + 1}/{profileReports.length}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[9px] text-slate-300">
              {(['neutral', 'info', 'attention', 'medication', 'trend'] as const).map((st) => (
                <span key={st} className="flex items-center gap-1">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: GOVERNANCE_COLORS[st].hex }}
                  />
                  <span>
                    {language === 'hi'
                      ? GOVERNANCE_COLORS[st].labelHi
                      : GOVERNANCE_COLORS[st].labelEn}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Glassmorphic Clinical & Telemetry Panel */}
        {telemetryOpen && (
          <section className="lg:col-span-4 xl:col-span-3 lg:min-h-0">
            <TelemetryPanel profileReports={profileReports} healthGraph={healthGraph} />
          </section>
        )}
      </main>

      <AnatomyQuizModal
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        onFocusOrgan={(id) => selectOrgan(id)}
      />
      {renderMobileNav()}
    </div>
  );
}
