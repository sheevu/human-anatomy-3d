import React, { useState } from 'react';
import { Pill, Search, AlertTriangle, ArrowRight } from 'lucide-react';
import { useHealthExplorerStore } from '../../store/useHealthExplorerStore';
import { OrganId } from '../../data/anatomyCatalog';

interface MedsSafetyPageProps {
  onInspectOrgan: (organId: OrganId) => void;
}

const MED_ITEMS: {
  name: string;
  category: string;
  organId: OrganId;
  organLabel: string;
  note: string;
  noteHi: string;
}[] = [
  {
    name: 'Metformin (Glycomet)',
    category: 'Allopathic · Diabetes',
    organId: 'pancreas',
    organLabel: 'Pancreas / Kidneys',
    note: 'Supports insulin sensitivity; renal function (eGFR/Creatinine) is routinely monitored.',
    noteHi: 'इंसुलिन संवेदनशीलता में सहायक; किडनी (eGFR/क्रिएटिनिन) की नियमित जांच आवश्यक है।',
  },
  {
    name: 'Atorvastatin (Atorva)',
    category: 'Allopathic · Lipid',
    organId: 'liver',
    organLabel: 'Liver',
    note: 'Processed in the liver; periodic ALT/AST liver enzyme checks are standard.',
    noteHi: 'लिवर द्वारा प्रोसेस होती है; समय-समय पर ALT/AST जांच सामान्य है।',
  },
  {
    name: 'Giloy (Tinospora cordifolia)',
    category: 'Ayurveda · Herb Caution',
    organId: 'liver',
    organLabel: 'Liver',
    note: 'Non-substitutive note: concentrated extracts have rare case reports of liver enzyme elevation. Discuss with your doctor.',
    noteHi: 'सावधानी: गिलोय के सघन अर्क से कुछ मामलों में लिवर एंजाइम बढ़ने की सूचना मिली है। डॉक्टर से सलाह लें।',
  },
  {
    name: 'Ashwagandha (Withania somnifera)',
    category: 'Ayurveda · Herb Caution',
    organId: 'liver',
    organLabel: 'Liver / Thyroid',
    note: 'Non-substitutive note: may influence thyroid hormone levels; avoid self-combining with thyroid medication.',
    noteHi: 'सावधानी: थायरॉयड हार्मोन को प्रभावित कर सकती है; थायरॉयड दवाओं के साथ बिना सलाह न लें।',
  },
];

export const MedsSafetyPage: React.FC<MedsSafetyPageProps> = ({ onInspectOrgan }) => {
  const { language } = useHealthExplorerStore();
  const [query, setQuery] = useState('');
  const isHi = language === 'hi';

  const filtered = MED_ITEMS.filter(
    (m) =>
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.organLabel.toLowerCase().includes(query.toLowerCase()) ||
      m.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="min-h-full bg-[#080E17] text-slate-100 p-4 sm:p-6 pb-24 max-w-4xl mx-auto space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
          <Pill className="w-5 h-5 text-purple-400" />
          {isHi ? 'दवा और आयुर्वेद सुरक्षा' : 'Medicine & Ayurveda Safety'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          {isHi
            ? 'दवाओं और जड़ी-बूटियों का अंगों पर प्रभाव देखें (चिकित्सकीय सलाह का विकल्प नहीं)।'
            : 'Explore organ clearance pathways and herb-drug safety notes (educational only).'}
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isHi ? 'दवा या अंग खोजें (जैसे Metformin, Giloy)...' : 'Search medicine, herb, or organ (e.g. Metformin, Giloy)...'}
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0D1522] border border-slate-800 focus:border-purple-400 outline-none text-sm text-white placeholder:text-slate-500"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map((item) => (
          <div
            key={item.name}
            className="p-4 rounded-2xl bg-[#0D1522] border border-slate-800 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-white">{item.name}</h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 text-[10px] font-semibold shrink-0">
                  {item.category}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{isHi ? item.noteHi : item.note}</span>
              </p>
            </div>

            <button
              onClick={() => onInspectOrgan(item.organId)}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-purple-500/20 border border-slate-700 hover:border-purple-400/50 text-xs font-semibold text-purple-200 transition-colors"
            >
              <span>{isHi ? `3D में ${item.organLabel} देखें` : `Inspect ${item.organLabel} in 3D`}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
