import React, { useState } from 'react';
import { MainMenu } from './components/MainMenu';
import { SnowboardGameCanvas } from './components/SnowboardGameCanvas';
import { TrickAcademyModal } from './components/TrickAcademyModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { GameOverModal } from './components/GameOverModal';
import { RiderStats, SnowboardStats, CourseConfig, WeatherType, GameMode, HighScoreRecord } from './types';
import { RIDERS, SNOWBOARDS, COURSES } from './data/roster';

export default function App() {
  const [screen, setScreen] = useState<'menu' | 'game' | 'gameover'>('menu');

  // Game setup parameters
  const [rider, setRider] = useState<RiderStats>(RIDERS[0]);
  const [board, setBoard] = useState<SnowboardStats>(SNOWBOARDS[0]);
  const [course, setCourse] = useState<CourseConfig>(COURSES[0]);
  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [gameMode, setGameMode] = useState<GameMode>('match_race');

  // Modals
  const [showAcademy, setShowAcademy] = useState(false);
  const [showScores, setShowScores] = useState(false);

  // Completed run metrics
  const [lastScore, setLastScore] = useState(0);
  const [lastTimeMs, setLastTimeMs] = useState(0);
  const [lastCoins, setLastCoins] = useState(0);

  const handleStartGame = (
    r: RiderStats,
    b: SnowboardStats,
    c: CourseConfig,
    w: WeatherType,
    m: GameMode
  ) => {
    setRider(r);
    setBoard(b);
    setCourse(c);
    setWeather(w);
    setGameMode(m);
    setScreen('game');
  };

  const handleGameOver = (score: number, timeMs: number, coins: number = 0) => {
    setLastScore(score);
    setLastTimeMs(timeMs);
    setLastCoins(coins);
    setScreen('gameover');

    // Save to High Scores in local storage
    const newRecord: HighScoreRecord = {
      id: Date.now().toString(),
      playerName: r.name ? r.name : 'Mountain Shredder',
      riderName: r.name,
      mode: gameMode,
      score,
      timeMs,
      maxCombo: Math.floor(score / 3000),
      bestTrick: score > 5000 ? '1080° SPIN' : 'Method Grab',
      date: new Date().toISOString().split('T')[0],
    };

    const existing = localStorage.getItem('1080_high_scores');
    let list: HighScoreRecord[] = [];
    if (existing) {
      try {
        list = JSON.parse(existing);
      } catch {
        // Fallback
      }
    }
    list.push(newRecord);
    list.sort((a, b) => b.score - a.score);
    localStorage.setItem('1080_high_scores', JSON.stringify(list.slice(0, 20)));
  };

  const r = rider;

  return (
    <div className="w-full h-screen bg-slate-950 font-sans selection:bg-cyan-500 selection:text-black">
      {screen === 'menu' && (
        <MainMenu
          onStartGame={handleStartGame}
          onOpenAcademy={() => setShowAcademy(true)}
          onOpenScores={() => setShowScores(true)}
        />
      )}

      {screen === 'game' && (
        <SnowboardGameCanvas
          rider={rider}
          board={board}
          course={course}
          weather={weather}
          gameMode={gameMode}
          onHome={() => setScreen('menu')}
          onGameOver={handleGameOver}
        />
      )}

      {screen === 'gameover' && (
        <>
          <SnowboardGameCanvas
            rider={rider}
            board={board}
            course={course}
            weather={weather}
            gameMode={gameMode}
            onHome={() => setScreen('menu')}
            onGameOver={() => {}}
          />
          <GameOverModal
            score={lastScore}
            timeMs={lastTimeMs}
            coinsCollected={lastCoins}
            gameMode={gameMode}
            riderName={rider.name}
            courseName={course.name}
            onRestart={() => setScreen('game')}
            onHome={() => setScreen('menu')}
          />
        </>
      )}

      {/* Modals */}
      {showAcademy && <TrickAcademyModal onClose={() => setShowAcademy(false)} />}
      {showScores && <LeaderboardModal onClose={() => setShowScores(false)} />}
    </div>
  );
}
