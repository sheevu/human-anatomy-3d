import React, { useState } from 'react';
import { Settings, Share2, CheckCircle2, Globe, Shield } from 'lucide-react';
import { useHealthExplorerStore } from '../../store/useHealthExplorerStore';

export const SettingsPage: React.FC = () => {
  const { language, setLanguage, activeProfileId } = useHealthExplorerStore();
  const [consentChecked, setConsentChecked] = useState(false);
  const [copied, setCopied] = useState(false);

  const isHi = language === 'hi';

  const summaryText = `VedaShield AI Clinician Summary (${activeProfileId.toUpperCase()})\nGenerated locally for doctor review.\nPlease correlate all highlighted biomarkers with clinical history.`;

  const handleCopy = () => {
    if (!consentChecked) return;
    navigator.clipboard?.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-full bg-[#080E17] text-slate-100 p-4 sm:p-6 pb-24 max-w-3xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-cyan-400" />
          {isHi ? 'सेटिंग्स और डॉक्टर शेयर' : 'Clinician Share & Settings'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          {isHi
            ? 'भाषा, गोपनीयता और सहमति-आधारित व्हाट्सएप सारांश प्रबंधित करें।'
            : 'Manage language, local-first privacy, and consent-gated clinician summaries.'}
        </p>
      </div>

      {/* Language */}
      <div className="p-4 rounded-2xl bg-[#0D1522] border border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-cyan-400" />
          <div>
            <div className="text-sm font-semibold text-white">{isHi ? 'भाषा (Language)' : 'Language'}</div>
            <div className="text-xs text-slate-400">{isHi ? 'अंग्रेजी और सरल हिंदी' : 'English & Simple Hindi'}</div>
          </div>
        </div>
        <button
          onClick={() => setLanguage(isHi ? 'en' : 'hi')}
          className="px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-xs font-bold"
        >
          {isHi ? 'Switch to English' : 'हिन्दी में बदलें'}
        </button>
      </div>

      {/* Consent-Gated Share */}
      <div className="p-4 rounded-2xl bg-[#0D1522] border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Share2 className="w-4 h-4 text-emerald-400" />
          <span>{isHi ? 'डॉक्टर के लिए सारांश (WhatsApp / Copy)' : 'Clinician Summary (WhatsApp / Copy)'}</span>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 accent-cyan-500"
          />
          <span>
            {isHi
              ? 'मैं पुष्टि करता/करती हूँ कि यह सारांश केवल डॉक्टर की समीक्षा के लिए है।'
              : 'I confirm I want to export this educational summary for physician review.'}
          </span>
        </label>

        <button
          onClick={handleCopy}
          disabled={!consentChecked}
          className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
            consentChecked
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          {copied ? <CheckCircle2 className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
          <span>{copied ? (isHi ? 'कॉपी हो गया!' : 'Copied to Clipboard!') : isHi ? 'सारांश कॉपी करें' : 'Copy Clinician Summary'}</span>
        </button>
      </div>

      <div className="p-4 rounded-2xl bg-[#0D1522] border border-slate-800 flex items-center gap-3 text-xs text-slate-400">
        <Shield className="w-5 h-5 text-cyan-400 shrink-0" />
        <span>
          {isHi
            ? 'ऑफ़लाइन-प्रथम सुरक्षा: सभी लैब मान और 3D मैपिंग आपके डिवाइस पर ही प्रोसेस होते हैं।'
            : 'Offline-first safety: All lab thresholds and 3D organ mappings run locally on your device.'}
        </span>
      </div>
    </div>
  );
};
