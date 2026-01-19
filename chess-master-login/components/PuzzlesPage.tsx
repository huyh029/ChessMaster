
import React, { useState, useEffect } from 'react';
import { Chess, Square as ChessSquare, Move } from 'chess.js';
import Layout from './Layout';
import Avatar from './Avatar';
import ChessBoard from './ChessBoard';
import GameEffects from './GameEffects';
import { UserPreferences } from '../App';
import puzzleService, { Puzzle, LeaderboardEntry } from '../services/puzzle.service';
import { engineApi } from '../utils/api';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface PuzzlesPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
  userPreferences: UserPreferences;
}

interface FrontendPuzzle {
  id: string;
  puzzleId: string;
  title: string;
  difficulty: string;
  description: string;
  startFen: string;
  solution: string;
  hintSquare: string;
  rating: number;
  themes: string;
  image: string;
  userProgress?: any;
}

const PuzzlesPage: React.FC<PuzzlesPageProps> = ({ onNavigate, currentView, userPreferences }) => {
  // Navigation State
  const [viewMode, setViewMode] = useState<'list' | 'playing'>('list');
  const [currentPuzzleIndex, setCurrentPuzzleIndex] = useState(0);
  
  // API Data State
  const [puzzles, setPuzzles] = useState<FrontendPuzzle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dailyPuzzle, setDailyPuzzle] = useState<FrontendPuzzle | null>(null);
  
  // Game State
  const [game, setGame] = useState(new Chess());
  const [puzzleStatus, setPuzzleStatus] = useState<'solving' | 'success' | 'failed'>('solving');
  const [history, setHistory] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  
  // Board Interaction State
  const [selectedSquare, setSelectedSquare] = useState<ChessSquare | null>(null);
  const [optionSquares, setOptionSquares] = useState<ChessSquare[]>([]);
  const [lastMoveSquares, setLastMoveSquares] = useState<ChessSquare[]>([]);
  const [lastMoveForEffects, setLastMoveForEffects] = useState<Move | null>(null);

  // Stats & Leaderboard
  const [timer, setTimer] = useState(0);
  const [activeTab, setActiveTab] = useState<'puzzles' | 'leaderboard'>('puzzles');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  
  // Engine Settings
  const [engineSkillLevel, setEngineSkillLevel] = useState(5); // 1-20, 5 = medium

  // Load puzzles from API
  useEffect(() => {
    loadPuzzles();
    loadDailyPuzzle();
  }, []);

  const loadPuzzles = async () => {
    try {
      console.log('🔄 Loading puzzles...');
      setLoading(true);
      const response = await puzzleService.getPuzzles({ limit: 20 });
      
      console.log('✅ Got puzzles response:', response);
      
      // Check if response has the expected structure
      if (!response.success || !response.data || !response.data.puzzles) {
        throw new Error('Invalid response structure');
      }
      
      const frontendPuzzles = response.data.puzzles.map(puzzle => 
        puzzleService.convertToFrontendPuzzle(puzzle)
      );
      
      console.log('🎯 Converted puzzles:', frontendPuzzles);
      
      setPuzzles(frontendPuzzles);
      setError(null);
      console.log('✅ Puzzles loaded successfully!');
    } catch (err) {
      console.error('❌ Error loading puzzles:', err);
      setError('Failed to load puzzles. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadDailyPuzzle = async () => {
    try {
      const response = await puzzleService.getDailyPuzzle();
      const frontendPuzzle = puzzleService.convertToFrontendPuzzle(response.data);
      setDailyPuzzle(frontendPuzzle);
    } catch (err) {
      console.error('Error loading daily puzzle:', err);
    }
  };

  const loadLeaderboard = async (puzzleId: string) => {
    try {
      const response = await puzzleService.getLeaderboard(puzzleId);
      setLeaderboard(response.data);
    } catch (err) {
      console.error('Error loading leaderboard:', err);
      setLeaderboard([]);
    }
  };

  // Initialize Game when selecting a puzzle
  const handleSelectPuzzle = async (index: number) => {
    if (index >= puzzles.length) return;
    
    setCurrentPuzzleIndex(index);
    const puzzle = puzzles[index];
    setGame(new Chess(puzzle.startFen));
    setPuzzleStatus('solving');
    setHistory([]);
    setLastMoveSquares([]);
    setLastMoveForEffects(null);
    setSelectedSquare(null);
    setOptionSquares([]);
    setTimer(0);
    setStatusMessage('');
    setViewMode('playing');
    setActiveTab('puzzles'); // Reset tab
    
    // Load real leaderboard for this puzzle
    await loadLeaderboard(puzzle.puzzleId);
  };

  const handleBackToMenu = () => {
    setViewMode('list');
  };

  // Timer Logic
  useEffect(() => {
    let interval: any;
    if (viewMode === 'playing' && puzzleStatus === 'solving') {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [puzzleStatus, viewMode]);

  const handleResetPuzzle = () => {
    if (currentPuzzleIndex >= puzzles.length) return;
    const puzzle = puzzles[currentPuzzleIndex];
    setGame(new Chess(puzzle.startFen));
    setPuzzleStatus('solving');
    setHistory([]);
    setLastMoveSquares([]);
    setLastMoveForEffects(null);
    setSelectedSquare(null);
    setOptionSquares([]);
    setTimer(0);
    setStatusMessage('');
  };

  const handleNextPuzzle = () => {
    if (currentPuzzleIndex < puzzles.length - 1) {
        handleSelectPuzzle(currentPuzzleIndex + 1);
    } else {
        setViewMode('list'); // Go back to list if finished
    }
  };

  // ... (Gameplay Logic - Same as before) ...
  const handleSquareClick = (square: ChessSquare) => {
    if (puzzleStatus !== 'solving' || game.turn() !== 'w') return;

    if (selectedSquare === square) {
      setSelectedSquare(null);
      setOptionSquares([]);
      return;
    }

    if (selectedSquare) {
      const moves = game.moves({ square: selectedSquare, verbose: true });
      const move = moves.find(m => m.to === square);

      if (move) {
        attemptUserMove(move.from, move.to);
        return;
      }
    }

    const piece = game.get(square);
    if (piece && piece.color === 'w') {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      setOptionSquares(moves.map(m => m.to));
    } else {
      setSelectedSquare(null);
      setOptionSquares([]);
    }
  };

  const attemptUserMove = async (from: string, to: string) => {
    const gameCopy = new Chess(game.fen());
    try {
      const moveResult = gameCopy.move({ from, to });
      if (!moveResult) return;

      setGame(gameCopy);
      setHistory(prev => [...prev, moveResult.san]);
      setLastMoveSquares([from as ChessSquare, to as ChessSquare]);
      setLastMoveForEffects(moveResult);
      setSelectedSquare(null);
      setOptionSquares([]);

      if (gameCopy.isGameOver()) {
        if (gameCopy.isCheckmate()) {
          setPuzzleStatus('success');
          setStatusMessage('Checkmate! You found the solution.');
          
          // Update user progress via API
          const currentPuzzle = puzzles[currentPuzzleIndex];
          try {
            // Get token from localStorage or context
            const token = localStorage.getItem('token');
            await puzzleService.updateProgress(currentPuzzle.puzzleId, {
              status: 'solved',
              timeSpent: timer,
              hintsUsed: 0 // Track hints if implemented
            }, token);
            
            // Reload leaderboard to show updated rankings
            await loadLeaderboard(currentPuzzle.puzzleId);
          } catch (error) {
            console.error('Error updating progress:', error);
          }
          
          // Switch to leaderboard tab to show result
          setTimeout(() => setActiveTab('leaderboard'), 500);

        } else if (gameCopy.isDraw()) {
          setPuzzleStatus('failed');
          setStatusMessage('Game drawn! You missed the win.');
        } else {
          setPuzzleStatus('failed');
          setStatusMessage('Game over.');
        }
      } else {
        setTimeout(() => playOpponentMove(gameCopy), 500);
      }
    } catch (error) {
      console.error("Invalid move attempt");
    }
  };

  const playOpponentMove = async (currentGame: Chess) => {
    const possibleMoves = currentGame.moves({ verbose: true });
    if (possibleMoves.length === 0) return;

    try {
      // Use Stockfish engine to get the best move for opponent (Black)
      console.log('🤖 Getting Stockfish move for position:', currentGame.fen());
      
      const engineResponse = await puzzleService.getEngineMove(
        currentGame.fen(),
        engineSkillLevel
      );

      console.log('🤖 Stockfish suggests:', engineResponse.bestmove);

      // Parse the engine move (format: "e2e4" or "e7e8q" for promotion)
      const engineMove = engineResponse.bestmove;
      if (engineMove && engineMove.length >= 4) {
        const from = engineMove.substring(0, 2);
        const to = engineMove.substring(2, 4);
        const promotion = engineMove.length > 4 ? engineMove.substring(4) : undefined;

        const gameCopy = new Chess(currentGame.fen());
        const moveResult = gameCopy.move({ from, to, promotion });
        
        if (moveResult) {
          console.log('✅ Engine move executed:', moveResult.san);
          setGame(gameCopy);
          setHistory(prev => [...prev, moveResult.san]);
          setLastMoveSquares([moveResult.from as ChessSquare, moveResult.to as ChessSquare]);
          setLastMoveForEffects(moveResult);
          
          if (gameCopy.isGameOver()) {
             if (gameCopy.isCheckmate()) {
                setPuzzleStatus('failed');
                setStatusMessage('You were checkmated by the engine!');
             } else {
                setPuzzleStatus('failed');
                setStatusMessage('Stalemate / Draw.');
             }
          }
          return;
        }
      }
    } catch (error) {
      console.error('❌ Engine API error, falling back to random move:', error);
    }

    // Fallback to random move if engine fails
    console.log('🎲 Using random move as fallback');
    const randomIndex = Math.floor(Math.random() * possibleMoves.length);
    const move = possibleMoves[randomIndex];

    const gameCopy = new Chess(currentGame.fen());
    const moveResult = gameCopy.move(move.san);
    
    if (moveResult) {
      setGame(gameCopy);
      setHistory(prev => [...prev, moveResult.san]);
      setLastMoveSquares([moveResult.from as ChessSquare, moveResult.to as ChessSquare]);
      setLastMoveForEffects(moveResult);
      
      if (gameCopy.isGameOver()) {
         if (gameCopy.isCheckmate()) {
            setPuzzleStatus('failed');
            setStatusMessage('You were checkmated!');
         } else {
            setPuzzleStatus('failed');
            setStatusMessage('Stalemate / Draw.');
         }
      }
    }
  };

  const handleHint = () => {
    if (puzzleStatus !== 'solving' || currentPuzzleIndex >= puzzles.length) return;
    const currentPuzzle = puzzles[currentPuzzleIndex];
    setSelectedSquare(currentPuzzle.hintSquare as ChessSquare);
  };

  // Helper to format seconds to MM:SS
  const formatTime = (seconds: number) => {
    return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
  };

  // --- RENDER SELECTION MENU ---
  if (viewMode === 'list') {
    if (loading) {
      return (
        <Layout currentView={currentView} onNavigate={onNavigate}>
          <main className="flex-1 overflow-y-auto p-4 lg:p-8 w-full">
            <div className="max-w-7xl mx-auto flex flex-col gap-8 animate-fade-in">
              <div className="flex justify-center items-center h-64">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1152d4] mx-auto mb-4"></div>
                  <p className="text-slate-500 dark:text-slate-400">Loading puzzles...</p>
                </div>
              </div>
            </div>
          </main>
        </Layout>
      );
    }

    if (error) {
      return (
        <Layout currentView={currentView} onNavigate={onNavigate}>
          <main className="flex-1 overflow-y-auto p-4 lg:p-8 w-full">
            <div className="max-w-7xl mx-auto flex flex-col gap-8 animate-fade-in">
              <div className="flex justify-center items-center h-64">
                <div className="text-center">
                  <div className="text-red-500 text-5xl mb-4">⚠️</div>
                  <p className="text-slate-500 dark:text-slate-400 mb-4">{error}</p>
                  <button 
                    onClick={loadPuzzles}
                    className="px-6 py-2 bg-[#1152d4] hover:bg-blue-600 text-white font-bold rounded-lg transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          </main>
        </Layout>
      );
    }

    const featuredPuzzle = dailyPuzzle || (puzzles.length > 0 ? puzzles[0] : null); 

    return (
        <Layout currentView={currentView} onNavigate={onNavigate}>
            <main className="flex-1 overflow-y-auto p-4 lg:p-8 w-full">
                <div className="max-w-7xl mx-auto flex flex-col gap-8 animate-fade-in">
                    
                    {/* Header */}
                    <div className="flex justify-between items-end">
                        <div>
                            <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">Puzzle Arena</h1>
                            <p className="text-slate-500 dark:text-[#9da6b9] mt-2 text-base">Sharpen your tactical skills with these curated challenges.</p>
                        </div>
                        <div className="hidden sm:flex bg-white dark:bg-[#1e232e] p-1 rounded-lg border border-slate-200 dark:border-slate-800">
                            <span className="px-3 py-1 bg-[#1152d4] text-white text-xs font-bold rounded">All</span>
                            <span className="px-3 py-1 text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs font-bold transition-colors cursor-pointer">Daily</span>
                            <span className="px-3 py-1 text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs font-bold transition-colors cursor-pointer">Themes</span>
                        </div>
                    </div>

                    {/* Featured Puzzle Hero */}
                    {featuredPuzzle && (
                        <div className="relative rounded-2xl overflow-hidden bg-[#1e232e] border border-slate-800 shadow-2xl group cursor-pointer" onClick={() => {
                            if (dailyPuzzle) {
                                // Find daily puzzle in the list or add it
                                const dailyIndex = puzzles.findIndex(p => p.puzzleId === dailyPuzzle.puzzleId);
                                if (dailyIndex >= 0) {
                                    handleSelectPuzzle(dailyIndex);
                                } else {
                                    // Add daily puzzle to list and select it
                                    setPuzzles(prev => [dailyPuzzle, ...prev]);
                                    handleSelectPuzzle(0);
                                }
                            } else {
                                handleSelectPuzzle(0);
                            }
                        }}>
                            <div className="absolute inset-0 bg-cover bg-center opacity-60 group-hover:opacity-70 transition-opacity duration-500 scale-105 group-hover:scale-100" style={{ backgroundImage: `url(${featuredPuzzle.image})` }}></div>
                            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent"></div>
                            
                            <div className="relative z-10 p-8 md:p-12 flex flex-col justify-center items-start h-full min-h-[300px]">
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-bold uppercase tracking-wider mb-4 border border-yellow-500/30 backdrop-blur-sm">
                                    <span className="material-symbols-outlined text-sm">star</span> {dailyPuzzle ? 'Daily Featured' : 'Featured'}
                                </span>
                                <h2 className="text-3xl md:text-5xl font-black text-white mb-2 max-w-xl leading-tight">{featuredPuzzle.title}</h2>
                                <p className="text-slate-300 text-lg mb-6 max-w-lg">{featuredPuzzle.description}</p>
                                
                                <div className="flex items-center gap-6">
                                    <button className="px-8 py-4 bg-[#1152d4] hover:bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-900/30 transition-all flex items-center gap-3 active:scale-95">
                                        <span className="material-symbols-outlined text-2xl">play_circle</span>
                                        Play Now
                                    </button>
                                    <div className="flex flex-col">
                                        <span className="text-xs text-slate-400 uppercase font-bold">Difficulty</span>
                                        <span className="text-yellow-400 font-bold">{featuredPuzzle.difficulty}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs text-slate-400 uppercase font-bold">Rating</span>
                                        <span className="text-white font-bold">{featuredPuzzle.rating}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Puzzle Grid */}
                    <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                            <span className="material-symbols-outlined text-[#1152d4]">grid_view</span>
                            Challenge Collection
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {puzzles.map((puzzle, index) => (
                                <div 
                                    key={puzzle.id} 
                                    onClick={() => handleSelectPuzzle(index)}
                                    className="group bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-[#1152d4] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
                                >
                                    <div className="relative h-48 overflow-hidden bg-slate-800">
                                        <div 
                                            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110 opacity-80 group-hover:opacity-100" 
                                            style={{ backgroundImage: `url(${puzzle.image})` }}
                                        ></div>
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#1e232e] to-transparent opacity-90"></div>
                                        
                                        <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-md border border-white/10 ${
                                                puzzle.difficulty === 'Beginner' ? 'bg-green-500/80' :
                                                puzzle.difficulty === 'Intermediate' ? 'bg-yellow-500/80' :
                                                puzzle.difficulty === 'Advanced' ? 'bg-orange-500/80' : 'bg-red-500/80'
                                            }`}>
                                                {puzzle.difficulty}
                                            </span>
                                            <span className="text-white font-mono font-bold text-xs bg-black/50 px-2 py-1 rounded backdrop-blur-md">
                                                {puzzle.rating}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-5 flex-1 flex flex-col">
                                        <div className="flex items-start justify-between mb-2">
                                            <h4 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-[#1152d4] transition-colors">{puzzle.title}</h4>
                                            {dailyPuzzle && puzzle.puzzleId === dailyPuzzle.puzzleId && <span className="material-symbols-outlined text-yellow-500 text-sm">star</span>}
                                        </div>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">{puzzle.description}</p>
                                        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center">
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">White to move</span>
                                            <span className="material-symbols-outlined text-slate-400 group-hover:translate-x-1 transition-transform">arrow_forward</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </Layout>
    );
  }

  // --- RENDER PLAYING VIEW ---
  if (currentPuzzleIndex >= puzzles.length) {
    return (
      <Layout currentView={currentView} onNavigate={onNavigate}>
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-slate-500 dark:text-slate-400 mb-4">Puzzle not found</p>
            <button 
              onClick={handleBackToMenu}
              className="px-6 py-2 bg-[#1152d4] hover:bg-blue-600 text-white font-bold rounded-lg transition-colors"
            >
              Back to Puzzles
            </button>
          </div>
        </main>
      </Layout>
    );
  }

  const currentPuzzle = puzzles[currentPuzzleIndex];

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="flex-1 flex flex-col md:flex-row h-full overflow-hidden animate-fade-in">
        {/* Center Column: The Chess Board */}
        <div className="flex-1 bg-[#0f1115] relative flex items-center justify-center p-4 lg:p-10 overflow-auto">
          
          {/* Back Button (Floating) */}
          <button 
            onClick={handleBackToMenu}
            className="absolute top-4 left-4 z-20 flex items-center gap-2 px-4 py-2 bg-[#111318]/80 hover:bg-[#282e39] text-white rounded-full backdrop-blur-md border border-white/10 transition-colors shadow-lg"
          >
            <span className="material-symbols-outlined text-lg">arrow_back</span>
            <span className="text-sm font-bold">Puzzles</span>
          </button>

          {/* Player Info (Top - Opponent/Computer) */}
          <div className="absolute top-4 right-4 lg:right-auto lg:left-32 flex items-center gap-3 z-10 bg-[#111318]/80 p-2 pr-4 rounded-full backdrop-blur-sm border border-white/5">
            <div className="w-10 h-10 rounded-full bg-slate-700 overflow-hidden border-2 border-slate-600">
              <img alt="Opponent Avatar" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBdAsNBaGaNbpNDE8_3p5x1xJeMK-zz-ltSuYOfHQDeyUCjHXrLpsMsNJ3nYTdqjAC94Z7zkl0t9h2E3gQA0HiW9c3mPOEuNsOVaTCM106UeSleMZg92WqiiH1YMCtfDIWYEwKGwxrbRW4j52G0k-C7F-xudl7jWbNE6Ast1txTBiBVW1XxGZv62ap6DWMpZQr4_Cu9Y9iOeg76odjcE93kahM4P1177c6kH996q7UPsOx0E_5adIhgNymimdk847OFV8ZEwemy2pTt"/>
            </div>
            <div>
              <p className="text-white text-sm font-bold">Puzzle Engine</p>
              <p className="text-slate-400 text-xs">Rating: {currentPuzzle.rating}</p>
            </div>
          </div>
          
          {/* The Board Container */}
          <div className="relative aspect-square h-full max-h-[80vh] w-full max-w-[80vh] shadow-2xl rounded-lg overflow-hidden ring-8 ring-[#282e39]">
            <ChessBoard 
              game={game}
              boardId={userPreferences.boardId}
              pieceId={userPreferences.pieceId}
              selectedSquare={selectedSquare}
              optionSquares={optionSquares}
              lastMoveSquares={lastMoveSquares}
              onSquareClick={handleSquareClick}
            />

            {/* Game Effects Overlay */}
            <GameEffects 
              game={game}
              lastMove={lastMoveForEffects}
              userPreferences={userPreferences}
              boardId={userPreferences.boardId}
              pieceId={userPreferences.pieceId}
              orientation="white"
            />

            {/* Puzzle Feedback Overlay */}
            {puzzleStatus !== 'solving' && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-[4px]">
                    <div className={`p-8 rounded-2xl shadow-2xl border flex flex-col items-center gap-6 animate-fade-in-up max-w-sm w-full ${puzzleStatus === 'success' ? 'bg-[#1e232e] border-green-500/50' : 'bg-[#1e232e] border-red-500/50'}`}>
                        <div className={`size-20 rounded-full flex items-center justify-center shadow-lg ${puzzleStatus === 'success' ? 'bg-green-500 text-white shadow-green-500/20' : 'bg-red-500 text-white shadow-red-500/20'}`}>
                            <span className="material-symbols-outlined text-5xl">
                                {puzzleStatus === 'success' ? 'emoji_events' : 'sentiment_dissatisfied'}
                            </span>
                        </div>
                        <div className="text-center">
                            <h3 className="text-2xl font-black text-white mb-2">
                                {puzzleStatus === 'success' ? 'Victory!' : 'Not Quite'}
                            </h3>
                            <p className="text-slate-400 text-sm leading-relaxed">
                                {statusMessage}
                            </p>
                            {puzzleStatus === 'success' && (
                                <p className="text-green-400 font-bold mt-2 font-mono">Time: {formatTime(timer)}</p>
                            )}
                        </div>
                        <div className="flex flex-col w-full gap-3">
                            {puzzleStatus === 'failed' && (
                                <button 
                                    onClick={handleResetPuzzle}
                                    className="w-full py-3 bg-white hover:bg-slate-200 text-slate-900 font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                                >
                                    <span className="material-symbols-outlined">replay</span> Try Again
                                </button>
                            )}
                            {puzzleStatus === 'success' && (
                                <>
                                    {currentPuzzleIndex < puzzles.length - 1 ? (
                                        <button 
                                            onClick={handleNextPuzzle}
                                            className="w-full py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl shadow-lg shadow-green-900/20 transition-all flex items-center justify-center gap-2"
                                        >
                                            Next Puzzle <span className="material-symbols-outlined">arrow_forward</span>
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={handleBackToMenu}
                                            className="w-full py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl shadow-lg transition-all"
                                        >
                                            All Completed! Back to Menu
                                        </button>
                                    )}
                                    <button onClick={handleResetPuzzle} className="w-full py-3 bg-[#282e39] hover:bg-[#343b48] text-white font-bold rounded-xl transition-colors">
                                        Replay
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
          </div>
          
          {/* Player Info (Bottom - You) */}
          <div className="absolute bottom-4 right-4 lg:right-auto lg:left-32 flex items-center gap-3 z-10 bg-[#111318]/80 p-2 pr-4 rounded-full backdrop-blur-sm border border-white/5">
            <div className="w-10 h-10 rounded-full bg-primary overflow-hidden border-2 border-primary">
              <img alt="User Avatar" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDorOUKXgv26M1Iy1O7aZyMUaFwFEl_TESkntc13R1cROD5lo9UE5LGeqp311T0O-FnT9tmd9Apa37mb3fmQeOaBs3Y2_a1xlWRpbPTzEFSjs4Znh_g_MIP7XJyJEG7Ttd15lLcdido-57MhX-U0JwXWis2eH27kC1D8reroAhaZVXGRPu8NBmSsRj5HajiOZ3nmFzxJiqUqQ_kZkZaTgyPlmm3fzXWvHCV-jwrvvBNsE2uw1YUochgMuGs58UsZ97AJwaDlOnYhcF_"/>
            </div>
            <div>
              <p className="text-white text-sm font-bold">You</p>
              <p className="text-slate-400 text-xs">Rating: 1450</p>
            </div>
          </div>
        </div>

        {/* Right Column: Controls & Stats */}
        <aside className="w-full md:w-[400px] xl:w-[450px] bg-[#111318] border-l border-slate-800 flex flex-col h-full overflow-hidden">
          {/* Puzzle Header */}
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-start justify-between mb-4">
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center px-2 py-1 rounded bg-green-500/10 text-green-500 text-[10px] font-bold uppercase tracking-wider w-fit border border-green-500/20">
                    Puzzle #{currentPuzzle.puzzleId}
                </span>
                <h2 className="text-white text-2xl font-black leading-tight tracking-tight">{currentPuzzle.title}</h2>
              </div>
              <div className="flex flex-col items-end">
                <span className={`text-xs font-bold px-2 py-1 rounded ${
                    currentPuzzle.difficulty === 'Beginner' ? 'bg-green-500/20 text-green-500' :
                    currentPuzzle.difficulty === 'Intermediate' ? 'bg-yellow-500/20 text-yellow-500' :
                    currentPuzzle.difficulty === 'Advanced' ? 'bg-orange-500/20 text-orange-500' :
                    'bg-red-500/20 text-red-500'
                }`}>
                    {currentPuzzle.difficulty}
                </span>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#1e232e] border border-slate-700/50 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-lg shrink-0">
                <span className="text-slate-900 text-xl font-bold">♔</span>
              </div>
              <div>
                <p className="text-white font-bold text-sm">White to move</p>
                <p className="text-slate-400 text-xs">{currentPuzzle.description}</p>
              </div>
            </div>
          </div>

          {/* Scrollable Middle Section: Puzzle List / Leaderboard */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
            
            {/* Timer */}
            <div className="flex items-center justify-between bg-[#1c212b] p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 text-sm font-medium">Time Elapsed</span>
                <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-slate-500 text-lg">timer</span>
                    <span className={`font-mono text-lg font-bold ${timer > 60 ? 'text-red-500' : 'text-white'}`}>
                        {formatTime(timer)}
                    </span>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-[#1e232e] p-1 rounded-lg border border-slate-800">
                <button 
                    onClick={() => setActiveTab('puzzles')}
                    className={`flex-1 py-2 text-xs font-bold rounded uppercase tracking-wider transition-colors ${activeTab === 'puzzles' ? 'bg-[#1152d4] text-white shadow' : 'text-slate-500 hover:text-white hover:bg-slate-700'}`}
                >
                    Puzzles
                </button>
                <button 
                    onClick={() => setActiveTab('leaderboard')}
                    className={`flex-1 py-2 text-xs font-bold rounded uppercase tracking-wider transition-colors ${activeTab === 'leaderboard' ? 'bg-[#1152d4] text-white shadow' : 'text-slate-500 hover:text-white hover:bg-slate-700'}`}
                >
                    Rankings
                </button>
            </div>

            {activeTab === 'puzzles' ? (
                /* Puzzle List - Small Version for context */
                <div className="flex flex-col gap-3 animate-fade-in">
                  <h3 className="text-white text-sm font-bold uppercase tracking-wider opacity-80">Up Next</h3>
                  <div className="flex flex-col gap-2">
                    {puzzles.map((p, index) => (
                        <button 
                            key={p.id}
                            onClick={() => handleSelectPuzzle(index)}
                            className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                                currentPuzzleIndex === index 
                                ? 'bg-[#1152d4]/10 border-[#1152d4] ring-1 ring-[#1152d4]/50' 
                                : 'bg-[#1c212b] border-slate-800 hover:border-slate-600'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <span className={`text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full ${currentPuzzleIndex === index ? 'bg-[#1152d4] text-white' : 'bg-slate-700 text-slate-400'}`}>
                                    {index + 1}
                                </span>
                                <div className="text-left">
                                    <p className={`text-sm font-bold ${currentPuzzleIndex === index ? 'text-white' : 'text-slate-400'}`}>{p.title}</p>
                                    <p className="text-[10px] text-slate-500">{p.difficulty}</p>
                                </div>
                            </div>
                            {currentPuzzleIndex === index && <span className="material-symbols-outlined text-[#1152d4] text-lg">play_circle</span>}
                        </button>
                    ))}
                  </div>
                </div>
            ) : (
                /* Leaderboard Table */
                <div className="flex flex-col gap-3 animate-fade-in">
                    <h3 className="text-white text-sm font-bold uppercase tracking-wider opacity-80">Fastest Solvers</h3>
                    <div className="bg-[#1c212b] rounded-lg border border-slate-800 overflow-hidden">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-[#252b36] text-slate-400 text-xs uppercase">
                                <tr>
                                    <th className="px-4 py-2 font-medium w-12 text-center">#</th>
                                    <th className="px-4 py-2 font-medium">Player</th>
                                    <th className="px-4 py-2 font-medium text-right">Time</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {leaderboard.map((entry, i) => (
                                    <tr key={i} className={`${entry.rank <= 3 ? 'bg-[#1152d4]/10' : 'hover:bg-slate-800/50'} transition-colors`}>
                                        <td className="px-4 py-3 text-center">
                                            {i === 0 ? <span className="material-symbols-outlined text-yellow-500 text-lg">emoji_events</span> :
                                             i === 1 ? <span className="material-symbols-outlined text-gray-400 text-lg">emoji_events</span> :
                                             i === 2 ? <span className="material-symbols-outlined text-orange-700 text-lg">emoji_events</span> :
                                             <span className="text-slate-500 font-mono font-bold">{i + 1}</span>}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Avatar 
                                                  src={entry.user?.avatar || "https://lh3.googleusercontent.com/aida-public/AB6AXuDorOUKXgv26M1Iy1O7aZyMUaFwFEl_TESkntc13R1cROD5lo9UE5LGeqp311T0O-FnT9tmd9Apa37mb3fmQeOaBs3Y2_a1xlWRpbPTzEFSjs4Znh_g_MIP7XJyJEG7Ttd15lLcdido-57MhX-U0JwXWis2eH27kC1D8reroAhaZVXGRPu8NBmSsRj5HajiOZ3nmFzxJiqUqQ_kZkZaTgyPlmm3fzXWvHCV-jwrvvBNsE2uw1YUochgMuGs58UsZ97AJwaDlOnYhcF_"} 
                                                  name={entry.user?.username || "User"} 
                                                  size="sm"
                                                  className="w-6 h-6"
                                                />
                                                <span className={`font-bold ${entry.rank <= 3 ? 'text-[#1152d4]' : 'text-slate-300'}`}>
                                                    {entry.user?.username || 'Anonymous'} {entry.rank === 1 && '(You)'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-white font-bold">
                                            {formatTime(entry.time)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

          </div>

          {/* Footer Buttons */}
          <div className="p-6 border-t border-slate-800 bg-[#151921]">
            {/* Engine Difficulty Setting */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Engine Difficulty
              </label>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500">Easy</span>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={engineSkillLevel}
                  onChange={(e) => setEngineSkillLevel(parseInt(e.target.value))}
                  className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
                  style={{
                    background: `linear-gradient(to right, #1152d4 0%, #1152d4 ${(engineSkillLevel / 20) * 100}%, #374151 ${(engineSkillLevel / 20) * 100}%, #374151 100%)`
                  }}
                />
                <span className="text-xs text-slate-500">Hard</span>
                <span className="text-xs font-mono text-white bg-slate-700 px-2 py-1 rounded min-w-[3rem] text-center">
                  {engineSkillLevel}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {engineSkillLevel <= 5 ? 'Beginner friendly' : 
                 engineSkillLevel <= 10 ? 'Intermediate challenge' :
                 engineSkillLevel <= 15 ? 'Advanced difficulty' : 'Master level'}
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-3">
              <button 
                onClick={handleHint}
                disabled={puzzleStatus !== 'solving'}
                className="flex items-center justify-center gap-2 h-10 rounded-lg bg-[#282e39] hover:bg-[#343b48] text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-lg">lightbulb</span>
                Hint
              </button>
              <button 
                onClick={() => {
                   // Mock Analysis link
                   onNavigate('analysis');
                }}
                className="flex items-center justify-center gap-2 h-10 rounded-lg bg-[#282e39] hover:bg-[#343b48] text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-lg">search</span>
                Analyze
              </button>
            </div>
            <button 
                onClick={() => handleResetPuzzle()}
                className="w-full h-12 rounded-lg bg-primary hover:bg-blue-600 text-white text-base font-bold shadow-lg shadow-blue-900/20 transition-all active:scale-[0.98]"
            >
              Reset Current Puzzle
            </button>
          </div>
        </aside>
      </main>
    </Layout>
  );
};

export default PuzzlesPage;
