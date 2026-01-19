
import React, { useState } from 'react';
import Header from './components/Header';
import LoginForm from './components/LoginForm';
import SupportCard from './components/SupportCard';
import GameHome from './components/GameHome';
import ActiveGame from './components/ActiveGame';
import UserProfile from './components/UserProfile';
import SettingsPage from './components/SettingsPage';
import LeaderboardPage from './components/LeaderboardPage';
import MatchHistoryPage from './components/MatchHistoryPage';
import NotificationsPage from './components/NotificationsPage';
import NewMatchPage from './components/NewMatchPage';
import AnalysisPage from './components/AnalysisPage';
import LearnPage from './components/LearnPage';
import PuzzlesPage from './components/PuzzlesPage';
import BroadcastPage from './components/BroadcastPage';
import WatchPage from './components/WatchPage';
import ChatWidget from './components/ChatWidget';
import { UserProvider } from './contexts/UserContext';
import type { AuthResult } from './utils/api';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

// Global User Settings Interface
export interface UserPreferences {
  boardId: string;
  pieceId: string;
  effects: {
    capture: string;
    move: string;
    finish: string;
    promotion: string;
  };
}

// Initial Shop Data moved to App level for persistence
const INITIAL_SHOP_DATA = {
  boards: [
    { id: 'wood', name: 'Classic Wood', price: 0, owned: true, image: 'bg-[#b58863]', type: 'color' },
    { id: 'green', name: 'Tournament Green', price: 0, owned: true, image: 'bg-[#769656]', type: 'color' },
    { id: 'midnight', name: 'Midnight Blue', price: 0, owned: true, image: 'bg-[#2e3745]', type: 'color' },
    { id: 'neon', name: 'Cyber Neon', price: 500, owned: false, image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2670&auto=format&fit=crop', type: 'img' },
    { id: 'glass', name: 'Crystal Glass', price: 1200, owned: false, image: 'https://images.unsplash.com/photo-1516541196182-6bdb0516ed27?q=80&w=2574&auto=format&fit=crop', type: 'img' },
    { id: 'lava', name: 'Molten Lava', price: 2500, owned: false, image: 'https://images.unsplash.com/photo-1476158085676-e67f57ed9ed7?q=80&w=2672&auto=format&fit=crop', type: 'img' },
  ],
  pieces: [
    { id: 'standard', name: 'Standard', price: 0, owned: true, icon: 'chess' },
    { id: 'diagram', name: 'Classic Print', price: 200, owned: false, icon: 'menu_book' },
    { id: 'pixel', name: '8-Bit Pixel', price: 300, owned: false, icon: 'grid_4x4' },
    { id: 'minimal', name: 'Minimalist', price: 800, owned: false, icon: 'circle' },
    { id: 'medieval', name: 'Medieval 3D', price: 1500, owned: false, icon: 'castle' },
    { id: 'fantasy', name: 'Fantasy RPG', price: 1800, owned: false, icon: 'shield' },
    { id: 'neon_set', name: 'Neon Glow', price: 2000, owned: false, icon: 'lightbulb' },
    { id: 'space', name: 'Cosmic', price: 2200, owned: false, icon: 'rocket_launch' },
  ],
  effects: {
    capture: [
      { id: 'none', name: 'None', price: 0, owned: true, icon: 'close' },
      { id: 'shatter', name: 'Glass Shatter', price: 400, owned: true, icon: 'blur_on' },
      { id: 'explosion', name: 'Explosion', price: 800, owned: false, icon: 'local_fire_department' },
      { id: 'void', name: 'Void Suck', price: 1500, owned: false, icon: 'tornado' },
    ],
    move: [
      { id: 'classic', name: 'Classic Pop', price: 0, owned: true, icon: 'music_note' },
      { id: 'slide', name: 'Smooth Slide', price: 200, owned: false, icon: 'linear_scale' },
      { id: 'flame', name: 'Flame Trail', price: 1000, owned: false, icon: 'whatshot' },
    ],
    finish: [
      { id: 'basic', name: 'Basic Banner', price: 0, owned: true, icon: 'flag' },
      { id: 'confetti', name: 'Golden Confetti', price: 500, owned: false, icon: 'celebration' },
      { id: 'gloom', name: 'Doom Screen', price: 2000, owned: false, icon: 'skull' },
    ],
    promotion: [
      { id: 'none', name: 'None', price: 0, owned: true, icon: 'close' },
      { id: 'royal', name: 'Royal Crown', price: 600, owned: false, icon: 'crown' },
      { id: 'divine', name: 'Divine Light', price: 1200, owned: false, icon: 'light_mode' },
      { id: 'transform', name: 'Magic Transform', price: 1800, owned: false, icon: 'auto_fix_high' },
    ]
  }
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('login');
  
  // User Preferences State
  const [userPreferences, setUserPreferences] = useState<UserPreferences>({
    boardId: 'wood',
    pieceId: 'standard',
    effects: {
      capture: 'none',
      move: 'classic',
      finish: 'basic',
      promotion: 'none'
    }
  });

  // Shop & Economy State
  const [shopData, setShopData] = useState(INITIAL_SHOP_DATA);
  const [userCoins, setUserCoins] = useState(2450);

  // Callback to handle successful login from the form
  const handleLoginSuccess = (_auth: AuthResult) => {
    setCurrentView('game');
  };

  const handleNavigate = (view: ViewState) => {
    setCurrentView(view);
  };

  const handlePurchase = (category: string, itemId: string, price: number, subCategory?: string) => {
    // Safety check
    if (userCoins < price) return;

    // Deduct coins
    setUserCoins(prev => prev - price);
    
    // Update inventory using a clean deep copy to ensure React detects the change
    setShopData(prev => {
      // Create a deep copy of the shop data
      const newData = JSON.parse(JSON.stringify(prev));
      
      if (category === 'effects' && subCategory) {
          const effectList = newData.effects[subCategory];
          const itemIndex = effectList.findIndex((i: any) => i.id === itemId);
          if (itemIndex !== -1) {
              effectList[itemIndex].owned = true;
          }
      } else if (category === 'boards' || category === 'pieces') {
          // @ts-ignore
          const list = newData[category];
          const itemIndex = list.findIndex((i: any) => i.id === itemId);
          if (itemIndex !== -1) {
              list[itemIndex].owned = true;
          }
      }
      return newData;
    });
  };

  // Render Prop helpers
  const commonProps = {
    onNavigate: handleNavigate,
    currentView: currentView
  };

  // Wrap authenticated views with UserProvider
  if (currentView !== 'login') {
    return (
      <UserProvider>
        {currentView === 'game' && <GameHome {...commonProps} userPreferences={userPreferences} />}
        {currentView === 'active-game' && <ActiveGame {...commonProps} userPreferences={userPreferences} />}
        {currentView === 'profile' && <UserProfile {...commonProps} />}
        {currentView === 'settings' && (
          <SettingsPage 
            {...commonProps} 
            userPreferences={userPreferences} 
            onUpdatePreferences={setUserPreferences}
            shopData={shopData}
            userCoins={userCoins}
            onPurchase={handlePurchase}
          />
        )}
        {currentView === 'leaderboard' && <LeaderboardPage {...commonProps} />}
        {currentView === 'match-history' && <MatchHistoryPage {...commonProps} />}
        {currentView === 'notifications' && <NotificationsPage {...commonProps} />}
        {currentView === 'new-match' && <NewMatchPage {...commonProps} />}
        {currentView === 'analysis' && <AnalysisPage {...commonProps} />}
        {currentView === 'learn' && <LearnPage {...commonProps} />}
        {currentView === 'puzzles' && <PuzzlesPage {...commonProps} userPreferences={userPreferences} />}
        {currentView === 'broadcast' && <BroadcastPage {...commonProps} />}
        {currentView === 'watch' && <WatchPage {...commonProps} />}
        
        {/* Chat Widget - Available on all authenticated pages */}
        <ChatWidget onNavigate={handleNavigate} />
      </UserProvider>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-background-dark text-white selection:bg-primary/30">
      {/* Background Decoration */}
      <div className="absolute inset-0 z-0">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-20 transform scale-105 transition-transform duration-[20s] ease-in-out hover:scale-110"
          style={{ 
            backgroundImage: "url('https://images.unsplash.com/photo-1586165368502-1bad197a6461?q=80&w=2658&auto=format&fit=crop')" 
          }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background-dark/95 via-background-dark/80 to-background-dark pointer-events-none" />
        
        {/* Animated ambient glow - Floating & Pulsing */}
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none animate-pulse-slow" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] pointer-events-none animate-float" />
        <div className="absolute top-[40%] left-[20%] w-[300px] h-[300px] bg-primary/5 rounded-full blur-[80px] pointer-events-none animate-float-delayed" />
      </div>

      {/* Navigation */}
      <Header />

      {/* Main Content */}
      <main className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="layout-content-container flex flex-col max-w-[480px] w-full gap-6">
          <LoginForm onLoginSuccess={handleLoginSuccess} />
          <div className="animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            <SupportCard />
          </div>
        </div>
      </main>
      
      {/* Footer copyright */}
      <footer className="relative z-10 w-full py-4 text-center animate-fade-in" style={{ animationDelay: '500ms' }}>
        <p className="text-text-muted/60 text-xs">© 2024 Chess Master. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default App;
