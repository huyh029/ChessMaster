
import React, { useState } from 'react';
import { Chess } from 'chess.js';
import Layout from './Layout';
import { UserPreferences } from '../App';
import ChessBoard from './ChessBoard';
import EffectPreview from './EffectPreview';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface SettingsPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
  userPreferences: UserPreferences;
  onUpdatePreferences: (newPrefs: UserPreferences) => void;
  shopData: any;
  userCoins: number;
  onPurchase: (category: string, itemId: string, price: number, subCategory?: string) => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ 
  onNavigate, 
  currentView, 
  userPreferences, 
  onUpdatePreferences, 
  shopData, 
  userCoins, 
  onPurchase 
}) => {
  const [activeTab, setActiveTab] = useState('interface');
  const [previewItem, setPreviewItem] = useState<{ item: any, category: string, subCategory?: string } | null>(null);

  // Handle Purchase or Select
  const handleItemAction = (category: 'boards' | 'pieces' | 'effects', item: any, subCategory?: string, action: 'select' | 'buy' = 'select') => {
    // 1. If Owned -> Select/Equip
    if (item.owned) {
      if (action === 'buy') return; // Owned items cannot be bought again
      
      if (category === 'boards') {
        onUpdatePreferences({ ...userPreferences, boardId: item.id });
      } else if (category === 'pieces') {
        onUpdatePreferences({ ...userPreferences, pieceId: item.id });
      } else if (category === 'effects' && subCategory) {
        onUpdatePreferences({ 
          ...userPreferences, 
          effects: { ...userPreferences.effects, [subCategory]: item.id } 
        });
      }
      return;
    }

    // 2. If Not Owned -> Buy Logic
    if (action === 'buy') {
      if (userCoins >= item.price) {
        // Execute purchase immediately (Confirmation is implied by clicking 'Buy' in the modal)
        onPurchase(category, item.id, item.price, subCategory);

        // Auto Equip after purchase
        if (category === 'boards') {
          onUpdatePreferences({ ...userPreferences, boardId: item.id });
        } else if (category === 'pieces') {
          onUpdatePreferences({ ...userPreferences, pieceId: item.id });
        } else if (category === 'effects' && subCategory) {
          onUpdatePreferences({ 
            ...userPreferences, 
            effects: { ...userPreferences.effects, [subCategory]: item.id } 
          });
        }
      } else {
        alert(`Not enough coins! You need ${item.price - userCoins} more.`);
      }
    }
  };

  const openPreview = (item: any, category: string, subCategory?: string) => {
    setPreviewItem({ item, category, subCategory });
  };

  // Helper component for Shop Item Card
  const ShopItemCard = ({ item, isSelected, onClick, onDemo, type = 'box' }: any) => {
    // If owned, clicking selects it. If not owned, clicking opens the preview/buy modal.
    const handleClick = item.owned ? onClick : onDemo;

    return (
      <div 
        onClick={handleClick}
        className={`relative group rounded-xl border-2 transition-all overflow-hidden flex flex-col cursor-pointer
          ${isSelected ? 'border-[#1152d4] ring-2 ring-[#1152d4]/30 bg-[#1152d4]/5' : 'border-[#282e39] bg-[#181b21] hover:border-slate-500'}
        `}
      >
        {/* Preview Area */}
        <div className={`w-full flex items-center justify-center bg-[#101622] relative overflow-hidden ${type === 'box' ? 'aspect-square' : 'h-24'}`}>
          {item.type === 'color' && <div className={`w-full h-full ${item.image}`}></div>}
          {item.type === 'img' && <div className="w-full h-full bg-cover bg-center transition-transform duration-500 group-hover:scale-110" style={{ backgroundImage: `url(${item.image})` }}></div>}
          {item.icon && <span className={`material-symbols-outlined text-4xl ${isSelected ? 'text-[#1152d4]' : 'text-slate-400 group-hover:text-white'}`} style={{ fontVariationSettings: item.id === 'pixel' ? "'wght' 700" : "'wght' 400" }}>{item.icon}</span>}
          
          {/* Locked Overlay */}
          {!item.owned && (
            <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center backdrop-blur-[1px] transition-colors gap-2 group-hover:bg-black/70">
              <span className="material-symbols-outlined text-white/50 text-3xl">lock</span>
              <div className="px-3 py-1 bg-white/10 rounded-full text-xs font-bold text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">visibility</span> View
              </div>
            </div>
          )}
          
          {/* Selected Checkmark */}
          {isSelected && (
            <div className="absolute top-2 right-2 bg-[#1152d4] text-white rounded-full p-0.5 shadow-lg">
              <span className="material-symbols-outlined text-[16px] font-bold">check</span>
            </div>
          )}
        </div>

        {/* Info Area */}
        <div className="p-3 flex flex-col gap-1">
          <span className={`text-sm font-bold truncate ${isSelected ? 'text-white' : 'text-slate-300'}`}>{item.name}</span>
          <div className="flex justify-between items-center">
            {item.owned ? (
              <span className="text-[10px] uppercase font-bold text-green-500">Owned</span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-bold text-yellow-500">
                <span className="material-symbols-outlined text-[14px]">monetization_on</span> {item.price}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
        <div className="flex flex-col gap-6 md:gap-8">
          
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            {/* Settings Nav */}
            <nav className="w-full lg:w-64 flex-shrink-0 sticky top-4 z-10">
              <div className="bg-[#181b21] rounded-xl border border-[#282e39] overflow-hidden p-2 flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible no-scrollbar">
                <button 
                  onClick={() => setActiveTab('general')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors whitespace-nowrap w-full text-left ${activeTab === 'general' ? 'bg-[#1152d4]/10 text-[#1152d4]' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                >
                  <span className="material-symbols-outlined">manage_accounts</span>
                  Account & General
                </button>
                <button 
                  onClick={() => setActiveTab('interface')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors whitespace-nowrap w-full text-left ${activeTab === 'interface' ? 'bg-[#1152d4]/10 text-[#1152d4]' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                >
                  <span className="material-symbols-outlined">storefront</span>
                  Interface & Shop
                </button>
                <button 
                  onClick={() => setActiveTab('sound')}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors whitespace-nowrap w-full text-left ${activeTab === 'sound' ? 'bg-[#1152d4]/10 text-[#1152d4]' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                >
                  <span className="material-symbols-outlined">volume_up</span>
                  Sound
                </button>
              </div>
            </nav>

            <div className="flex-1 space-y-8 w-full">
              {/* TAB 2: INTERFACE & SHOP */}
              {activeTab === 'interface' && (
                <div className="space-y-8 animate-fade-in">
                  
                  {/* Coins Display */}
                  <div className="flex justify-end">
                    <div className="bg-[#181b21] border border-[#282e39] rounded-full px-4 py-2 flex items-center gap-2 shadow-lg shadow-black/20">
                        <span className="text-slate-400 text-sm font-medium">Balance:</span>
                        <span className="text-yellow-500 font-bold flex items-center gap-1">
                            <span className="material-symbols-outlined text-[18px]">monetization_on</span>
                            {userCoins}
                        </span>
                    </div>
                  </div>

                  {/* Boards Shop */}
                  <section className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
                    <div className="flex justify-between items-end mb-6">
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#1152d4]">grid_view</span> Board Themes
                      </h2>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider hidden sm:block">Select to Equip or Buy</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {shopData.boards.map((item: any) => (
                        <ShopItemCard 
                          key={item.id} 
                          item={item} 
                          isSelected={userPreferences.boardId === item.id} 
                          onClick={() => handleItemAction('boards', item)} 
                          onDemo={() => openPreview(item, 'boards')}
                        />
                      ))}
                    </div>
                  </section>

                  {/* Pieces Shop */}
                  <section className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
                    <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#1152d4]">extension</span> Piece Sets
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {shopData.pieces.map((item: any) => (
                        <ShopItemCard 
                          key={item.id} 
                          item={item} 
                          isSelected={userPreferences.pieceId === item.id} 
                          onClick={() => handleItemAction('pieces', item)}
                          onDemo={() => openPreview(item, 'pieces')}
                          type="rect"
                        />
                      ))}
                    </div>
                  </section>

                  {/* Effects Shop (Grouped) */}
                  <section className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
                    <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                      <span className="material-symbols-outlined text-[#1152d4]">auto_awesome</span> Visual Effects
                    </h2>
                    
                    <div className="space-y-6">
                      {/* Capture Effects */}
                      <div>
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Capture Animations</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {shopData.effects.capture.map((item: any) => (
                            <ShopItemCard 
                                key={item.id} 
                                item={item} 
                                isSelected={userPreferences.effects.capture === item.id} 
                                onClick={() => handleItemAction('effects', item, 'capture')}
                                onDemo={() => openPreview(item, 'effects', 'capture')}
                                type="rect" 
                            />
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[#282e39]"></div>

                      {/* Move Effects */}
                      <div>
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Move & Trace</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {shopData.effects.move.map((item: any) => (
                            <ShopItemCard 
                                key={item.id} 
                                item={item} 
                                isSelected={userPreferences.effects.move === item.id} 
                                onClick={() => handleItemAction('effects', item, 'move')}
                                onDemo={() => openPreview(item, 'effects', 'move')} 
                                type="rect" 
                            />
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[#282e39]"></div>

                      {/* Finishers */}
                      <div>
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Checkmate / Finisher</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {shopData.effects.finish.map((item: any) => (
                            <ShopItemCard 
                                key={item.id} 
                                item={item} 
                                isSelected={userPreferences.effects.finish === item.id} 
                                onClick={() => handleItemAction('effects', item, 'finish')}
                                onDemo={() => openPreview(item, 'effects', 'finish')} 
                                type="rect" 
                            />
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[#282e39]"></div>

                      {/* Promotion Effects */}
                      <div>
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Pawn Promotion</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {shopData.effects.promotion.map((item: any) => (
                            <ShopItemCard 
                                key={item.id} 
                                item={item} 
                                isSelected={userPreferences.effects.promotion === item.id} 
                                onClick={() => handleItemAction('effects', item, 'promotion')}
                                onDemo={() => openPreview(item, 'effects', 'promotion')} 
                                showDemo={true}
                                type="rect" 
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              )}
              
              {activeTab === 'general' && (
                <div className="bg-[#181b21] rounded-xl border border-[#282e39] p-6 text-slate-400">
                    <h2 className="text-xl font-bold text-white mb-4">Account Settings</h2>
                    <p>Profile management options coming soon.</p>
                </div>
              )}
              
              {activeTab === 'sound' && (
                <div className="bg-[#181b21] rounded-xl border border-[#282e39] p-6 text-slate-400">
                    <h2 className="text-xl font-bold text-white mb-4">Sound Settings</h2>
                    <p>Volume controls coming soon.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Preview & Buy Modal */}
        {previewItem && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in" onClick={() => setPreviewItem(null)}>
                <div 
                    className="bg-[#181b21] border border-[#282e39] rounded-xl p-6 w-full max-w-lg relative flex flex-col gap-4 shadow-2xl animate-scale-in"
                    onClick={(e) => e.stopPropagation()} // Prevent closing when clicking content
                >
                    <button 
                        onClick={() => setPreviewItem(null)}
                        className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
                    >
                        <span className="material-symbols-outlined">close</span>
                    </button>
                    
                    <div className="text-center">
                        <h3 className="text-2xl font-bold text-white">{previewItem.item.name}</h3>
                        <p className="text-slate-400 text-sm">
                          {previewItem.category === 'effects' 
                            ? 'Watch the live effect demonstration' 
                            : 'Preview how it looks in game'
                          }
                        </p>
                    </div>

                    <div className="aspect-square w-full max-w-md mx-auto relative rounded-lg overflow-hidden border-4 border-[#282e39] shadow-lg">
                        {previewItem.category === 'effects' ? (
                          <EffectPreview 
                            effectType={previewItem.subCategory as 'capture' | 'move' | 'finish' | 'promotion'}
                            effectId={previewItem.item.id}
                            boardId={userPreferences.boardId}
                            pieceId={userPreferences.pieceId}
                          />
                        ) : (
                          <ChessBoard 
                            game={new Chess()} // Static game for preview
                            boardId={previewItem.category === 'boards' ? previewItem.item.id : userPreferences.boardId}
                            pieceId={previewItem.category === 'pieces' ? previewItem.item.id : userPreferences.pieceId}
                            selectedSquare={null}
                            optionSquares={[]}
                            lastMoveSquares={[]}
                            onSquareClick={() => {}}
                          />
                        )}
                    </div>

                    <div className="flex flex-col gap-3 mt-2">
                        <div className="flex justify-between items-center bg-[#101622] p-3 rounded-lg border border-[#282e39]">
                            <span className="text-slate-400 text-sm font-medium">Price</span>
                            <div className="flex items-center gap-1 text-yellow-500 font-bold">
                                <span className="material-symbols-outlined text-[18px]">monetization_on</span>
                                <span className="text-lg">{previewItem.item.price}</span>
                            </div>
                        </div>
                        
                        <button 
                            onClick={() => {
                                handleItemAction(
                                    previewItem.category as any, 
                                    previewItem.item, 
                                    previewItem.subCategory,
                                    'buy'
                                );
                                setPreviewItem(null);
                            }}
                            disabled={userCoins < previewItem.item.price}
                            className={`
                                w-full py-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2
                                ${userCoins >= previewItem.item.price 
                                    ? 'bg-[#1152d4] hover:bg-blue-600 text-white shadow-lg shadow-blue-900/20 active:scale-[0.98]' 
                                    : 'bg-slate-700 text-slate-400 cursor-not-allowed'}
                            `}
                        >
                            {userCoins >= previewItem.item.price ? (
                                <>
                                    <span className="material-symbols-outlined">shopping_cart</span>
                                    Buy Now
                                </>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined">lock</span>
                                    Not Enough Coins
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        )}
      </main>
    </Layout>
  );
};

export default SettingsPage;
