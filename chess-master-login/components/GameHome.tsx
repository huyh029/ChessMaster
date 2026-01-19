
import React from 'react';
import { Chess } from 'chess.js';
import Layout from './Layout';
import ChessBoard from './ChessBoard';
import { UserPreferences } from '../App';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface GameHomeProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
  userPreferences: UserPreferences;
}

const GameHome: React.FC<GameHomeProps> = ({ onNavigate, currentView, userPreferences }) => {
  // Static Game State
  const game = new Chess();

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <div className="flex flex-1 overflow-hidden h-full relative">
        {/* MAIN CONTENT: Static Chess Board Dashboard */}
        <main className="flex-1 flex flex-col items-center justify-center p-4 lg:p-6 relative overflow-y-auto">
          {/* Welcome Header */}
          <div className="mb-6 text-center animate-fade-in-up">
            <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2">Welcome, ChallengerOne</h1>
            <p className="text-slate-500 dark:text-slate-400">Ready for your next match?</p>
          </div>

          <div className="w-full max-w-[560px] flex flex-col gap-3 relative">
            
            {/* Play Overlay Button */}
            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
              <button 
                onClick={() => onNavigate('new-match')}
                className="pointer-events-auto flex items-center gap-3 px-8 py-4 bg-[#1152d4] hover:bg-blue-600 text-white rounded-full font-bold text-xl shadow-2xl shadow-blue-900/40 hover:scale-105 transition-all animate-pulse-slow backdrop-blur-sm"
              >
                <span className="material-symbols-outlined text-3xl">swords</span>
                Play Now
              </button>
            </div>

            {/* Static Board (Visual Model using global preferences) */}
            <div className="opacity-80 hover:opacity-100 transition-opacity duration-500">
              <ChessBoard 
                game={game}
                boardId={userPreferences.boardId}
                pieceId={userPreferences.pieceId}
                selectedSquare={null}
                optionSquares={[]}
                lastMoveSquares={[]}
                onSquareClick={() => {}}
              />
            </div>

            {/* Stats Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white dark:bg-[#1e232e] p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-center shadow-sm">
                <span className="block text-2xl font-bold text-slate-900 dark:text-white">1,240</span>
                <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">Games</span>
              </div>
              <div className="bg-white dark:bg-[#1e232e] p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-center shadow-sm">
                <span className="block text-2xl font-bold text-green-500">600</span>
                <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">Wins</span>
              </div>
               <div className="bg-white dark:bg-[#1e232e] p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-center shadow-sm">
                <span className="block text-2xl font-bold text-[#1152d4]">1500</span>
                <span className="text-xs text-slate-500 uppercase font-bold tracking-wider">Rating</span>
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT SIDEBAR: Dashboard Widgets */}
        <aside className="hidden xl:flex flex-col w-80 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111318] h-full shrink-0 p-4 gap-4 overflow-y-auto">
          {/* Daily Puzzle Widget */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#1e232e] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white">Daily Puzzle</h3>
              <span className="material-symbols-outlined text-yellow-500">extension</span>
            </div>
            <div className="p-4 flex flex-col gap-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">White to move and mate in 2.</p>
              <button 
                onClick={() => onNavigate('puzzles')}
                className="w-full py-2 bg-[#1152d4] text-white rounded-lg font-bold text-sm hover:bg-blue-600 transition-colors"
              >
                Solve Now
              </button>
            </div>
          </div>

          {/* Latest News */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Latest News</h3>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e232e] hover:border-[#1152d4] transition-colors cursor-pointer group" onClick={() => onNavigate('notifications')}>
              <span className="text-xs font-bold text-[#1152d4] mb-1 block">Tournament</span>
              <h4 className="font-bold text-slate-900 dark:text-white mb-1 group-hover:text-[#1152d4] transition-colors">Winter Championship 2024</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Registration is now open for the biggest event of the year.</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e232e] hover:border-[#1152d4] transition-colors cursor-pointer group" onClick={() => onNavigate('learn')}>
               <span className="text-xs font-bold text-green-500 mb-1 block">New Course</span>
               <h4 className="font-bold text-slate-900 dark:text-white mb-1 group-hover:text-[#1152d4] transition-colors">Mastering the Endgame</h4>
               <p className="text-xs text-slate-500 dark:text-slate-400">IM GothamChess breaks down essential pawn structures.</p>
            </div>
          </div>
        </aside>
      </div>
    </Layout>
  );
};

export default GameHome;
