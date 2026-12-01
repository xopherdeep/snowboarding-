import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Home, Sparkles, Award } from 'lucide-react';
import { GameMode } from '../types';

interface GameOverModalProps {
  score: number;
  timeMs: number;
  coinsCollected?: number;
  gameMode: GameMode;
  riderName: string;
  courseName: string;
  onRestart: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  score,
  timeMs,
  coinsCollected = 0,
  gameMode,
  riderName,
  courseName,
  onRestart,
  onHome,
}) => {
  const coinsEarned = coinsCollected * 50 + Math.floor(score / 50);

  useEffect(() => {
    // Save coins earned to localStorage
    const saved = localStorage.getItem('1080_coins');
    const current = saved ? parseInt(saved, 10) : 1500;
    const nextTotal = current + coinsEarned;
    localStorage.setItem('1080_coins', nextTotal.toString());

    // Fire celebratory confetti!
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
  }, [coinsEarned]);

  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const hundredths = Math.floor((ms % 1000) / 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${hundredths.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-lg flex items-center justify-center p-4">
      <div className="bg-slate-900 border-2 border-cyan-500/50 rounded-3xl max-w-md w-full p-6 text-white text-center shadow-2xl relative animate-in fade-in zoom-in duration-300">
        <div className="w-16 h-16 bg-gradient-to-tr from-amber-500 to-yellow-300 rounded-3xl mx-auto flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/30 mb-4 border border-amber-200">
          <Trophy className="w-9 h-9" />
        </div>

        <h2 className="text-2xl font-black italic tracking-wide uppercase text-white mb-1">
          COURSE COMPLETED!
        </h2>
        <p className="text-xs text-cyan-400 font-bold uppercase tracking-widest mb-6">
          {courseName} • {riderName}
        </p>

        {/* Score Breakdown Box */}
        <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-4 mb-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <span className="text-xs text-slate-400 font-extrabold uppercase">TOTAL SCORE</span>
            <span className="text-2xl font-black text-amber-300 font-mono">
              {score.toLocaleString()} PTS
            </span>
          </div>

          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <span className="text-xs text-slate-400 font-extrabold uppercase">TIME ELAPSED</span>
            <span className="text-lg font-black text-cyan-300 font-mono">
              {formatTime(timeMs)}
            </span>
          </div>

          <div className="flex justify-between items-center bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
            <span className="text-xs text-amber-300 font-extrabold uppercase flex items-center gap-1.5">
              <span>🪙</span> COINS EARNED
            </span>
            <span className="text-lg font-black text-amber-300 font-mono">
              +{coinsEarned} COINS
            </span>
          </div>
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onRestart}
            className="py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-2xl transition flex items-center justify-center gap-2 text-sm shadow-lg shadow-cyan-500/20 active:scale-95"
          >
            <RotateCcw className="w-4 h-4" /> RESTART RUN
          </button>

          <button
            onClick={onHome}
            className="py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition flex items-center justify-center gap-2 text-sm border border-slate-700 active:scale-95"
          >
            <Home className="w-4 h-4" /> MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
