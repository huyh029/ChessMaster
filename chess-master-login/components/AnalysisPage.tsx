
import React, { useEffect, useMemo, useState } from 'react';
import { Chess, Move } from 'chess.js';
import Layout from './Layout';
import Avatar from './Avatar';
import { matchApi, type MatchAnalysis } from '../utils/api';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface AnalysisPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

const AnalysisPage: React.FC<AnalysisPageProps> = ({ onNavigate, currentView }) => {
  // Initialize with a specific position for demo purposes or standard start
  const [game, setGame] = useState(new Chess());
  const [analysis, setAnalysis] = useState<MatchAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [sanMoves, setSanMoves] = useState<Array<{ moveNumber: number; color: string; san: string }>>([]);
  const [rawMoves, setRawMoves] = useState<any[]>([]);
  
  // Replay controls
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [replayGame, setReplayGame] = useState(new Chess());
  const [boardFlipped, setBoardFlipped] = useState(false);

  // Add error boundary
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error('AnalysisPage Error:', event.error);
      setError(`Runtime error: ${event.error?.message || 'Unknown error'}`);
    };
    
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);



  const toSquare = (pos?: { row: number; col: number }) => {
    if (!pos) return null;
    const file = String.fromCharCode("a".charCodeAt(0) + pos.col);
    const rank = 8 - pos.row;
    if (rank < 1 || rank > 8) return null;
    return `${file}${rank}`;
  };

  const promotionMap: Record<string, Move["promotion"]> = {
    queen: "q",
    rook: "r",
    bishop: "b",
    knight: "n",
  };

  // Format move for display - show from→to format
  const formatMove = (move: any) => {
    // If we have SAN notation, prefer that
    if (move.notation) return move.notation;
    
    const from = toSquare(move.from);
    const to = toSquare(move.to);
    if (!from || !to) return '—';
    
    // Return simple from→to format for consistency with ActiveGame
    return `${from}→${to}`;
  };

  // Get evaluation for a specific move number
  const getEvaluation = (moveNumber: number) => {
    if (!analysis?.moveAnalyses) return null;
    
    const moveAnalysis = analysis.moveAnalyses.find(ma => ma.moveNumber === moveNumber);
    if (!moveAnalysis?.engine?.score) return null;
    
    const score = moveAnalysis.engine.score;
    if (score.type === 'mate') {
      return `#${score.value}`;
    } else if (score.type === 'cp') {
      const evaluation = score.value / 100;
      return evaluation > 0 ? `+${evaluation.toFixed(1)}` : evaluation.toFixed(1);
    }
    
    return null;
  };

  // Get evaluation color (green for positive, red for negative)
  const getEvalColor = (moveNumber: number) => {
    if (!analysis?.moveAnalyses) return 'text-slate-500';
    
    const moveAnalysis = analysis.moveAnalyses.find(ma => ma.moveNumber === moveNumber);
    if (!moveAnalysis?.engine?.score) return 'text-slate-500';
    
    const score = moveAnalysis.engine.score;
    if (score.type === 'mate') {
      return score.value > 0 ? 'text-green-600' : 'text-red-600';
    } else if (score.type === 'cp') {
      if (score.value > 100) return 'text-green-600';
      if (score.value < -100) return 'text-red-600';
      return 'text-slate-600';
    }
    
    return 'text-slate-500';
  };

  useEffect(() => {
    const stored = localStorage.getItem("analysisBatchId");
    setBatchId(stored || null);
  }, []);

  useEffect(() => {
    const fetchAnalysis = async () => {
      if (!batchId) return;
      const token = localStorage.getItem("authToken");
      setLoading(true);
      setError(null);
      try {
        // Always prioritize analysis API since it has evaluation data
        const res = await matchApi.analyzeMatch(batchId, token);
        setAnalysis(res.analysis || null);
        
        if (res.analysis?.moves && Array.isArray(res.analysis.moves)) {
          // Clean and process moves to remove duplicates and ensure proper ordering
          const cleanedMoves = cleanAndSortMoves(res.analysis.moves);
          setRawMoves(cleanedMoves);
          
          // Try to build SAN notation for better display
          buildFromMoves(cleanedMoves);
        } else {
          // Fallback to match detail API if analysis doesn't have moves
          try {
            const detail = await matchApi.getMatch(batchId, token);
            const fallbackMoves = (detail as any)?.batch?.moves;
            if (fallbackMoves && Array.isArray(fallbackMoves)) {
              const cleanedMoves = cleanAndSortMoves(fallbackMoves);
              setRawMoves(cleanedMoves);
              buildFromMoves(cleanedMoves);
            }
          } catch (getErr: any) {
            // Ignore fallback errors
          }
        }
      } catch (err: any) {
        setError(err?.message || "Không thể tải phân tích trận đấu.");
        setAnalysis(null);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalysis();
  }, [batchId]);

  // Clean and sort moves to remove duplicates and ensure proper ordering
  const cleanAndSortMoves = (moves: any[]) => {
    if (!moves || !Array.isArray(moves)) return [];
    
    // Remove duplicates based on timestamp and position
    const uniqueMoves = moves.filter((move, index, arr) => {
      return arr.findIndex(m => 
        m.timestamp === move.timestamp && 
        m.from?.row === move.from?.row && 
        m.from?.col === move.from?.col &&
        m.to?.row === move.to?.row && 
        m.to?.col === move.to?.col
      ) === index;
    });
    
    // Sort by timestamp to get chronological order
    const sortedMoves = uniqueMoves.sort((a, b) => {
      const aTime = new Date(a.timestamp || 0).getTime();
      const bTime = new Date(b.timestamp || 0).getTime();
      return aTime - bTime;
    });
    
    // Reassign sequential move numbers
    return sortedMoves.map((move, index) => ({
      ...move,
      moveNumber: index + 1,
      color: index % 2 === 0 ? 'white' : 'black' // Alternate colors starting with white
    }));
  };

  const buildFromMoves = (moves?: any[]) => {
    if (!moves || moves.length === 0) {
      return false;
    }
    
    try {
      const replay = new Chess();
      const sanList: Array<{ moveNumber: number; color: string; san: string }> = [];
      let successCount = 0;
      
      // Moves are already cleaned and sorted, so process them in order
      for (let i = 0; i < moves.length; i++) {
        const move = moves[i];
        const from = toSquare(move.from);
        const to = toSquare(move.to);
        
        if (!from || !to) {
          continue;
        }
        
        const promotion = move.promotion ? promotionMap[move.promotion] : undefined;
        
        try {
          const result = replay.move({ from, to, promotion });
          if (result) {
            sanList.push({
              moveNumber: sanList.length + 1,
              color: result.color === "w" ? "white" : "black",
              san: result.san,
            });
            successCount++;
          }
        } catch (moveErr: any) {
          // Ignore move errors
        }
      }
      
      if (sanList.length > 0) {
        setGame(replay);
        setSanMoves(sanList);
        setReplayGame(new Chess()); // Reset replay to starting position
        setCurrentMoveIndex(0);
        return true;
      } else {
        return false;
      }
    } catch (err: any) {
      return false;
    }
  };



  const buildFromPgn = (pgn?: string) => {
    if (!pgn) return false;
    try {
      const next = new Chess();
      // Try different method names for PGN loading
      if ('loadPgn' in next) {
        (next as any).loadPgn(pgn);
      } else if ('load_pgn' in next) {
        (next as any).load_pgn(pgn);
      } else {
        // Fallback: try to parse PGN manually or skip
        return false;
      }
      setGame(next);
      setSanMoves(
        next.history({ verbose: true }).map((m: any, idx: number) => ({
          moveNumber: idx + 1,
          color: m.color === "w" ? "white" : "black",
          san: m.san,
        }))
      );
      setReplayGame(new Chess()); // Reset replay to starting position
      setCurrentMoveIndex(0);
      return true;
    } catch {
      return false;
    }
  };

  // Replay control functions
  const goToMove = (moveIndex: number) => {
    const maxMoves = sanMoves.length > 0 ? sanMoves.length : (analysis?.moves?.length || 0);
    if (moveIndex < 0 || moveIndex > maxMoves) return;
    setCurrentMoveIndex(moveIndex);
  };

  const getTotalMoves = () => rawMoves?.length || 0;

  const goToFirst = () => goToMove(0);
  const goToLast = () => goToMove(getTotalMoves());
  const goToPrevious = () => goToMove(currentMoveIndex - 1);
  const goToNext = () => goToMove(currentMoveIndex + 1);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const flipBoard = () => {
    setBoardFlipped(!boardFlipped);
  };

  // Auto-play effect
  useEffect(() => {
    if (!isPlaying) return;
    
    const totalMoves = getTotalMoves();
    const interval = setInterval(() => {
      if (currentMoveIndex >= totalMoves) {
        setIsPlaying(false);
        return;
      }
      setCurrentMoveIndex(prev => prev + 1);
    }, 1000); // 1 second per move

    return () => clearInterval(interval);
  }, [isPlaying, currentMoveIndex, rawMoves.length]);

  // Update replay game when currentMoveIndex changes
  useEffect(() => {
    const maxMoves = sanMoves.length > 0 ? sanMoves.length : rawMoves.length;
    if (currentMoveIndex < 0 || currentMoveIndex > maxMoves) return;
    
    const newGame = new Chess();
    
    // Use SAN moves if available, otherwise use raw moves
    if (sanMoves.length > 0) {
      for (let i = 0; i < currentMoveIndex; i++) {
        const move = sanMoves[i];
        if (move) {
          try {
            newGame.move(move.san);
          } catch (err) {
            console.warn(`Failed to apply SAN move ${i}: ${move.san}`, err);
            break;
          }
        }
      }
    } else if (rawMoves.length > 0) {
      // Fallback to raw moves
      for (let i = 0; i < currentMoveIndex; i++) {
        const move = rawMoves[i];
        if (move) {
          const from = toSquare(move.from);
          const to = toSquare(move.to);
          if (from && to) {
            try {
              const promotion = move.promotion ? promotionMap[move.promotion] : undefined;
              newGame.move({ from, to, promotion });
            } catch (err) {
              console.warn(`Failed to apply raw move ${i}: ${from}-${to}`, err);
              break;
            }
          }
        }
      }
    }
    
    setReplayGame(newGame);
  }, [currentMoveIndex, sanMoves, rawMoves]);
  
  // Board Generation - use replayGame for current position
  const board = replayGame.board(); 
  const rows = boardFlipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const cols = boardFlipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  // If no batchId, show simple message
  if (!batchId) {
    return (
      <Layout currentView={currentView} onNavigate={onNavigate}>
        <main className="flex-1 flex flex-col items-center justify-center py-6 px-4 md:px-8 lg:px-12">
          <div className="text-center">
            <div className="mb-4">
              <span className="material-symbols-outlined text-6xl text-slate-400">analytics</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Game Analysis</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              Select a match from your history to view detailed analysis.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => onNavigate('match-history')}
                className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
              >
                View Match History
              </button>
              <button 
                onClick={() => onNavigate('game')}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
              >
                Back to Home
              </button>
            </div>
          </div>
        </main>
      </Layout>
    );
  }

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="flex-1 flex flex-col items-center py-6 px-4 md:px-8 lg:px-12 overflow-y-auto">
        <div className="w-full max-w-[1440px] flex flex-col gap-6">
          {/* Breadcrumbs */}
          <div className="flex flex-wrap items-center gap-2 px-1">
            <button onClick={() => onNavigate('game')} className="text-slate-500 dark:text-[#9da6b9] text-sm font-medium hover:text-[#1152d4] transition-colors">Home</button>
            <span className="material-symbols-outlined text-[16px] text-slate-400">chevron_right</span>
            <button onClick={() => onNavigate('match-history')} className="text-slate-500 dark:text-[#9da6b9] text-sm font-medium hover:text-[#1152d4] transition-colors">Archive</button>
            <span className="material-symbols-outlined text-[16px] text-slate-400">chevron_right</span>
            <span className="text-slate-900 dark:text-white text-sm font-medium">
              Batch {batchId}
            </span>
          </div>

          {/* Main Layout Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Board and Players (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              
              {/* Top Player (Black) */}
              <div className="flex items-center justify-between rounded-xl bg-white dark:bg-[#1e232e] p-3 shadow-sm border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <Avatar 
                    src={null} 
                    name={analysis?.summary?.blackPlayer?.name || "Black Player"} 
                    size="md"
                    className="size-12"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {analysis?.summary?.blackPlayer?.name || "Black Player"}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-[#9da6b9]">
                      Playing Black
                      {analysis?.summary?.blackPlayer?.rating && (
                        <span className="ml-2">• Rating: {analysis.summary.blackPlayer.rating}</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Chess Board Container */}
              <div className="relative w-full aspect-square max-w-[700px] mx-auto bg-[#282e39] rounded-lg p-1 shadow-xl flex">
                {/* Eval Bar (Left of board) */}
                <div className="w-4 mr-1 h-full bg-slate-700 rounded-sm overflow-hidden flex flex-col justify-end relative">
                  <div className="bg-white w-full transition-all duration-500 ease-out" style={{ height: '50%' }}></div>
                  {analysis?.engine?.score && (
                    <span className="absolute top-2 left-0 w-full text-center text-[10px] text-white font-bold">
                      {analysis.engine.score.type === 'mate' 
                        ? `#${analysis.engine.score.value}`
                        : analysis.engine.score.value 
                        ? `${analysis.engine.score.value > 0 ? '+' : ''}${(analysis.engine.score.value / 100).toFixed(1)}`
                        : '0.0'
                      }
                    </span>
                  )}
                </div>
                
                {/* 8x8 Grid */}
                <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded overflow-hidden relative">
                   {board.map((row, rowIndex) => 
                    row.map((piece, colIndex) => {
                      const squareId = `${cols[colIndex]}${rows[rowIndex]}`;
                      const isLight = (rowIndex + colIndex) % 2 === 0;
                      
                      return (
                        <div 
                            key={squareId}
                            className={`
                              flex items-center justify-center relative
                              ${isLight ? 'bg-[#f0d9b5]' : 'bg-[#b58863]'}
                            `}
                        >
                          {/* Rank/File Labels */}
                          {colIndex === 0 && (
                            <span className={`absolute top-0.5 left-1 text-[10px] font-bold opacity-50 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{rows[rowIndex]}</span>
                          )}
                          {rowIndex === 7 && (
                            <span className={`absolute bottom-0 right-1 text-[10px] font-bold opacity-50 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{cols[colIndex]}</span>
                          )}

                          {/* Chess Piece */}
                          {piece && (
                            <Piece type={piece.type} color={piece.color} size="large" />
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Bottom Player (White) */}
              <div className="flex items-center justify-between rounded-xl bg-white dark:bg-[#1e232e] p-3 shadow-sm border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <Avatar 
                    src={null} 
                    name={analysis?.summary?.whitePlayer?.name || "White Player"} 
                    size="md"
                    className="size-12"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {analysis?.summary?.whitePlayer?.name || "White Player"}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-[#9da6b9]">
                      Playing White
                      {analysis?.summary?.whitePlayer?.rating && (
                        <span className="ml-2">• Rating: {analysis.summary.whitePlayer.rating}</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Playback Controls */}
              <div className="flex flex-wrap items-center justify-center gap-3 bg-white dark:bg-[#1e232e] p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                <button 
                  aria-label="First Move" 
                  onClick={goToFirst}
                  disabled={currentMoveIndex === 0}
                  className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#282e39] text-slate-600 dark:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined">first_page</span>
                </button>
                <button 
                  aria-label="Previous Move" 
                  onClick={goToPrevious}
                  disabled={currentMoveIndex === 0}
                  className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#282e39] text-slate-600 dark:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
                <button 
                  aria-label="Play/Pause" 
                  onClick={togglePlay}
                  disabled={getTotalMoves() === 0}
                  className="flex h-12 w-16 items-center justify-center rounded-lg bg-[#1152d4] hover:bg-blue-700 text-white shadow-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-3xl">
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <button 
                  aria-label="Next Move" 
                  onClick={goToNext}
                  disabled={currentMoveIndex >= getTotalMoves()}
                  className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#282e39] text-slate-600 dark:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
                <button 
                  aria-label="Last Move" 
                  onClick={goToLast}
                  disabled={currentMoveIndex >= getTotalMoves()}
                  className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#282e39] text-slate-600 dark:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined">last_page</span>
                </button>
                <div className="w-px h-6 bg-slate-300 dark:bg-slate-700 mx-2"></div>
                <button 
                  onClick={flipBoard}
                  className="flex h-10 px-3 gap-2 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#282e39] text-slate-600 dark:text-white transition-colors text-sm font-medium"
                >
                  <span className="material-symbols-outlined text-[20px]">flip_camera_android</span>
                  Flip Board
                </button>
              </div>
              
              {/* Move Progress Indicator */}
              {getTotalMoves() > 0 && (
                <div className="bg-white dark:bg-[#1e232e] p-3 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400 mb-2">
                    <span>Move {currentMoveIndex} of {getTotalMoves()}</span>
                    <span>
                      {currentMoveIndex > 0 
                        ? (sanMoves.length > 0 
                            ? sanMoves[currentMoveIndex - 1]?.san 
                            : `Move ${currentMoveIndex}`)
                        : 'Starting position'
                      }
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div 
                      className="bg-[#1152d4] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${getTotalMoves() > 0 ? (currentMoveIndex / getTotalMoves()) * 100 : 0}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Sidebar (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6 h-full">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e232e] p-4 shadow-sm">
                {loading && <p className="text-sm text-slate-500">Đang tải phân tích...</p>}
                {error && <p className="text-sm text-red-500">{error}</p>}
                {!loading && !error && !analysis && (
                  <p className="text-sm text-slate-500">Chọn trận ở lịch sử để xem phân tích.</p>
                )}
                {!loading && !error && analysis?.pgn && (
                  <div className="flex flex-col gap-2">
                    <h3 className="font-bold text-slate-900 dark:text-white">PGN</h3>
                    <pre className="p-3 rounded bg-slate-100 dark:bg-[#111318] text-xs whitespace-pre-wrap border border-slate-200 dark:border-slate-800">
                      {analysis.pgn}
                    </pre>
                  </div>
                )}


              </div>
              {/* Match Summary Card */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e232e] p-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#1152d4]">analytics</span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Match Summary</h3>
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500 dark:text-[#9da6b9]">Total Moves</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{getTotalMoves()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500 dark:text-[#9da6b9]">Current Move</span>
                    <span className="text-sm font-bold text-[#1152d4]">{currentMoveIndex}</span>
                  </div>
                  {analysis?.summary && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500 dark:text-[#9da6b9]">Result</span>
                        <span className={`text-sm font-bold px-2 py-1 rounded-full text-xs ${
                          analysis.summary.finishedReason === 'timeout_auto' 
                            ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
                            : analysis.summary.winnerId 
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {analysis.summary.finishedReason === 'timeout_auto' ? 'Timeout' : 
                           analysis.summary.winnerId ? 'Checkmate' : 'Draw'}
                        </span>
                      </div>
                      {analysis.summary.timeLimit && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-500 dark:text-[#9da6b9]">Time Control</span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {analysis.summary.timeLimit}+0 
                            <span className="text-xs text-slate-500 ml-1">
                              ({analysis.summary.timeLimit === 1 ? 'Bullet' : 
                                analysis.summary.timeLimit === 3 ? 'Blitz' : 
                                analysis.summary.timeLimit <= 10 ? 'Rapid' : 'Classical'})
                            </span>
                          </span>
                        </div>
                      )}
                    </>
                  )}
                  
                  {/* Current Position Evaluation */}
                  {analysis?.engine && (
                    <div className="mt-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-slate-500 dark:text-[#9da6b9]">Position</span>
                        <span className={`text-sm font-bold ${
                          analysis.engine.score?.value > 100 ? 'text-green-600' :
                          analysis.engine.score?.value < -100 ? 'text-red-600' : 'text-slate-600'
                        }`}>
                          {analysis.engine.score?.type === 'mate' 
                            ? `#${analysis.engine.score.value}`
                            : analysis.engine.score?.value 
                            ? `${analysis.engine.score.value > 0 ? '+' : ''}${(analysis.engine.score.value / 100).toFixed(1)}`
                            : '0.0'
                          }
                        </span>
                      </div>
                      {analysis.engine.bestmove && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Best: <span className="font-mono font-bold">{analysis.engine.bestmove}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Move History */}
              <div className="flex flex-col flex-1 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111318]">
                {/* Tabs */}
                <div className="flex border-b border-slate-200 dark:border-slate-800">
                  <button className="flex-1 px-4 py-3 text-sm font-bold text-[#1152d4] border-b-2 border-[#1152d4] bg-slate-50 dark:bg-[#1e232e]">Moves</button>
                  <button className="flex-1 px-4 py-3 text-sm font-medium text-slate-500 dark:text-[#9da6b9] hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#111318]">Analysis</button>
                  <button className="flex-1 px-4 py-3 text-sm font-medium text-slate-500 dark:text-[#9da6b9] hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#111318]">Chat</button>
                </div>
                {/* Table Wrapper */}
                <div className="flex-1 overflow-y-auto max-h-[400px] lg:max-h-[calc(100vh-450px)]">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-[#1e232e] z-10">
                      <tr>
                        <th className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-[#9da6b9] uppercase w-12">#</th>
                        <th className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-[#9da6b9] uppercase w-1/4">White</th>
                        <th className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-[#9da6b9] uppercase w-1/4">Black</th>
                        <th className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-[#9da6b9] uppercase text-right w-1/4">Eval</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-[#111318]">
                      {(!rawMoves || rawMoves.length === 0) && (
                        <tr>
                          <td className="px-3 py-3 text-sm text-slate-500" colSpan={4}>
                            Chưa có nước đi nào được lưu cho trận này.
                          </td>
                        </tr>
                      )}
                      {rawMoves && rawMoves.length > 0 && (() => {
                        // Use cleaned rawMoves which are already deduplicated and sorted
                        const movesToDisplay = rawMoves;
                        
                        // Group into pairs (white-black alternating)
                        const movePairs = [];
                        for (let i = 0; i < movesToDisplay.length; i += 2) {
                          const whiteMove = movesToDisplay[i];
                          const blackMove = movesToDisplay[i + 1];
                          movePairs.push({ white: whiteMove, black: blackMove });
                        }
                        
                        return movePairs.map((pair, i) => {
                          const { white: whiteMove, black: blackMove } = pair;
                          const moveNumber = i + 1;
                          
                          // Try to get SAN notation if available
                          const whiteSan = sanMoves[i * 2]?.san;
                          const blackSan = sanMoves[i * 2 + 1]?.san;
                          
                          const whiteIndex = i * 2;
                          const blackIndex = i * 2 + 1;
                          const isWhiteActive = currentMoveIndex === whiteIndex + 1;
                          const isBlackActive = currentMoveIndex === blackIndex + 1;
                          
                          // Get evaluations using the cleaned moveNumber
                          const whiteEval = whiteMove ? getEvaluation(whiteMove.moveNumber || moveNumber) : null;
                          const blackEval = blackMove ? getEvaluation(blackMove.moveNumber || moveNumber) : null;
                          const evalColor = blackMove ? getEvalColor(blackMove.moveNumber || moveNumber) : (whiteMove ? getEvalColor(whiteMove.moveNumber || moveNumber) : 'text-slate-500');
                          
                          return (
                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-[#1e232e] transition-colors">
                              <td className="px-3 py-2 text-sm text-slate-400 dark:text-slate-600 font-mono">
                                {moveNumber}.
                              </td>
                              <td 
                                className={`px-3 py-2 text-sm font-medium cursor-pointer transition-colors ${
                                  isWhiteActive 
                                    ? 'bg-[#1152d4] text-white' 
                                    : 'text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                                onClick={() => whiteMove && goToMove(whiteIndex + 1)}
                              >
                                {whiteSan || (whiteMove ? formatMove(whiteMove) : "—")}
                              </td>
                              <td 
                                className={`px-3 py-2 text-sm font-medium cursor-pointer transition-colors ${
                                  isBlackActive 
                                    ? 'bg-[#1152d4] text-white' 
                                    : 'text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                                onClick={() => blackMove && goToMove(blackIndex + 1)}
                              >
                                {blackSan || (blackMove ? formatMove(blackMove) : "—")}
                              </td>
                              <td className={`px-3 py-2 text-sm font-mono text-right font-bold ${evalColor}`}>
                                {blackEval || whiteEval || "—"}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-3">
                <button className="flex items-center justify-center gap-2 rounded-lg h-10 px-4 bg-slate-200 dark:bg-[#282e39] hover:bg-slate-300 dark:hover:bg-[#3b4354] text-slate-900 dark:text-white text-sm font-bold transition-colors">
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  PGN
                </button>
                <button className="flex items-center justify-center gap-2 rounded-lg h-10 px-4 bg-slate-200 dark:bg-[#282e39] hover:bg-slate-300 dark:hover:bg-[#3b4354] text-slate-900 dark:text-white text-sm font-bold transition-colors">
                  <span className="material-symbols-outlined text-[18px]">share</span>
                  Share
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
};

const Piece: React.FC<{ type: string; color: 'w' | 'b'; size?: 'large' }> = ({ type, color, size }) => {
  const colorClass = color === 'w' ? "text-white" : "text-black";
  const sizeClass = size === 'large' ? "text-3xl lg:text-5xl" : "text-2xl";
  
  const iconMap: Record<string, string> = {
      'p': 'chess_pawn',
      'n': 'chess_knight',
      'b': 'chess_bishop',
      'r': 'chess_rook',
      'q': 'chess_queen',
      'k': 'chess_king'
  };

  return (
    <span className={`material-symbols-outlined ${sizeClass} absolute z-10 ${colorClass} fill-current select-none pointer-events-none drop-shadow-lg`}>
      {iconMap[type] || 'help'}
    </span>
  );
};

export default AnalysisPage;
