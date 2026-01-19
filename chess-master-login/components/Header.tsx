
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="relative z-20 flex items-center justify-between border-b border-surface-border/50 px-6 py-4 lg:px-12 backdrop-blur-sm bg-background-dark/30">
      <div className="flex items-center gap-3 text-white cursor-pointer hover:opacity-80 transition-opacity">
        <div className="flex items-center justify-center size-8 text-primary">
          <span className="material-symbols-outlined text-3xl">chess</span>
        </div>
        <h2 className="text-white text-lg font-bold tracking-tight select-none">Chess Master</h2>
      </div>
      
      <div className="flex items-center gap-4 lg:gap-6">
        <nav className="hidden md:flex items-center gap-6">
          <a href="#" className="text-sm font-medium text-text-muted hover:text-white transition-colors">Tournaments</a>
          <a href="#" className="text-sm font-medium text-text-muted hover:text-white transition-colors">Leaderboard</a>
          <a href="#" className="text-sm font-medium text-text-muted hover:text-white transition-colors">Watch</a>
        </nav>
        
        <button className="flex items-center justify-center rounded-full h-9 px-5 bg-surface-border text-white text-sm font-bold hover:bg-white hover:text-background-dark transition-all duration-300 ring-offset-2 ring-offset-background-dark focus:ring-2 focus:ring-white/50 focus:outline-none">
          <span className="truncate">Guest Play</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
