import React from 'react';
import { X, Award, Sparkles, CheckCircle2 } from 'lucide-react';
import { TRICKS_LIST } from '../data/roster';

interface TrickAcademyModalProps {
  onClose: () => void;
}

export const TrickAcademyModal: React.FC<TrickAcademyModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-3xl w-full p-6 text-white shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="bg-amber-500/20 p-3 rounded-2xl border border-amber-400/30">
            <Award className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase text-white tracking-wide">
              1080° TRICK ACADEMY & DOJO
            </h2>
            <p className="text-xs text-slate-400">Master mountain carving, grabs, backflips, rail grinds, and the legendary 1080° spin.</p>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-6 max-h-[65vh] overflow-y-auto pr-2 custom-scrollbar">
          {/* Section 1: Controls Overview */}
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800">
            <h3 className="text-xs font-extrabold text-cyan-400 uppercase tracking-widest mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> MOUNTAIN CONTROLS
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="flex items-start gap-2.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="bg-slate-800 text-white font-mono px-2 py-1 rounded text-[11px] font-bold">← / →</span>
                <div>
                  <div className="font-bold text-white">Carve & Turn</div>
                  <div className="text-slate-400 text-[11px]">Steer left and right. In the air, spins board.</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="bg-slate-800 text-white font-mono px-2 py-1 rounded text-[11px] font-bold">↓ (S)</span>
                <div>
                  <div className="font-bold text-white">Downhill Tuck</div>
                  <div className="text-slate-400 text-[11px]">Crouch low for maximum downhill speed acceleration.</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="bg-emerald-500/20 text-emerald-300 font-mono px-2 py-1 rounded text-[11px] font-bold">Spacebar</span>
                <div>
                  <div className="font-bold text-white">Ollie Jump</div>
                  <div className="text-slate-400 text-[11px]">Hold to compress legs, release at kicker lip for pop height!</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="bg-amber-500/20 text-amber-300 font-mono px-2 py-1 rounded text-[11px] font-bold">A, S, D, W</span>
                <div>
                  <div className="font-bold text-white">Airborne Grabs</div>
                  <div className="text-slate-400 text-[11px]">Perform Indy, Method, Mute & Stalefish grabs while airborne.</div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: How to pull off a 1080° */}
          <div className="bg-gradient-to-r from-amber-950/40 via-orange-950/30 to-slate-950 p-4 rounded-2xl border border-amber-500/40">
            <h3 className="text-sm font-black text-amber-400 uppercase tracking-wide mb-2 flex items-center gap-2">
              🔥 HOW TO PULL OFF THE LEGENDARY 1080° SPIN
            </h3>
            <ol className="list-decimal list-inside text-xs text-slate-300 space-y-1.5 leading-relaxed">
              <li>Hit a high-altitude kicker jump ramp or halfpipe lip at maximum downhill speed.</li>
              <li>Hold <kbd className="bg-slate-800 text-amber-300 px-1.5 py-0.5 rounded font-mono">Spacebar</kbd> on approach and release right at the ramp edge.</li>
              <li>Hold <kbd className="bg-slate-800 text-amber-300 px-1.5 py-0.5 rounded font-mono">Left Arrow</kbd> or <kbd className="bg-slate-800 text-amber-300 px-1.5 py-0.5 rounded font-mono">Right Arrow</kbd> continuously while airborne.</li>
              <li>Complete 3 full 360° rotations (1080° total) and align board parallel to the mountain slope before landing!</li>
            </ol>
          </div>

          {/* Section 3: Trick Book */}
          <div>
            <h3 className="text-xs font-extrabold text-cyan-400 uppercase tracking-widest mb-3">
              📚 OFFICIAL TRICK DICTIONARY
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TRICKS_LIST.map((trick, i) => (
                <div key={i} className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black text-white">{trick.name}</div>
                    <div className="text-[10px] text-slate-400">{trick.description}</div>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-1 rounded-lg">
                    +{trick.basePoints} PTS
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-extrabold rounded-xl transition text-xs"
          >
            GOT IT! READY TO SHRED
          </button>
        </div>
      </div>
    </div>
  );
};
