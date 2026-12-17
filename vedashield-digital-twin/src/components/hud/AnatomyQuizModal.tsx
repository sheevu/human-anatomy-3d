import React, { useState } from 'react';
import { Award, CheckCircle2, X, XCircle } from 'lucide-react';
import { OrganId } from '../../data/anatomyCatalog';

interface QuizQuestion {
  id: string;
  organId: OrganId;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    organId: 'liver',
    question: 'Which organ synthesizes bile and is tracked by ALT (SGPT) and AST (SGOT) enzymes?',
    options: ['Pancreas', 'Liver', 'Spleen', 'Left Kidney'],
    correctIndex: 1,
    explanation: 'The Liver processes nutrients, clears medications, and releases ALT/AST when hepatocytes are stressed.',
  },
  {
    id: 'q2',
    organId: 'right_kidney',
    question: 'Which pair of biomarkers primarily evaluates renal glomerular filtration?',
    options: ['LDL & HDL', 'SpO2 & pO2', 'Serum Creatinine & eGFR', 'Vitamin B12 & D3'],
    correctIndex: 2,
    explanation: 'Kidneys filter blood plasma; Serum Creatinine and estimated GFR (eGFR) measure filtration efficiency.',
  },
  {
    id: 'q3',
    organId: 'heart',
    question: 'Which organ pumps oxygenated blood through the aorta and is monitored via LDL and Troponin?',
    options: ['Heart', 'Stomach', 'Thymus', 'Diaphragm'],
    correctIndex: 0,
    explanation: 'The Heart drives systemic circulation and is closely linked to lipid panels (LDL/HDL) and Troponin.',
  },
];

interface AnatomyQuizModalProps {
  open: boolean;
  onClose: () => void;
  onFocusOrgan: (id: OrganId) => void;
}

export function AnatomyQuizModal({ open, onClose, onFocusOrgan }: AnatomyQuizModalProps) {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  if (!open) return null;
  const q = QUIZ_QUESTIONS[idx];

  const handleChoose = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === q.correctIndex) setScore((s) => s + 1);
    onFocusOrgan(q.organId);
  };

  const handleNext = () => {
    setSelected(null);
    setIdx((i) => (i + 1) % QUIZ_QUESTIONS.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="glass-panel rounded-2xl border border-cyan-400/40 max-w-md w-full p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2 text-cyan-300 font-black text-sm">
            <Award className="w-4 h-4" />
            <span>3D Anatomy Learning Quiz</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-emerald-300">Score: {score}</span>
            <button onClick={onClose} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-white">{q.question}</p>
          <div className="space-y-2">
            {q.options.map((opt, i) => {
              const isCorrect = i === q.correctIndex;
              const isPicked = selected === i;
              return (
                <button
                  key={opt}
                  onClick={() => handleChoose(i)}
                  className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                    selected === null
                      ? 'bg-slate-900/80 border-slate-700 text-slate-200 hover:border-cyan-400'
                      : isCorrect
                      ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200'
                      : isPicked
                      ? 'bg-amber-950/60 border-amber-400 text-amber-200'
                      : 'bg-slate-900/40 border-slate-800 text-slate-500'
                  }`}
                >
                  <span>{opt}</span>
                  {selected !== null && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  {selected !== null && isPicked && !isCorrect && <XCircle className="w-4 h-4 text-amber-400" />}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs text-cyan-100">
              {q.explanation}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={handleNext}
            className="px-4 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs"
          >
            Next Question →
          </button>
        </div>
      </div>
    </div>
  );
}
