
import React, { useEffect, useState } from 'react';
import Avatar from './Avatar';
import { useUser } from '../contexts/UserContext';
import { notificationApi } from '../utils/api';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface LayoutProps {
  children: React.ReactNode;
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, onNavigate }) => {
  const { user, loading } = useUser();
  const [unreadCount, setUnreadCount] = useState(0);

  // Load unread notification count
  useEffect(() => {
    const loadUnreadCount = async () => {
      const authToken = localStorage.getItem("authToken");
      if (!authToken) return;
      
      try {
        const result = await notificationApi.getUnreadCount(authToken);
        setUnreadCount(result.unreadCount);
      } catch (err) {
        console.error('Failed to load unread count:', err);
      }
    };

    loadUnreadCount();
    
    // Refresh unread count every 30 seconds
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [user]);

  // Navigation Items Configuration
  const navItems = [
    { id: 'game', label: 'Home', icon: 'home' },
    { id: 'new-match', label: 'Play', icon: 'swords' },
    { id: 'puzzles', label: 'Puzzles', icon: 'extension' },
    { id: 'learn', label: 'Learn', icon: 'school' },
    { id: 'watch', label: 'Watch', icon: 'tv' },
    { id: 'broadcast', label: 'Studio', icon: 'podium' },
    { id: 'leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications' },
    { id: 'profile', label: 'Profile', icon: 'person' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  return (
    <div className="bg-[#f6f6f8] dark:bg-[#101622] text-slate-900 dark:text-white font-display overflow-hidden h-screen flex w-full">
      {/* SIDEBAR (Desktop) */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111318] h-full shrink-0 z-20">
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 cursor-pointer" onClick={() => onNavigate('game')}>
          <div className="size-8 rounded bg-[#1152d4] flex items-center justify-center text-white shrink-0">
            <span className="material-symbols-outlined">chess</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">ChessMaster</h1>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto no-scrollbar">
          {navItems.map((item) => {
             const isActive = currentView === item.id;
             return (
               <button
                 key={item.id}
                 onClick={() => onNavigate(item.id as ViewState)}
                 className={`flex w-full items-center gap-3 px-3 py-2.5 rounded-lg transition-colors group text-left relative ${
                   isActive 
                     ? 'bg-[#1152d4]/10 text-[#1152d4] dark:bg-[#1152d4]/20 dark:text-white font-semibold' 
                     : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white font-medium'
                 }`}
               >
                 <span className={`material-symbols-outlined ${isActive ? 'fill-1' : ''}`}>{item.icon}</span>
                 <span className="text-sm">{item.label}</span>
                 {item.id === 'notifications' && unreadCount > 0 && (
                   <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] text-center leading-none">
                     {unreadCount > 99 ? '99+' : unreadCount}
                   </span>
                 )}
               </button>
             );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
           <div 
             onClick={() => onNavigate('profile')}
             className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/50 rounded-lg transition-colors"
           >
             <Avatar 
               src={user?.avatar} 
               name={user?.name || "User"} 
               size="sm"
               className="size-9 shrink-0 border border-slate-200 dark:border-slate-700"
             />
             <div className="overflow-hidden">
               <p className="text-sm font-medium truncate text-slate-900 dark:text-white">
                 {loading ? "Loading..." : user?.name || "Guest"}
               </p>
               <p className="text-xs text-green-500 flex items-center gap-1">
                 <span className="inline-block size-1.5 rounded-full bg-green-500"></span> Online
               </p>
             </div>
           </div>
        </div>
      </aside>

      {/* MOBILE HEADER & CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col h-full overflow-hidden w-full relative bg-[#f6f6f8] dark:bg-[#101622]">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111318] px-4 py-3 sticky top-0 z-30 shrink-0">
           <div className="flex items-center gap-3">
             <button className="text-slate-500 dark:text-slate-400">
               <span className="material-symbols-outlined">menu</span>
             </button>
             <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('game')}>
                <span className="material-symbols-outlined text-[#1152d4] text-2xl">chess</span>
                <span className="font-bold text-slate-900 dark:text-white">ChessMaster</span>
             </div>
           </div>
           <div onClick={() => onNavigate('profile')}>
             <Avatar 
               src={user?.avatar} 
               name={user?.name || "User"} 
               size="sm"
               className="size-8 border border-slate-200 dark:border-slate-700 cursor-pointer"
             />
           </div>
        </header>

        {/* Page Content */}
        {children}
      </div>
    </div>
  );
};

export default Layout;
