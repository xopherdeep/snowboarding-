import React, { useState, useEffect } from 'react';
import { Trophy, X, Medal, Trash2 } from 'lucide-react';
import { HighScoreRecord } from '../types';

interface LeaderboardModalProps {
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ onClose }) => {
  const [records, setRecords] = useState<HighScoreRecord[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('1080_high_scores');
    if (saved) {
      try {
        setRecords(JSON.parse(saved));
      } catch {
        // Fallback default scores
      }
    } else {
      // Default high score board
      const defaults: HighScoreRecord[] = [
        { id: '1', playerName: 'Kensuke Pro', riderName: 'Kensuke Kimachi', mode: 'trick_attack', score: 48500, timeMs: 112000, maxCombo: 5, bestTrick: '1080° SPIN', date: '2026-07-28' },
        { id: '2', playerName: 'Ricky Trickster', riderName: 'Ricky Winterborn', mode: 'trick_attack', score: 39200, timeMs: 124000, maxCombo: 4, bestTrick: '720° Spin + Method', date: '2026-07-27' },
        { id: '3', playerName: 'Speedy Dion', riderName: 'Dion Blaster', mode: 'match_race', score: 28900, timeMs: 98000, maxCombo: 3, bestTrick: '540° Spin', date: '2026-07-26' },
      ];
      setRecords(defaults);
      localStorage.setItem('1080_high_scores', JSON.stringify(defaults));
    }
  }, []);

  const clearScores = () => {
    localStorage.removeItem('1080_high_scores');
    setRecords([]);
  };

  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-2xl w-full p-6 text-white shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="bg-cyan-500/20 p-3 rounded-2xl border border-cyan-400/30">
            <Trophy className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase text-white tracking-wide">
              1080° HALL OF FAME
            </h2>
            <p className="text-xs text-slate-400">All-time mountain record holders and trick scores.</p>
          </div>
        </div>

        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
          {records.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">No records found yet. Go shred the slopes!</div>
          ) : (
            records.map((rec, idx) => (
              <div
                key={rec.id}
                className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center ${
                    idx === 0 ? 'bg-amber-400 text-slate-950' : idx === 1 ? 'bg-slate-300 text-slate-950' : 'bg-amber-700 text-white'
                  }`}>
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="text-xs font-black text-white">{rec.playerName} <span className="text-slate-400 font-normal">({rec.riderName})</span></div>
                    <div className="text-[10px] text-cyan-400 font-semibold">{rec.bestTrick} • {formatTime(rec.timeMs)}</div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-black text-amber-300 font-mono">{rec.score.toLocaleString()} PTS</div>
                  <div className="text-[10px] text-slate-500">{rec.date}</div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 flex justify-between items-center border-t border-slate-800 pt-4">
          <button
            onClick={clearScores}
            className="flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Records
          </button>

          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition text-xs"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
