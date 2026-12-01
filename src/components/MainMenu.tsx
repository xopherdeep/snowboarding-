import React, { useState, useEffect } from 'react';
import { GameMode, WeatherType, RiderStats, SnowboardStats, CourseConfig } from '../types';
import { RIDERS, SNOWBOARDS, COURSES } from '../data/roster';
import { Play, Sparkles, Trophy, BookOpen, Volume2, VolumeX, Zap, Compass, ChevronRight, Lock, Unlock, Coins, ShieldAlert } from 'lucide-react';
import { sound } from '../lib/sound';

interface MainMenuProps {
  onStartGame: (
    rider: RiderStats,
    board: SnowboardStats,
    course: CourseConfig,
    weather: WeatherType,
    mode: GameMode
  ) => void;
  onOpenAcademy: () => void;
  onOpenScores: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartGame,
  onOpenAcademy,
  onOpenScores,
}) => {
  // Coin balance state
  const [coins, setCoins] = useState<number>(() => {
    const saved = localStorage.getItem('1080_coins');
    return saved ? parseInt(saved, 10) : 1500;
  });

  // Unlocked items state
  const [unlockedRiders, setUnlockedRiders] = useState<string[]>(() => {
    const saved = localStorage.getItem('1080_unlocked_riders');
    return saved ? JSON.parse(saved) : ['kensuke', 'ricky'];
  });

  const [unlockedBoards, setUnlockedBoards] = useState<string[]>(() => {
    const saved = localStorage.getItem('1080_unlocked_boards');
    return saved ? JSON.parse(saved) : ['freestyle_pro'];
  });

  const [notification, setNotification] = useState<string | null>(null);

  const [selectedRider, setSelectedRider] = useState<RiderStats>(() => RIDERS[0]);
  const [selectedBoard, setSelectedBoard] = useState<SnowboardStats>(() => SNOWBOARDS[0]);
  const [selectedCourse, setSelectedCourse] = useState<CourseConfig>(COURSES[0]);
  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [gameMode, setGameMode] = useState<GameMode>('match_race');
  const [isMuted, setIsMuted] = useState<boolean>(sound.getMuted());

  useEffect(() => {
    localStorage.setItem('1080_coins', coins.toString());
  }, [coins]);

  useEffect(() => {
    localStorage.setItem('1080_unlocked_riders', JSON.stringify(unlockedRiders));
  }, [unlockedRiders]);

  useEffect(() => {
    localStorage.setItem('1080_unlocked_boards', JSON.stringify(unlockedBoards));
  }, [unlockedBoards]);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    sound.setMuted(next);
  };

  const isRiderUnlocked = (id: string) => unlockedRiders.includes(id);
  const isBoardUnlocked = (id: string) => unlockedBoards.includes(id);

  const handleUnlockRider = (r: RiderStats) => {
    const price = r.price || 0;
    if (coins < price) {
      showToast(`Need ${price - coins} more coins to unlock ${r.name}! Earn coins in runs!`);
      return;
    }
    const nextCoins = coins - price;
    setCoins(nextCoins);
    const updated = [...unlockedRiders, r.id];
    setUnlockedRiders(updated);
    setSelectedRider(r);
    sound.playUnlock();
    showToast(`🎉 Unlocked ${r.name}! Ready to drop in!`);
  };

  const handleUnlockBoard = (b: SnowboardStats) => {
    const price = b.price || 0;
    if (coins < price) {
      showToast(`Need ${price - coins} more coins to unlock ${b.name}!`);
      return;
    }
    const nextCoins = coins - price;
    setCoins(nextCoins);
    const updated = [...unlockedBoards, b.id];
    setUnlockedBoards(updated);
    setSelectedBoard(b);
    sound.playUnlock();
    showToast(`🎉 Unlocked ${b.name}! Gear equipped!`);
  };

  const handleLaunch = () => {
    if (!isRiderUnlocked(selectedRider.id)) {
      showToast(`Please unlock ${selectedRider.name} first or choose an unlocked rider!`);
      return;
    }
    if (!isBoardUnlocked(selectedBoard.id)) {
      showToast(`Please unlock ${selectedBoard.name} first or choose an unlocked board!`);
      return;
    }
    onStartGame(selectedRider, selectedBoard, selectedCourse, weather, gameMode);
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-950 text-white flex flex-col justify-between overflow-y-auto selection:bg-cyan-500 selection:text-black">
      {/* Dynamic Animated Snow Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 opacity-90" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/30 via-transparent to-transparent pointer-events-none" />

      {/* Toast Notification Banner */}
      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500 text-slate-950 px-6 py-3 rounded-2xl font-black text-xs shadow-2xl border-2 border-amber-200 flex items-center gap-2 animate-bounce">
          <Sparkles className="w-4 h-4 fill-slate-950" />
          {notification}
        </div>
      )}

      {/* Header Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 py-5 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-cyan-500 to-blue-600 p-2.5 rounded-2xl shadow-lg shadow-cyan-500/20 border border-cyan-300/30">
            <span className="text-2xl">🏂</span>
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white uppercase italic">
              1080° <span className="text-cyan-400 not-italic">SNOWBOARDING</span>
            </h1>
            <p className="text-xs font-medium text-slate-400">NEXT-GEN ARCADE MOUNTAIN SHREDDER</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Coin Balance Badge */}
          <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-400/40 px-4 py-2 rounded-xl text-xs font-extrabold text-amber-300 shadow-lg shadow-amber-500/10">
            <Coins className="w-4 h-4 text-amber-400 animate-pulse" />
            <span className="font-mono text-sm">{coins.toLocaleString()}</span> COINS
          </div>

          <button
            onClick={onOpenAcademy}
            className="flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 px-4 py-2 rounded-xl text-xs font-bold text-amber-300 transition active:scale-95 shadow-md"
          >
            <BookOpen className="w-4 h-4 text-amber-400" /> TRICK DOJO
          </button>

          <button
            onClick={onOpenScores}
            className="flex items-center gap-2 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 px-4 py-2 rounded-xl text-xs font-bold text-cyan-300 transition active:scale-95 shadow-md"
          >
            <Trophy className="w-4 h-4 text-cyan-400" /> LEADERBOARD
          </button>

          <button
            onClick={toggleSound}
            className="p-2.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 rounded-xl transition active:scale-95 text-slate-300"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 max-w-7xl mx-auto w-full px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-8 my-auto">
        {/* Left Column: Character & Board Customization */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Rider Roster Picker */}
          <div className="bg-slate-900/80 backdrop-blur-md p-5 rounded-3xl border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-xs font-extrabold tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                <span>👤 RIDER ROSTER & UNLOCK STORE</span>
              </h2>
              <span className="text-[11px] text-slate-400 font-semibold">
                {unlockedRiders.length}/{RIDERS.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {RIDERS.map((r) => {
                const isSelected = selectedRider.id === r.id;
                const unlocked = isRiderUnlocked(r.id);

                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRider(r)}
                    className={`relative flex flex-col items-center p-2.5 rounded-2xl border text-center transition-all ${
                      isSelected
                        ? 'bg-gradient-to-b from-cyan-600/30 to-blue-600/40 border-cyan-400 text-white shadow-lg shadow-cyan-500/20 scale-105 z-10'
                        : unlocked
                        ? 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-300 hover:text-white'
                        : 'bg-slate-900/90 border-slate-800 text-slate-500 opacity-80'
                    }`}
                  >
                    {!unlocked && (
                      <span className="absolute top-1.5 right-1.5 text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-full border border-amber-500/40 font-mono font-bold flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" />
                        {r.price}
                      </span>
                    )}
                    <span className="text-2xl mb-1">{r.avatar}</span>
                    <span className="text-[11px] font-black truncate w-full">{r.name.split(' ')[0]}</span>
                    <span className="text-[9px] text-slate-400 truncate w-full">{r.nickname}</span>
                  </button>
                );
              })}
            </div>

            {/* Selected Rider Stats Breakdown & Unlock Action */}
            <div className="mt-4 p-4 bg-slate-950/60 rounded-2xl border border-slate-800/80">
              <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-white">{selectedRider.name}</h3>
                    {isRiderUnlocked(selectedRider.id) ? (
                      <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">
                        UNLOCKED
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Lock className="w-3 h-3" /> LOCKED (🪙 {selectedRider.price} COINS)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-cyan-400 font-semibold">{selectedRider.country} • {selectedRider.nickname}</p>
                </div>

                {!isRiderUnlocked(selectedRider.id) && (
                  <button
                    onClick={() => handleUnlockRider(selectedRider)}
                    className="bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 px-4 py-2 rounded-xl text-xs font-black shadow-lg shadow-amber-500/20 flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Unlock className="w-4 h-4" /> UNLOCK (🪙 {selectedRider.price})
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-400 mb-3">{selectedRider.description}</p>

              {/* Special Ability Badge */}
              <div className="mb-3 p-2.5 bg-gradient-to-r from-purple-950/50 to-indigo-950/50 border border-purple-500/30 rounded-xl flex items-center gap-2.5">
                <span className="p-1.5 bg-purple-500/20 rounded-lg text-purple-300">⚡</span>
                <div>
                  <span className="text-xs font-extrabold text-purple-300 block">SPECIAL ABILITY: {selectedRider.specialAbility}</span>
                  <span className="text-[11px] text-slate-300">{selectedRider.specialAbilityDesc}</span>
                </div>
              </div>

              {/* Stat Bars */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                    <span>TOP SPEED</span>
                    <span className="font-bold text-cyan-400">{selectedRider.topSpeed}/10</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div className="bg-cyan-400 h-2 rounded-full" style={{ width: `${selectedRider.topSpeed * 10}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                    <span>ACCELERATION</span>
                    <span className="font-bold text-cyan-400">{selectedRider.acceleration}/10</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div className="bg-cyan-400 h-2 rounded-full" style={{ width: `${selectedRider.acceleration * 10}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                    <span>CARVING CONTROL</span>
                    <span className="font-bold text-cyan-400">{selectedRider.carving}/10</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div className="bg-cyan-400 h-2 rounded-full" style={{ width: `${selectedRider.carving * 10}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                    <span>1080 SPIN RATE</span>
                    <span className="font-bold text-amber-400">{selectedRider.spinRate}/10</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2">
                    <div className="bg-amber-400 h-2 rounded-full" style={{ width: `${selectedRider.spinRate * 10}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Snowboard Selection */}
          <div className="bg-slate-900/80 backdrop-blur-md p-5 rounded-3xl border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-xs font-extrabold tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                <span>🏂 SNOWBOARD GEAR STORE</span>
              </h2>
              <span className="text-[11px] text-slate-400 font-semibold">
                {unlockedBoards.length}/{SNOWBOARDS.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SNOWBOARDS.map((board) => {
                const isSelected = selectedBoard.id === board.id;
                const unlocked = isBoardUnlocked(board.id);

                return (
                  <button
                    key={board.id}
                    onClick={() => setSelectedBoard(board)}
                    className={`relative p-3.5 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-gradient-to-br from-indigo-900/50 to-slate-900 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                        : unlocked
                        ? 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-300'
                        : 'bg-slate-900/90 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: board.color }} />
                        <span className="text-xs font-bold truncate">{board.name}</span>
                      </div>
                      {!unlocked && (
                        <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-full border border-amber-500/40 font-mono font-bold flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          {board.price}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 mb-2">{board.type}</p>

                    <div className="text-[10px] text-emerald-400 font-semibold mb-2">
                      +{board.speedBonus} Spd • +{board.popBonus} Pop • +{board.spinBonus} Spin
                    </div>

                    {!unlocked && isSelected && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUnlockBoard(board);
                        }}
                        className="w-full mt-1 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-[10px] font-black flex items-center justify-center gap-1 transition"
                      >
                        <Unlock className="w-3 h-3" /> UNLOCK FOR 🪙 {board.price}
                      </button>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Game Mode & Course Picker */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Game Mode Selector */}
          <div className="bg-slate-900/80 backdrop-blur-md p-5 rounded-3xl border border-slate-800 shadow-2xl">
            <h2 className="text-xs font-extrabold tracking-widest text-cyan-400 uppercase mb-3">
              🎯 GAME MODE
            </h2>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                onClick={() => setGameMode('match_race')}
                className={`p-3.5 rounded-2xl border flex items-center justify-between text-left transition ${
                  gameMode === 'match_race'
                    ? 'bg-cyan-600/20 border-cyan-400 text-white shadow-md'
                    : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs font-black text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-cyan-400" /> 1080° MATCH RACE
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">Downhill race against 3 AI rivals through slalom gates!</p>
                </div>
                <ChevronRight className="w-5 h-5 text-cyan-400" />
              </button>

              <button
                onClick={() => setGameMode('trick_attack')}
                className={`p-3.5 rounded-2xl border flex items-center justify-between text-left transition ${
                  gameMode === 'trick_attack'
                    ? 'bg-amber-600/20 border-amber-400 text-white shadow-md'
                    : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs font-black text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" /> TRICK ATTACK / HALFPIPE
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">High score challenge with kickers, halfpipe & rail grinds.</p>
                </div>
                <ChevronRight className="w-5 h-5 text-amber-400" />
              </button>

              <button
                onClick={() => setGameMode('freeride')}
                className={`p-3.5 rounded-2xl border flex items-center justify-between text-left transition ${
                  gameMode === 'freeride'
                    ? 'bg-emerald-600/20 border-emerald-400 text-white shadow-md'
                    : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs font-black text-white flex items-center gap-2">
                    <Compass className="w-4 h-4 text-emerald-400" /> FREERIDE ENDLESS SUMMIT
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">Endless mountain exploration with gold coins and power-ups.</p>
                </div>
                <ChevronRight className="w-5 h-5 text-emerald-400" />
              </button>
            </div>
          </div>

          {/* Course & Weather Selector */}
          <div className="bg-slate-900/80 backdrop-blur-md p-5 rounded-3xl border border-slate-800 shadow-2xl">
            <h2 className="text-xs font-extrabold tracking-widest text-cyan-400 uppercase mb-3">
              🏔️ COURSE & WEATHER
            </h2>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">SELECT MOUNTAIN COURSE</label>
                <select
                  value={selectedCourse.id}
                  onChange={(e) => {
                    const c = COURSES.find((x) => x.id === e.target.value);
                    if (c) setSelectedCourse(c);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white font-bold focus:outline-none focus:border-cyan-400"
                >
                  {COURSES.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.name} ({course.difficulty} • {course.lengthMeters}m)
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">{selectedCourse.description}</p>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">MOUNTAIN WEATHER & TIME</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['sunny', 'sunset', 'night', 'blizzard'] as WeatherType[]).map((w) => (
                    <button
                      key={w}
                      onClick={() => setWeather(w)}
                      className={`py-2 rounded-xl border text-[11px] font-bold uppercase transition ${
                        weather === w
                          ? 'bg-cyan-500 text-black border-cyan-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Launch Big Button */}
          <button
            onClick={handleLaunch}
            className="w-full py-5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xl tracking-wider rounded-3xl shadow-2xl shadow-emerald-500/25 border-2 border-emerald-200/50 flex items-center justify-center gap-3 transition-all hover:scale-[1.02] active:scale-95"
          >
            <Play className="w-7 h-7 fill-slate-950" /> DROP IN TO SHRED!
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-4 text-center text-xs text-slate-500 border-t border-slate-900/80">
        1080° Snowboarding Arcade Experience • Controls: Arrow Keys / WASD + Spacebar Jump + A/S/D/W Grabs
      </footer>
    </div>
  );
};
