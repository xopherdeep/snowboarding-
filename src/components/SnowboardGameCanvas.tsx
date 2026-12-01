import React, { useEffect, useRef, useState, useCallback } from 'react';
import { RiderStats, SnowboardStats, CourseConfig, WeatherType, GameMode } from '../types';
import { SnowboardGameEngine, GameStateData, InputState } from '../lib/snowboardEngine';
import { HUD } from './HUD';
import { Pause, RotateCcw, Home, Play } from 'lucide-react';

interface SnowboardGameCanvasProps {
  rider: RiderStats;
  board: SnowboardStats;
  course: CourseConfig;
  weather: WeatherType;
  gameMode: GameMode;
  onHome: () => void;
  onGameOver: (score: number, timeMs: number, coins: number) => void;
}

export const SnowboardGameCanvas: React.FC<SnowboardGameCanvasProps> = ({
  rider,
  board,
  course,
  weather,
  gameMode,
  onHome,
  onGameOver,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SnowboardGameEngine | null>(null);

  const [gameState, setGameState] = useState<GameStateData>({
    speedKmh: 0,
    distanceTraveled: 0,
    courseLength: course.lengthMeters,
    timeElapsedMs: 0,
    score: 0,
    comboMultiplier: 0,
    currentComboPoints: 0,
    isAirborne: false,
    airTimeMs: 0,
    altitudeMeters: 0,
    currentTrickText: '',
    lastLandingQuality: null,
    landingMessage: '',
    isWipedOut: false,
    wipeoutTimerMs: 0,
    balance: 100,
    isGrinding: false,
    gatesPassed: 0,
    totalGates: 0,
    timeBonusSeconds: 0,
    coinsCollected: 0,
    rank: 1,
    totalRiders: 4,
  });

  const [isPaused, setIsPaused] = useState(false);
  const [cameraView, setCameraView] = useState<'chase' | 'action' | 'top' | 'board'>('chase');

  const inputStateRef = useRef<InputState>({
    steerLeft: false,
    steerRight: false,
    tuckDown: false,
    carveUp: false,
    jumpHold: false,
    jumpReleased: false,
    grabIndy: false,
    grabMethod: false,
    grabMute: false,
    grabStalefish: false,
    spinLeft: false,
    spinRight: false,
    flipForward: false,
    flipBackward: false,
  });

  // Handle Keyboard Inputs
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const input = inputStateRef.current;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        input.steerLeft = true;
        input.spinLeft = true;
        input.grabIndy = true;
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.steerRight = true;
        input.spinRight = true;
        input.grabMute = true;
        break;
      case 'ArrowDown':
      case 'KeyS':
        input.tuckDown = true;
        input.flipForward = true;
        input.grabMethod = true;
        break;
      case 'ArrowUp':
      case 'KeyW':
        input.carveUp = true;
        input.flipBackward = true;
        input.grabStalefish = true;
        break;
      case 'Space':
        e.preventDefault();
        input.jumpHold = true;
        break;
      case 'KeyC':
        toggleCamera();
        break;
      case 'KeyP':
      case 'Escape':
        setIsPaused((prev) => !prev);
        break;
    }
  }, []);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    const input = inputStateRef.current;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        input.steerLeft = false;
        input.spinLeft = false;
        input.grabIndy = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.steerRight = false;
        input.spinRight = false;
        input.grabMute = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        input.tuckDown = false;
        input.flipForward = false;
        input.grabMethod = false;
        break;
      case 'ArrowUp':
      case 'KeyW':
        input.carveUp = false;
        input.flipBackward = false;
        input.grabStalefish = false;
        break;
      case 'Space':
        e.preventDefault();
        input.jumpHold = false;
        input.jumpReleased = true;
        setTimeout(() => {
          input.jumpReleased = false;
        }, 100);
        break;
    }
  }, []);

  const toggleCamera = () => {
    const views: ('chase' | 'action' | 'top' | 'board')[] = ['chase', 'action', 'top', 'board'];
    setCameraView((prev) => {
      const idx = views.indexOf(prev);
      const next = views[(idx + 1) % views.length];
      if (engineRef.current) {
        engineRef.current.cameraView = next;
      }
      return next;
    });
  };

  const updateInputFromTouch = (partial: Partial<InputState>) => {
    Object.assign(inputStateRef.current, partial);
  };

  // Initialize Game Engine
  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new SnowboardGameEngine(
      containerRef.current,
      rider,
      board,
      course,
      weather,
      gameMode,
      (data) => {
        setGameState(data);
      },
      (score, timeMs, coins) => {
        onGameOver(score, timeMs, coins);
      }
    );

    engineRef.current = engine;
    engine.start();

    // Input loop sync
    const inputInterval = setInterval(() => {
      if (engineRef.current && !isPaused) {
        engineRef.current.updateInputs(inputStateRef.current);
      }
    }, 1000 / 60);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      clearInterval(inputInterval);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      engine.destroy();
    };
  }, [rider, board, course, weather, gameMode, handleKeyDown, handleKeyUp, onGameOver, isPaused]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-950">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Retro 1080° HUD Overlay */}
      <HUD
        gameState={gameState}
        onCameraToggle={toggleCamera}
        cameraView={cameraView}
        onPauseToggle={() => setIsPaused((prev) => !prev)}
        onInputChange={updateInputFromTouch}
        inputState={inputStateRef.current}
      />

      {/* Pause Menu Modal */}
      {isPaused && (
        <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 p-6 rounded-3xl max-w-sm w-full text-center text-white shadow-2xl">
            <h2 className="text-2xl font-black uppercase italic tracking-wide text-amber-400 mb-2">
              GAME PAUSED
            </h2>
            <p className="text-xs text-slate-400 mb-6">Take a breather or tweak your mountain strategy.</p>

            <div className="space-y-3">
              <button
                onClick={() => setIsPaused(false)}
                className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-2xl transition flex items-center justify-center gap-2 text-sm shadow-lg shadow-emerald-500/20"
              >
                <Play className="w-4 h-4 fill-slate-950" /> RESUME RUN
              </button>

              <button
                onClick={onHome}
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition flex items-center justify-center gap-2 text-sm border border-slate-700"
              >
                <Home className="w-4 h-4" /> MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
