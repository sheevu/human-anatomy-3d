import React from 'react';
import { Html } from '@react-three/drei';
import { ANATOMY_CATALOG, OrganId } from '../../data/anatomyCatalog';
import { GOVERNANCE_COLORS, OrganGovernanceSummary } from '../../data/sampleHealthGraph';
import { EvaluatedBiomarkerRow, VISUAL_STATUS_RULES } from '../../data/biomarkerMap';

interface CalloutOverlayProps {
  organId: OrganId;
  summary: OrganGovernanceSummary;
  labRows?: EvaluatedBiomarkerRow[];
  selectedBiomarkerId?: string | null;
  language: 'en' | 'hi';
  explodeFactor: number;
  isSelected: boolean;
  visible: boolean;
  onSelect: (id: OrganId) => void;
}

export function CalloutOverlay({
  organId,
  summary,
  labRows = [],
  selectedBiomarkerId = null,
  language,
  explodeFactor,
  isSelected,
  visible,
  onSelect,
}: CalloutOverlayProps) {
  const item = ANATOMY_CATALOG[organId];
  const activeLabRow =
    labRows.find((r) => r.id === selectedBiomarkerId) || labRows[0] || null;
  const labRule = activeLabRow ? VISUAL_STATUS_RULES[activeLabRow.status] : null;
  const gov = GOVERNANCE_COLORS[summary?.state || 'neutral'];
  const accentHex = labRule ? labRule.colorHex : isSelected ? '#00f0ff' : gov.hex;

  const pos: [number, number, number] = [
    item.position[0] + item.explodeVector[0] * explodeFactor,
    item.position[1] + item.explodeVector[1] * explodeFactor,
    item.position[2] + item.explodeVector[2] * explodeFactor,
  ];

  const primaryMetric = summary?.rows?.[0];
  const isLeft = item.calloutOffset[0] < 0;

  return (
    <Html
      position={pos}
      center
      style={{
        pointerEvents: visible ? 'auto' : 'none',
        opacity: visible ? 1 : 0,
        visibility: visible ? 'visible' : 'hidden',
        transition: 'opacity 160ms ease',
      }}
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelect(organId);
        }}
        className="relative flex items-start cursor-pointer select-none group"
        style={{
          flexDirection: isLeft ? 'row-reverse' : 'row',
          transform: isLeft ? 'translateX(-52%)' : 'translateX(52%)',
        }}
      >
        {/* Glowing anchor dot directly on 3D organ */}
        <span
          className="w-2.5 h-2.5 rounded-full ring-2 ring-white/80 shrink-0 mt-1.5"
          style={{
            backgroundColor: accentHex,
            boxShadow: `0 0 12px ${accentHex}`,
          }}
        />

        {/* Wide 45-degree Elbow SVG Leader Line */}
        <svg
          width="68"
          height="26"
          viewBox="0 0 68 26"
          className="shrink-0 overflow-visible"
          style={{ transform: isLeft ? 'scaleX(-1)' : undefined }}
        >
          <polyline
            points="0,10 22,2 68,2"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeOpacity="0.9"
          />
        </svg>

        {/* Reference-Style Floating Glass Callout Card */}
        <div
          className={`max-w-[230px] px-2.5 py-1.5 rounded-lg border backdrop-blur-md transition-all ${
            isSelected
              ? 'bg-[#09192b]/95 border-cyan-400/80 shadow-[0_0_20px_rgba(0,240,255,0.28)]'
              : 'bg-[#09192b]/80 border-cyan-400/30 hover:border-cyan-400/70'
          }`}
        >
          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[11px] font-bold tracking-wider uppercase text-white">
              {language === 'hi' ? item.nameHi : item.nameEn}
            </span>
          </div>

          {activeLabRow ? (
            <div className="mt-1 space-y-1">
              <div className="text-[10px] font-mono font-bold" style={{ color: accentHex }}>
                {activeLabRow.biomarker}: {activeLabRow.value} {activeLabRow.unit} | Ref: {activeLabRow.refMin}–{activeLabRow.refMax} {activeLabRow.unit}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="px-1.5 py-0.2 rounded bg-cyan-950/90 border border-cyan-500/40 text-[8px] font-mono text-cyan-200">
                  {activeLabRow.labSource}
                  {activeLabRow.testDate ? ` · ${activeLabRow.testDate}` : ''}
                </span>
              </div>
              {isSelected && (
                <p className="text-[8px] text-slate-400 leading-tight border-t border-slate-700/80 pt-1">
                  Visual representation of verified lab report values for educational exploration only. Not a medical diagnosis.
                </p>
              )}
            </div>
          ) : primaryMetric ? (
            <div className="text-[9px] font-mono text-cyan-300 mt-0.5">
              {primaryMetric.name}: {primaryMetric.value} {primaryMetric.unit}
            </div>
          ) : (
            <p className="text-[9px] text-slate-300/90 leading-snug mt-0.5 line-clamp-2">
              {language === 'hi' ? item.summaryHi : item.summaryEn}
            </p>
          )}
        </div>
      </div>
    </Html>
  );
}
