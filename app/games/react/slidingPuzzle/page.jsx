"use client";

import { useState, useEffect, useCallback } from 'react';
import AIComponent from '../AIComponent';
import { useGameSession } from '../../../../public/Games/useGameSession.js';

// --- הגדרות המשחק ---
const TILE_MARGIN = 4;

const DIFFICULTY_CONFIG = {
  easy: { label: 'קל (3x3)', size: 3, tileSize: 140, baseScore: 1500 },
  medium: { label: 'בינוני (4x4)', size: 4, tileSize: 110, baseScore: 3000 },
  hard: { label: 'קשה (5x5)', size: 5, tileSize: 85, baseScore: 5000 }
};

// הגדרת רשימת הסרטונים עם encodeURIComponent כדי שהשרת יצליח לקרוא עברית ורווחים
const availableGuides = [
  {
    id: 1,
    title: 'פתרון סופי',
    videoUrl: `/Guides/slidingPuzzle/${encodeURIComponent('פתרון סופי')}.mp4`,
    gifUrl: `/Guides/slidingPuzzle/${encodeURIComponent('פתרון סופי')}.gif`
  },
  {
    id: 2,
    title: 'מהלך המעגל',
    videoUrl: `/guides/slidingPuzzle/${encodeURIComponent('מהלך-המעגל')}.mp4`,
    gifUrl: `/guides/slidingPuzzle/${encodeURIComponent('מהלך-המעגל')}.gif`
  },
  {
    id: 3,
    title: 'פתרון לפינות',
    videoUrl: `/Guides/slidingPuzzle/${encodeURIComponent('פתרון לפינות')}.mp4`,
    gifUrl: `/Guides/slidingPuzzle/${encodeURIComponent('פתרון לפינות')}.gif`
  },
  {
    id: 4,
    title: 'מהלך הפרש',
    videoUrl: `/Guides/slidingPuzzle/${encodeURIComponent('מהלך הפרש')}.mp4`,
    gifUrl: `/Guides/slidingPuzzle/${encodeURIComponent('מהלך הפרש')}.gif`
  },
];

const calculateScore = (difficultyKey, movesCount) => {
  const config = DIFFICULTY_CONFIG[difficultyKey] || DIFFICULTY_CONFIG.medium;
  return Math.max(100, config.baseScore - movesCount * 10);
};

export default function AISlidingPuzzle() {
  // --- Game State ---
  const [difficulty, setDifficulty] = useState('medium');
  const [gridSize, setGridSize] = useState(DIFFICULTY_CONFIG.medium.size);
  const [tileSize, setTileSize] = useState(DIFFICULTY_CONFIG.medium.tileSize);
  const [board, setBoard] = useState([]);
  const [isWon, setIsWon] = useState(false);
  const [moves, setMoves] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameRound, setGameRound] = useState(0);

  // --- Image & Modes State ---
  const [puzzleImage, setPuzzleImage] = useState(null);
  const [gameMode, setGameMode] = useState('numbers');
  const [showTargetImage, setShowTargetImage] = useState(true);

  // ==========================================
  // שימוש ב-Hook המרכזי לניהול הסשן מול השרת
  // ==========================================
  const { finishGame } = useGameSession({
    resetKey: `${difficulty}-${gameRound}`,
    getData: () => ({
      difficulty: DIFFICULTY_CONFIG[difficulty].label,
      moves,
      gridSize,
      gameMode,
      score: isWon ? calculateScore(difficulty, moves) : 0,
    }),
  });

  // פונקציה שמחזירה את האינדקסים של השכנים התקפים של הריבוע הריק בלוח
  const getValidNeighbors = (index, size) => {
    const neighbors = [];
    const row = Math.floor(index / size);
    const col = index % size;

    if (row > 0) neighbors.push(index - size);
    if (row < size - 1) neighbors.push(index + size);
    if (col > 0) neighbors.push(index - 1);
    if (col < size - 1) neighbors.push(index + 1);

    return neighbors;
  };

  const createShuffledBoard = useCallback((size) => {
    const newBoard = Array.from({ length: size * size - 1 }, (_, i) => i + 1);
    newBoard.push(0);

    let emptyIndex = newBoard.length - 1;
    const shuffleCount = size * size * 15;
    let lastIndex = -1;

    for (let i = 0; i < shuffleCount; i++) {
      const neighbors = getValidNeighbors(emptyIndex, size);
      let validMoves = neighbors.filter(n => n !== lastIndex);
      if (validMoves.length === 0) validMoves = neighbors;

      const randomNeighbor = validMoves[Math.floor(Math.random() * validMoves.length)];

      [newBoard[emptyIndex], newBoard[randomNeighbor]] = [newBoard[randomNeighbor], newBoard[emptyIndex]];
      lastIndex = emptyIndex;
      emptyIndex = randomNeighbor;
    }

    return newBoard;
  }, []);

  // פונקציה שמאתחלת את הלוח ומערבבת אותו בצורה חוקית
  const initializeGame = useCallback((targetSize = gridSize, isNewRound = false) => {
    setBoard(createShuffledBoard(targetSize));
    setMoves(0);
    setIsWon(false);
    setIsPlaying(true);

    if (isNewRound) {
      setGameRound((prev) => prev + 1);
    }
  }, [createShuffledBoard, gridSize]);

  // אתחול ראשוני של המשחק
  useEffect(() => {
    initializeGame(DIFFICULTY_CONFIG.medium.size, false);
  }, [initializeGame]);

  // --- Game Session Tracking & Controls ---
  const handleDifficultyChange = (level) => {
    const nextSize = DIFFICULTY_CONFIG[level].size;
    setDifficulty(level);
    setGridSize(nextSize);
    setTileSize(DIFFICULTY_CONFIG[level].tileSize);
    initializeGame(nextSize, true);
  };

  const handleSwitchToNumbersMode = () => {
    setGameMode('numbers');
    setPuzzleImage(null);
    setShowTargetImage(true);
  };

  const handleWin = async (finalMoves) => {
    setIsWon(true);
    setIsPlaying(false);

    const score = calculateScore(difficulty, finalMoves);

    await finishGame('won', {
      score,
      difficulty: DIFFICULTY_CONFIG[difficulty].label,
      moves: finalMoves,
      gridSize,
      gameMode,
    });
  };

  const checkWin = (currentBoard, nextMoves) => {
    for (let i = 0; i < currentBoard.length - 1; i++) {
      if (currentBoard[i] !== i + 1) return;
    }
    handleWin(nextMoves);
  };

  // פונקציה שמטפלת בלחיצה על ריבוע ומבצעת את ההזזה אם היא חוקית
  const handleTileClick = (index) => {
    if (isWon || !isPlaying) return;

    const emptyIndex = board.indexOf(0);
    const validNeighbors = getValidNeighbors(emptyIndex, gridSize);

    if (validNeighbors.includes(index)) {
      const nextMoves = moves + 1;
      const newBoard = [...board];
      newBoard[emptyIndex] = newBoard[index];
      newBoard[index] = 0;

      setBoard(newBoard);
      setMoves(nextMoves);
      checkWin(newBoard, nextMoves);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPuzzleImage(reader.result);
        setGameMode('picture');
        setShowTargetImage(true);
        initializeGame(gridSize, true);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  // בחירת תמונה רנדומלית ומעבר אוטומטי למצב תמונה
  const handleRandomImage = () => {
    const randomSeed = Math.floor(Math.random() * 10000);
    const randomUrl = `https://picsum.photos/seed/${randomSeed}/600/600`;
    setPuzzleImage(randomUrl);
    setGameMode('picture');
    setShowTargetImage(true);
    initializeGame(gridSize, true);
  };

  // פונקציה שמחזירה את סגנון הרקע של הריבוע לפי מספרו, כך שהריבוע יציג את החלק הנכון מהתמונה
  const getTileBackgroundStyle = (tileNumber) => {
    if (tileNumber === 0) return {};

    const correctIndex = tileNumber - 1;
    const row = Math.floor(correctIndex / gridSize);
    const col = correctIndex % gridSize;

    const backgroundPosX = 100 - ((col / (gridSize - 1)) * 100);
    const backgroundPosY = (row / (gridSize - 1)) * 100;

    return {
      backgroundImage: `url(${puzzleImage})`,
      backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
      backgroundPosition: `${backgroundPosX}% ${backgroundPosY}%`,
      color: 'transparent'
    };
  };

  const showImage = gameMode === 'picture' && Boolean(puzzleImage);

  const gameState = {
    board,
    moves,
    isWon,
    isPlaying,
    gridSize,
    difficulty,
    gameMode
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-900 flex flex-col items-center py-10 px-4 font-sans text-slate-100 overflow-x-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 -z-10 opacity-80"></div>

      <div className="w-full max-w-5xl flex flex-col items-center gap-8 z-10">

        <div className="text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 drop-shadow-md mb-2">
            פאזל הזזה חכם 🧩
          </h1>
          <p className="text-slate-300 text-lg">שחק במספרים, בחר תמונה רנדומלית או העלה תמונה אישית למשחק!</p>
        </div>

        <div className="w-full max-w-3xl bg-slate-800/80 backdrop-blur-md p-6 rounded-3xl shadow-2xl border border-slate-700/50 flex flex-col gap-5">

          {/* שורת דרגות קושי + בחירת מצב תצוגה */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 pb-3 border-b border-slate-700">
            <div className="flex flex-nowrap items-center gap-2 bg-slate-900/60 p-1.5 rounded-xl border border-slate-700 overflow-x-auto max-w-full">
              {Object.entries(DIFFICULTY_CONFIG).map(([key, config]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDifficultyChange(key)}
                  className={`px-3.5 py-2 rounded-lg font-bold transition-all text-sm whitespace-nowrap shrink-0 ${difficulty === key
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                    }`}
                >
                  {config.label}
                </button>
              ))}
            </div>

            <div className="flex flex-nowrap items-center gap-2 bg-slate-900/60 p-1.5 rounded-xl border border-slate-700 shrink-0">
              <button
                type="button"
                onClick={handleSwitchToNumbersMode}
                className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 text-sm whitespace-nowrap ${gameMode === 'numbers'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                🔢 מספרים
              </button>
              <button
                type="button"
                onClick={() => { if (puzzleImage) setGameMode('picture'); }}
                disabled={!puzzleImage}
                className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 text-sm whitespace-nowrap ${gameMode === 'picture' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400'
                  } ${!puzzleImage ? 'opacity-40 cursor-not-allowed' : 'hover:text-slate-200'}`}
              >
                🖼️ תמונה
              </button>
            </div>
          </div>

          {/* כפתור תמונה רנדומלית */}
          <button
            type="button"
            onClick={handleRandomImage}
            className="px-4 py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2 text-sm whitespace-nowrap bg-gradient-to-r from-amber-500/25 to-pink-500/25 hover:from-amber-500/40 hover:to-pink-500/40 text-amber-200 border border-amber-400/35 shadow-sm"
          >
            🎲 תמונה רנדומלית
          </button>

          {/* קומפוננטת ה-AI החיצונית כולל ההדרכות והסרטונים */}
          <AIComponent
            gameName="פאזל הזזה"
            gameState={gameState}
            showImageControls={true}
            handleImageUpload={handleImageUpload}
            availableGuides={availableGuides}
          />

        </div>

        {/* --- אזור המשחק המרכזי ותמונת המטרה (צמודים ובמרכז) --- */}
        <div className="flex flex-col lg:flex-row items-center justify-center gap-6 w-full">

          {/* לוח הפאזל */}
          <div className="bg-slate-800/90 backdrop-blur-sm p-6 md:p-8 rounded-[2.5rem] shadow-2xl border border-slate-600 relative">
            <div className="flex justify-between items-center mb-6">
              <div className="bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-600 shadow-inner">
                <span className="text-slate-400 font-medium text-base">צעדים:</span>
                <span className="text-xl font-black text-cyan-400 mr-2">{moves}</span>
              </div>
              <button
                type="button"
                onClick={() => initializeGame(gridSize, true)}
                className="px-5 py-2 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-xl transition-colors border border-slate-500 shadow-md text-sm"
              >
                ערבב מחדש
              </button>
            </div>

            <div
              className="relative bg-slate-950 rounded-2xl p-2 border-4 border-slate-700 shadow-[inset_0_4px_20px_rgba(0,0,0,0.5)] mx-auto overflow-hidden"
              style={{
                width: (tileSize + TILE_MARGIN) * gridSize + TILE_MARGIN * 2,
                height: (tileSize + TILE_MARGIN) * gridSize + TILE_MARGIN * 2
              }}
            >
              {board.map((tileNumber, index) => {
                if (tileNumber === 0) return null;

                const row = Math.floor(index / gridSize);
                const col = index % gridSize;

                const topPosition = row * (tileSize + TILE_MARGIN) + TILE_MARGIN;
                const rightPosition = col * (tileSize + TILE_MARGIN) + TILE_MARGIN;
                const isCorrectPosition = tileNumber === index + 1;

                const tileBgStyle = showImage ? getTileBackgroundStyle(tileNumber) : {};

                return (
                  <div
                    key={tileNumber}
                    onClick={() => handleTileClick(index)}
                    className={`absolute flex items-center justify-center font-black rounded-xl cursor-pointer select-none transition-all duration-300 ease-out hover:scale-[0.96] hover:brightness-110 shadow-lg border-2 ${!showImage
                      ? (isCorrectPosition
                        ? 'bg-gradient-to-br from-slate-600 to-slate-700 border-slate-500 text-emerald-200 shadow-none'
                        : 'bg-gradient-to-br from-indigo-500 to-blue-600 border-indigo-400 text-white')
                      : ''
                      } ${showImage && isCorrectPosition ? 'border-emerald-400/50' : 'border-slate-900/40'}`}
                    style={{
                      width: tileSize,
                      height: tileSize,
                      top: topPosition,
                      right: rightPosition,
                      fontSize: `${tileSize * 0.4}px`,
                      transitionProperty: 'top, right, transform, border-color, background-color',
                      ...tileBgStyle
                    }}
                  >
                    {(!showImage) && tileNumber}
                  </div>
                );
              })}
            </div>

            {isWon && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/85 backdrop-blur-md rounded-[2.5rem]">
                <div className="bg-slate-800 p-8 rounded-3xl border-2 border-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.3)] text-center animate-bounce">
                  <h2 className="text-3xl font-extrabold text-emerald-400 mb-3">כל הכבוד! 🎉</h2>
                  <p className="text-slate-200 text-base mb-6">פתרת פאזל של {gridSize}x{gridSize} ב-{moves} צעדים.</p>
                  <button
                    type="button"
                    onClick={() => initializeGame(gridSize, true)}
                    className="px-6 py-3 bg-gradient-to-l from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-white text-lg font-bold rounded-2xl transition-all shadow-lg"
                  >
                    שחק שוב
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* תמונת המטרה מופיעה לצד הלוח כאשר קיימת תמונה */}
          {puzzleImage && (
            <div className="w-full sm:w-72 flex flex-col items-center bg-slate-800/90 backdrop-blur-sm p-6 rounded-[2.5rem] border border-slate-600 shadow-2xl self-stretch justify-between">
              <div>
                <h3 className="text-slate-200 font-bold mb-4 text-lg flex items-center gap-2">
                  <span>🎯</span> תמונת המטרה
                </h3>

                {showTargetImage ? (
                  <div className="rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-700 w-full aspect-square bg-slate-900 transition-all">
                    <img src={puzzleImage} alt="תמונת המטרה המלאה" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="rounded-2xl border-4 border-dashed border-slate-600 w-full aspect-square bg-slate-900/50 flex items-center justify-center transition-all">
                    <p className="text-slate-400 font-medium text-sm">התמונה מוסתרת</p>
                  </div>
                )}
              </div>

              <div className="w-full mt-4 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setShowTargetImage(!showTargetImage)}
                  className="px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium rounded-xl transition-colors border border-slate-500 w-full shadow"
                >
                  {showTargetImage ? "הסתר תמונה 👁️‍🗨️" : "הצג תמונה 👁️"}
                </button>

                {gameMode === 'numbers' && (
                  <div className="p-2.5 bg-indigo-950/50 border border-indigo-500/30 rounded-xl text-center">
                    <p className="text-xs text-indigo-200 font-medium">אתה משחק במצב מספרים כרגע</p>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}