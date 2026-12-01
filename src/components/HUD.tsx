import React from 'react';
import { GameStateData, InputState } from '../lib/snowboardEngine';
import { Camera, Volume2, VolumeX, Pause, ShieldAlert, Award, Zap, Trophy, Compass } from 'lucide-react';
import { sound } from '../lib/sound';

interface HUDProps {
  gameState: GameStateData;
  onCameraToggle: () => void;
  cameraView: string;
  onPauseToggle: () => void;
  onInputChange: (input: Partial<InputState>) => void;
  inputState: InputState;
}

export const HUD: React.FC<HUDProps> = ({
  gameState,
  onCameraToggle,
  cameraView,
  onPauseToggle,
  onInputChange,
  inputState,
}) => {
  const isMuted = sound.getMuted();

  const toggleMute = () => {
    sound.setMuted(!isMuted);
  };

  // Format time
  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const hundredths = Math.floor((ms % 1000) / 10);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${hundredths.toString().padStart(2, '0')}`;
  };

  const progressPercent = Math.min(100, (gameState.distanceTraveled / gameState.courseLength) * 100);

  return (
    <div id="hud-container" className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-6 text-white select-none">
      {/* Top Header Bar */}
      <div id="hud-top-bar" className="flex items-center justify-between w-full">
        {/* Speedometer & Position Rank */}
        <div id="hud-speed-panel" className="flex items-center gap-3 bg-slate-900/85 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-700/60 shadow-xl">
          <div id="speed-meter" className="flex flex-col items-start">
            <span className="text-[10px] uppercase font-extrabold tracking-widest text-cyan-400 flex items-center gap-1">
              <Zap className="w-3 h-3 text-cyan-400" /> SPEED
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl md:text-4xl font-black tracking-tight text-white font-mono">
                {gameState.speedKmh}
              </span>
              <span className="text-xs font-bold text-slate-400">KM/H</span>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-700/80 mx-1" />

          <div id="rank-meter" className="flex flex-col items-start">
            <span className="text-[10px] uppercase font-extrabold tracking-widest text-amber-400 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" /> RANK
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl md:text-3xl font-black text-amber-400">
                #{gameState.rank}
              </span>
              <span className="text-xs text-slate-400">/ {gameState.totalRiders}</span>
            </div>
          </div>
        </div>

        {/* Center Timer & Score */}
        <div id="hud-center-score" className="flex flex-col items-center bg-slate-900/85 backdrop-blur-md px-6 py-2 rounded-2xl border border-slate-700/60 shadow-xl">
          <div className="text-xs font-bold tracking-widest text-slate-400 uppercase">COURSE TIMER</div>
          <div className="text-2xl md:text-3xl font-black text-amber-300 font-mono tracking-wider">
            {formatTime(gameState.timeElapsedMs)}
          </div>

          <div className="flex items-center gap-3 mt-0.5">
            <span className="text-xs text-emerald-400 font-extrabold tracking-wider">
              SCORE: {gameState.score.toLocaleString()}
            </span>
            {gameState.timeBonusSeconds > 0 && (
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                -{gameState.timeBonusSeconds}s BONUS
              </span>
            )}
          </div>
        </div>

        {/* Top Right Controls */}
        <div id="hud-top-actions" className="flex items-center gap-2 pointer-events-auto">
          <button
            id="camera-btn"
            onClick={onCameraToggle}
            className="p-3 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition shadow-lg flex items-center gap-1.5 text-xs font-bold active:scale-95"
            title="Switch Camera Perspective"
          >
            <Camera className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline capitalize">{cameraView}</span>
          </button>

          <button
            id="audio-mute-btn"
            onClick={toggleMute}
            className="p-3 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition shadow-lg active:scale-95 text-slate-300"
            title="Toggle Mute"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          <button
            id="pause-game-btn"
            onClick={onPauseToggle}
            className="p-3 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl transition shadow-lg active:scale-95 text-amber-300"
            title="Pause Game"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Middle Center Trick Callout Banner */}
      <div id="hud-middle-banner" className="flex flex-col items-center justify-center my-auto pointer-events-none">
        {gameState.currentTrickText && (
          <div className="bg-gradient-to-r from-amber-500 via-orange-600 to-red-600 text-white font-black px-6 py-2.5 rounded-2xl shadow-2xl border border-amber-300/40 text-lg md:text-2xl tracking-wide animate-bounce text-center max-w-xl drop-shadow-md">
            {gameState.currentTrickText}
          </div>
        )}

        {gameState.landingMessage && (
          <div
            className={`mt-2 font-extrabold px-4 py-1.5 rounded-xl text-xs md:text-sm tracking-wider uppercase shadow-lg ${
              gameState.lastLandingQuality === 'PERFECT'
                ? 'bg-emerald-500 text-slate-950 animate-pulse'
                : gameState.lastLandingQuality === 'WIPEOUT'
                ? 'bg-rose-600 text-white'
                : 'bg-cyan-600 text-white'
            }`}
          >
            {gameState.landingMessage}
          </div>
        )}

        {gameState.isAirborne && (
          <div className="mt-4 flex items-center gap-4 bg-slate-900/80 backdrop-blur-md px-4 py-1.5 rounded-full border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold">
            <span>AIRTIME: {(gameState.airTimeMs / 1000).toFixed(2)}s</span>
            <span>ALTITUDE: {gameState.altitudeMeters}m</span>
          </div>
        )}

        {gameState.isGrinding && (
          <div className="mt-2 bg-yellow-500 text-black font-black px-4 py-1 rounded-full text-xs tracking-widest animate-pulse">
            SLIDING RAIL GRIND 🔥
          </div>
        )}
      </div>

      {/* Bottom HUD Bar & Controls */}
      <div id="hud-bottom-bar" className="flex flex-col md:flex-row items-end md:items-center justify-between w-full gap-4">
        {/* Track Progress Bar */}
        <div id="course-progress-panel" className="w-full md:w-80 bg-slate-900/85 backdrop-blur-md p-3 rounded-2xl border border-slate-700/60 shadow-xl">
          <div className="flex justify-between items-center text-[10px] font-extrabold text-slate-300 uppercase mb-1">
            <span className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-cyan-400" /> MOUNTAIN DESCENT
            </span>
            <span>{Math.floor(gameState.distanceTraveled)}m / {gameState.courseLength}m</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700/80">
            <div
              className="bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 h-full rounded-full transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Mobile / Touch On-Screen Controls */}
        <div id="mobile-touch-controls" className="pointer-events-auto flex md:hidden items-center justify-between w-full gap-2">
          {/* Steer Left/Right */}
          <div className="flex gap-2">
            <button
              onTouchStart={() => onInputChange({ steerLeft: true })}
              onTouchEnd={() => onInputChange({ steerLeft: false })}
              onMouseDown={() => onInputChange({ steerLeft: true })}
              onMouseUp={() => onInputChange({ steerLeft: false })}
              className="w-14 h-14 bg-slate-900/90 hover:bg-slate-800 border-2 border-cyan-500/60 rounded-2xl flex items-center justify-center text-white font-black text-xl active:bg-cyan-600 transition"
            >
              ◄
            </button>
            <button
              onTouchStart={() => onInputChange({ steerRight: true })}
              onTouchEnd={() => onInputChange({ steerRight: false })}
              onMouseDown={() => onInputChange({ steerRight: true })}
              onMouseUp={() => onInputChange({ steerRight: false })}
              className="w-14 h-14 bg-slate-900/90 hover:bg-slate-800 border-2 border-cyan-500/60 rounded-2xl flex items-center justify-center text-white font-black text-xl active:bg-cyan-600 transition"
            >
              ►
            </button>
          </div>

          {/* Jump / Trick Buttons */}
          <div className="flex gap-2">
            <button
              onTouchStart={() => onInputChange({ grabMethod: true, grabIndy: true })}
              onTouchEnd={() => onInputChange({ grabMethod: false, grabIndy: false })}
              onMouseDown={() => onInputChange({ grabMethod: true })}
              onMouseUp={() => onInputChange({ grabMethod: false })}
              className="w-12 h-12 bg-amber-600 hover:bg-amber-500 border border-amber-300 rounded-2xl flex items-center justify-center text-white font-bold text-xs active:bg-amber-400 transition"
            >
              GRAB
            </button>

            <button
              onTouchStart={() => onInputChange({ jumpHold: true })}
              onTouchEnd={() => {
                onInputChange({ jumpHold: false, jumpReleased: true });
                setTimeout(() => onInputChange({ jumpReleased: false }), 100);
              }}
              onMouseDown={() => onInputChange({ jumpHold: true })}
              onMouseUp={() => {
                onInputChange({ jumpHold: false, jumpReleased: true });
                setTimeout(() => onInputChange({ jumpReleased: false }), 100);
              }}
              className="w-16 h-16 bg-gradient-to-tr from-emerald-600 to-teal-500 border-2 border-emerald-300 rounded-2xl flex items-center justify-center text-white font-black text-sm active:scale-95 transition shadow-lg"
            >
              JUMP
            </button>
          </div>
        </div>

        {/* Keyboard Quick Help */}
        <div id="hud-key-help" className="hidden lg:flex items-center gap-3 bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-700/60 text-[11px] text-slate-300">
          <span><kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-600 font-mono text-white">←/→</kbd> Steer / Spin</span>
          <span><kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-600 font-mono text-white">↓</kbd> Tuck Speed</span>
          <span><kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-600 font-mono text-white">Space</kbd> Ollie Jump</span>
          <span><kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-600 font-mono text-white">A,S,D,W</kbd> Grabs</span>
        </div>
      </div>
    </div>
  );
};
