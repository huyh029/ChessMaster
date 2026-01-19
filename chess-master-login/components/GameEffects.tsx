import React, { useState, useEffect } from 'react';
import { Chess, Square as ChessSquare, Move } from 'chess.js';
import ChessPiece from './ChessPiece';
import { UserPreferences } from '../App';

interface GameEffectsProps {
  game: Chess;
  lastMove: Move | null;
  userPreferences: UserPreferences;
  boardId: string;
  pieceId: string;
  orientation?: 'white' | 'black';
  fastMode?: boolean; // For online games to reduce delay
}

const GameEffects: React.FC<GameEffectsProps> = ({ 
  game, 
  lastMove, 
  userPreferences, 
  boardId, 
  pieceId,
  orientation = 'white',
  fastMode = false
}) => {
  const [showEffect, setShowEffect] = useState(false);
  const [movingPiece, setMovingPiece] = useState<{from: string, to: string, piece: any, progress: number} | null>(null);
  const [effectType, setEffectType] = useState<'capture' | 'move' | 'finish' | 'promotion' | null>(null);
  const [lastProcessedMove, setLastProcessedMove] = useState<string | null>(null);

  // Helper function to convert square to board position based on orientation
  const squareToPosition = (square: string) => {
    const file = square.charCodeAt(0) - 'a'.charCodeAt(0); // 0-7
    const rank = parseInt(square[1]) - 1; // 0-7
    
    if (orientation === 'black') {
      // For black orientation, flip both file and rank
      return {
        x: (7 - file) * 12.5, // Flip file: a->h, h->a
        y: rank * 12.5 // Flip rank: 1->8, 8->1
      };
    } else {
      // For white orientation (default)
      return {
        x: file * 12.5, // a=0%, b=12.5%, ..., h=87.5%
        y: (7 - rank) * 12.5 // 8=0%, 7=12.5%, ..., 1=87.5%
      };
    }
  };

  // Effect trigger when lastMove changes
  useEffect(() => {
    if (!lastMove) return;

    // Create unique move identifier to prevent duplicate effects
    const moveId = `${lastMove.from}-${lastMove.to}-${lastMove.san}`;
    if (moveId === lastProcessedMove) return; // Skip if already processed
    
    setLastProcessedMove(moveId);

    // Determine effect type
    let currentEffectType: 'capture' | 'move' | 'finish' | 'promotion' | null = null;
    
    // Check for game finish
    if (game.isGameOver()) {
      currentEffectType = 'finish';
    }
    // Check for promotion
    else if (lastMove.promotion) {
      currentEffectType = 'promotion';
    }
    // Check for capture
    else if (lastMove.captured) {
      currentEffectType = 'capture';
    }
    // Regular move
    else {
      currentEffectType = 'move';
    }

    setEffectType(currentEffectType);

    // For capture and promotion effects, show piece movement first
    if (currentEffectType === 'capture' || currentEffectType === 'promotion') {
      // Start moving piece animation
      setMovingPiece({
        from: lastMove.from,
        to: lastMove.to,
        piece: { type: lastMove.piece, color: lastMove.color },
        progress: 0
      });

      // Animate piece movement - faster for online games
      const moveDuration = fastMode ? 200 : 400; // Reduced from 400ms to 200ms for online
      const frameInterval = fastMode ? 20 : 40; // Higher FPS for smoother fast animation
      const progressStep = frameInterval / moveDuration; // Calculate step size
      
      let progress = 0;
      const moveInterval = setInterval(() => {
        progress += progressStep;
        if (progress >= 1) {
          progress = 1;
          clearInterval(moveInterval);
          
          // Show effect after piece reaches destination
          setTimeout(() => {
            setShowEffect(true);
            // For promotion, transform the piece
            if (currentEffectType === 'promotion' && lastMove.promotion) {
              setMovingPiece(prev => prev ? {
                ...prev,
                piece: { type: lastMove.promotion, color: lastMove.color }
              } : null);
            }
            
            // Hide effect after duration - shorter for fast mode
            setTimeout(() => {
              setShowEffect(false);
              setMovingPiece(null);
              setEffectType(null);
            }, fastMode ? 800 : 1500); // Reduced duration for online
          }, fastMode ? 25 : 50); // Faster transition
        } else {
          setMovingPiece(prev => prev ? { ...prev, progress } : null);
        }
      }, frameInterval);
    } else {
      // For move and finish effects, show immediately
      setShowEffect(true);
      const effectDuration = currentEffectType === 'finish' ? 3000 : (fastMode ? 400 : 800);
      setTimeout(() => {
        setShowEffect(false);
        setEffectType(null);
      }, effectDuration);
    }
  }, [lastMove, game]);

  const renderEffect = () => {
    if (!showEffect || !lastMove || !effectType) return null;

    return (
      <div className="absolute inset-0 pointer-events-none z-20 rounded-lg overflow-hidden">
        {/* Capture Effects */}
        {effectType === 'capture' && (
          <>
            {userPreferences.effects.capture === 'shatter' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Impact rings */}
                  <div className="absolute inset-0 border-4 border-blue-400 animate-ping opacity-60"></div>
                  <div className="absolute inset-2 border-2 border-blue-300 animate-ping animation-delay-200"></div>
                  
                  {/* Glass shards */}
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-1 h-4 bg-blue-300 animate-bounce opacity-70"
                      style={{
                        left: `${40 + Math.cos(i * 45 * Math.PI / 180) * 30}%`,
                        top: `${40 + Math.sin(i * 45 * Math.PI / 180) * 30}%`,
                        transform: `rotate(${i * 45}deg)`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '0.8s'
                      }}
                    />
                  ))}
                  
                  {/* Center impact */}
                  <div className="absolute inset-6 bg-blue-400 rounded-full animate-ping opacity-80"></div>
                </div>
              </div>
            )}
            
            {userPreferences.effects.capture === 'explosion' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Explosion waves */}
                  <div className="absolute inset-0 bg-gradient-radial from-red-500 via-orange-500 to-transparent animate-ping opacity-80"></div>
                  <div className="absolute inset-2 bg-gradient-radial from-yellow-400 via-orange-400 to-transparent animate-ping animation-delay-100"></div>
                  
                  {/* Explosion debris */}
                  {[...Array(12)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-2 h-2 bg-orange-400 rounded-full animate-ping"
                      style={{
                        left: `${20 + Math.cos(i * 30 * Math.PI / 180) * 50}%`,
                        top: `${20 + Math.sin(i * 30 * Math.PI / 180) * 50}%`,
                        animationDelay: `${i * 0.05}s`,
                        animationDuration: '0.6s'
                      }}
                    />
                  ))}
                  
                  {/* Blast center */}
                  <div className="absolute inset-6 bg-white rounded-full animate-ping opacity-90"></div>
                </div>
              </div>
            )}

            {userPreferences.effects.capture === 'void' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Void portal */}
                  <div className="absolute inset-0 border-4 border-purple-500 rounded-full animate-spin opacity-70"></div>
                  <div className="absolute inset-2 border-3 border-purple-400 rounded-full animate-spin animation-reverse"></div>
                  
                  {/* Void center */}
                  <div className="absolute inset-6 bg-gradient-radial from-purple-900 via-purple-600 to-transparent rounded-full animate-pulse"></div>
                  
                  {/* Sucking particles */}
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-2 h-2 bg-purple-400 rounded-full animate-ping"
                      style={{
                        left: `${60 + Math.cos(i * 45 * Math.PI / 180) * 40}%`,
                        top: `${60 + Math.sin(i * 45 * Math.PI / 180) * 40}%`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '1s',
                        transform: `scale(${1 - i * 0.1})`
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Move Effects */}
        {effectType === 'move' && (
          <>
            {userPreferences.effects.move === 'classic' && (
              <>
                {/* Highlight from square */}
                <div 
                  className="absolute w-[12.5%] h-[12.5%] bg-yellow-300/40 animate-pulse"
                  style={{
                    left: `${squareToPosition(lastMove.from).x}%`,
                    top: `${squareToPosition(lastMove.from).y}%`
                  }}
                />
                {/* Highlight to square */}
                <div 
                  className="absolute w-[12.5%] h-[12.5%] bg-yellow-400/60 animate-pulse"
                  style={{
                    left: `${squareToPosition(lastMove.to).x}%`,
                    top: `${squareToPosition(lastMove.to).y}%`
                  }}
                />
              </>
            )}

            {userPreferences.effects.move === 'slide' && (
              <>
                {/* Glowing destination */}
                <div 
                  className="absolute w-[12.5%] h-[12.5%] bg-green-400/30 animate-ping"
                  style={{
                    left: `${squareToPosition(lastMove.to).x}%`,
                    top: `${squareToPosition(lastMove.to).y}%`
                  }}
                />
                {/* Trail effect */}
                <div 
                  className="absolute w-[12.5%] h-[12.5%] bg-green-300/20 animate-pulse"
                  style={{
                    left: `${squareToPosition(lastMove.from).x}%`,
                    top: `${squareToPosition(lastMove.from).y}%`
                  }}
                />
              </>
            )}
            
            {userPreferences.effects.move === 'flame' && (
              <>
                {/* Flame trail particles */}
                {[...Array(5)].map((_, i) => {
                  const progress = i / 4;
                  const fromPos = squareToPosition(lastMove.from);
                  const toPos = squareToPosition(lastMove.to);
                  const x = fromPos.x + (toPos.x - fromPos.x) * progress;
                  const y = fromPos.y + (toPos.y - fromPos.y) * progress;
                  
                  return (
                    <div
                      key={i}
                      className="absolute w-3 h-3 bg-gradient-radial from-orange-500 to-red-600 rounded-full animate-flame-flicker opacity-80"
                      style={{
                        left: `${x + 5}%`,
                        top: `${y + 5}%`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '0.6s'
                      }}
                    />
                  );
                })}
                {/* Destination glow */}
                <div 
                  className="absolute w-[12.5%] h-[12.5%] bg-gradient-radial from-orange-500/40 to-transparent animate-pulse"
                  style={{
                    left: `${squareToPosition(lastMove.to).x}%`,
                    top: `${squareToPosition(lastMove.to).y}%`
                  }}
                />
              </>
            )}
          </>
        )}

        {/* Promotion Effects */}
        {effectType === 'promotion' && (
          <>
            {userPreferences.effects.promotion === 'royal' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Golden crown effect */}
                  <div className="absolute inset-0 bg-gradient-radial from-yellow-400/60 via-yellow-300/40 to-transparent animate-ping"></div>
                  <div className="absolute inset-2 bg-gradient-radial from-yellow-300/80 via-yellow-200/60 to-transparent animate-ping animation-delay-100"></div>
                  
                  {/* Crown sparkles */}
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute text-yellow-300 text-lg animate-bounce"
                      style={{
                        left: `${30 + Math.cos(i * 45 * Math.PI / 180) * 35}%`,
                        top: `${30 + Math.sin(i * 45 * Math.PI / 180) * 35}%`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '1s'
                      }}
                    >
                      👑
                    </div>
                  ))}
                  
                  {/* Center glow */}
                  <div className="absolute inset-4 bg-gradient-radial from-yellow-200 via-yellow-400 to-transparent rounded-full animate-pulse opacity-90"></div>
                </div>
              </div>
            )}
            
            {userPreferences.effects.promotion === 'divine' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Divine light beams */}
                  <div className="absolute inset-0 bg-gradient-radial from-white/80 via-blue-200/60 to-transparent animate-pulse"></div>
                  
                  {/* Light rays */}
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-1 h-full bg-gradient-to-t from-transparent via-white to-transparent opacity-80 animate-pulse"
                      style={{
                        left: `${45 + i * 5}%`,
                        transform: `rotate(${i * 45}deg)`,
                        transformOrigin: 'center',
                        animationDelay: `${i * 0.2}s`,
                        animationDuration: '1.5s'
                      }}
                    />
                  ))}
                  
                  {/* Angel wings */}
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={`wing-${i}`}
                      className="absolute text-white text-xl animate-float"
                      style={{
                        left: `${25 + i * 20}%`,
                        top: `${20 + (i % 2) * 40}%`,
                        animationDelay: `${i * 0.3}s`,
                        animationDuration: '2s'
                      }}
                    >
                      🕊️
                    </div>
                  ))}
                  
                  {/* Divine center */}
                  <div className="absolute inset-6 bg-gradient-radial from-white via-blue-100 to-transparent rounded-full animate-ping opacity-95"></div>
                </div>
              </div>
            )}

            {userPreferences.effects.promotion === 'transform' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Transformation energy */}
                  <div className="absolute inset-0 border-4 border-purple-400 rounded-full animate-spin opacity-70"></div>
                  <div className="absolute inset-2 border-3 border-purple-300 rounded-full animate-spin animation-reverse"></div>
                  
                  {/* Energy particles */}
                  {[...Array(12)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-1 h-1 bg-purple-400 rounded-full animate-ping"
                      style={{
                        left: `${50 + Math.cos(i * 30 * Math.PI / 180) * 40}%`,
                        top: `${50 + Math.sin(i * 30 * Math.PI / 180) * 40}%`,
                        animationDelay: `${i * 0.08}s`,
                        animationDuration: '0.6s'
                      }}
                    />
                  ))}
                  
                  {/* Magic sparkles */}
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={`magic-${i}`}
                      className="absolute text-purple-300 text-lg animate-bounce"
                      style={{
                        left: `${30 + i * 15}%`,
                        top: `${25 + (i % 2) * 30}%`,
                        animationDelay: `${i * 0.2}s`,
                        animationDuration: '1s'
                      }}
                    >
                      ✨
                    </div>
                  ))}
                  
                  {/* Transformation center */}
                  <div className="absolute inset-4 bg-gradient-radial from-purple-500/60 via-purple-300/40 to-transparent rounded-full animate-pulse"></div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Finish Effects */}
        {effectType === 'finish' && (
          <>
            {userPreferences.effects.finish === 'basic' && (
              <div className="absolute inset-0 bg-blue-500/20 animate-fade-in flex items-center justify-center">
                <div className="text-white text-4xl font-bold animate-bounce">🏆</div>
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 text-white text-lg font-bold animate-slide-down">
                  Victory!
                </div>
              </div>
            )}
            
            {userPreferences.effects.finish === 'confetti' && (
              <div className="absolute inset-0 overflow-hidden">
                {/* Confetti particles */}
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-3 h-3 animate-bounce"
                    style={{
                      backgroundColor: ['#fbbf24', '#f59e0b', '#d97706', '#92400e', '#10b981', '#059669', '#3b82f6', '#1d4ed8'][i % 8],
                      left: `${Math.random() * 90 + 5}%`,
                      top: `${Math.random() * 80 + 10}%`,
                      animationDelay: `${i * 0.1}s`,
                      animationDuration: `${1 + Math.random()}s`,
                      borderRadius: i % 3 === 0 ? '50%' : i % 3 === 1 ? '0%' : '25%',
                      transform: `rotate(${Math.random() * 360}deg)`
                    }}
                  />
                ))}
                {/* Center celebration */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-yellow-400 text-5xl font-bold animate-bounce">🎉</div>
                </div>
                {/* Victory text */}
                <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 text-yellow-300 text-2xl font-bold animate-pulse">
                  VICTORY!
                </div>
              </div>
            )}

            {userPreferences.effects.finish === 'gloom' && (
              <div className="absolute inset-0 bg-gray-900/90 animate-pulse flex items-center justify-center">
                {/* Dark overlay with red glow */}
                <div className="absolute inset-0 bg-gradient-radial from-red-900/40 to-transparent animate-ping"></div>
                {/* Center skull */}
                <div className="text-red-500 text-5xl font-bold animate-pulse">💀</div>
                {/* Defeat text */}
                <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 text-red-400 text-2xl font-bold animate-fade-in">
                  DEFEAT
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <>
      {renderEffect()}
      
      {/* Moving Piece Animation for Capture and Promotion */}
      {movingPiece && (
        <div 
          className="absolute w-[12.5%] h-[12.5%] z-20 transition-all duration-75 ease-linear"
          style={{
            left: `${squareToPosition(movingPiece.from).x + (squareToPosition(movingPiece.to).x - squareToPosition(movingPiece.from).x) * movingPiece.progress}%`,
            top: `${squareToPosition(movingPiece.from).y + (squareToPosition(movingPiece.to).y - squareToPosition(movingPiece.from).y) * movingPiece.progress}%`,
          }}
        >
          <div className="relative w-full h-full flex items-center justify-center">
            <ChessPiece 
              type={movingPiece.piece.type}
              color={movingPiece.piece.color}
              setId={pieceId}
              size="large"
            />
            {/* Glow effect around moving piece */}
            <div className="absolute inset-0 bg-yellow-400/30 rounded-full animate-pulse"></div>
          </div>
        </div>
      )}
    </>
  );
};

export default GameEffects;