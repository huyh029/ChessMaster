import React, { useState, useEffect } from 'react';
import { Chess } from 'chess.js';
import ChessBoard from './ChessBoard';
import ChessPiece from './ChessPiece';

interface EffectPreviewProps {
  effectType: 'capture' | 'move' | 'finish' | 'promotion';
  effectId: string;
  boardId: string;
  pieceId: string;
  orientation?: 'white' | 'black';
}

const EffectPreview: React.FC<EffectPreviewProps> = ({ 
  effectType, 
  effectId, 
  boardId, 
  pieceId,
  orientation = 'white'
}) => {
  const [game, setGame] = useState(new Chess());
  const [showEffect, setShowEffect] = useState(false);
  const [lastMove, setLastMove] = useState<{from: string, to: string, captured?: boolean} | null>(null);
  const [captureDemo, setCaptureDemo] = useState<{attackerSquare: string, victimSquare: string, step: number} | null>(null);
  const [movingPiece, setMovingPiece] = useState<{from: string, to: string, piece: any, progress: number} | null>(null);

  // Demo moves sequence for move effects
  const demoMoves = [
    'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd6'
  ];

  // Demo promotion scenarios - pawns near promotion squares
  const promotionScenarios = [
    { pawn: 'a7', promotion: 'a8', pawnColor: 'w', promoteTo: 'q' }, // White pawn promotes to queen
    { pawn: 'h7', promotion: 'h8', pawnColor: 'w', promoteTo: 'r' }, // White pawn promotes to rook
    { pawn: 'e2', promotion: 'e1', pawnColor: 'b', promoteTo: 'q' }, // Black pawn promotes to queen
    { pawn: 'c2', promotion: 'c1', pawnColor: 'b', promoteTo: 'n' }, // Black pawn promotes to knight
    { pawn: 'f7', promotion: 'f8', pawnColor: 'w', promoteTo: 'b' }, // White pawn promotes to bishop
  ];

  // Demo capture scenarios - realistic piece movements with actual pieces
  const captureScenarios = [
    { attacker: 'e4', victim: 'd5', attackerPiece: { type: 'p', color: 'w' }, victimPiece: { type: 'p', color: 'b' } },
    { attacker: 'g1', victim: 'f3', attackerPiece: { type: 'n', color: 'w' }, victimPiece: { type: 'p', color: 'b' } },
    { attacker: 'f1', victim: 'c4', attackerPiece: { type: 'b', color: 'w' }, victimPiece: { type: 'n', color: 'b' } },
    { attacker: 'a1', victim: 'a7', attackerPiece: { type: 'r', color: 'w' }, victimPiece: { type: 'p', color: 'b' } },
    { attacker: 'd1', victim: 'h5', attackerPiece: { type: 'q', color: 'w' }, victimPiece: { type: 'b', color: 'b' } },
    { attacker: 'c6', victim: 'd4', attackerPiece: { type: 'n', color: 'b' }, victimPiece: { type: 'p', color: 'w' } },
    { attacker: 'f8', victim: 'b4', attackerPiece: { type: 'b', color: 'b' }, victimPiece: { type: 'n', color: 'w' } },
  ];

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

  useEffect(() => {
    // Different demo logic for each effect type
    if (effectType === 'finish') {
      // For finish effects, show immediately and loop faster
      const interval = setInterval(() => {
        setShowEffect(true);
        setTimeout(() => setShowEffect(false), 2500);
      }, 4000); // Show every 4 seconds

      return () => clearInterval(interval);
    } else if (effectType === 'capture') {
      // For capture effects, show realistic capture scenarios with actual piece movement
      let scenarioIndex = 0;
      
      const interval = setInterval(() => {
        const scenario = captureScenarios[scenarioIndex % captureScenarios.length];
        
        // Step 1: Start piece movement animation
        setCaptureDemo({ 
          attackerSquare: scenario.attacker, 
          victimSquare: scenario.victim, 
          step: 1 
        });
        
        // Start moving piece animation
        setMovingPiece({
          from: scenario.attacker,
          to: scenario.victim,
          piece: scenario.attackerPiece,
          progress: 0
        });
        
        // Animate piece movement over 800ms
        let progress = 0;
        const moveInterval = setInterval(() => {
          progress += 0.05; // 5% per frame, 20 frames = 1000ms
          if (progress >= 1) {
            progress = 1;
            clearInterval(moveInterval);
            
            // Step 2: Piece reaches destination, show capture effect
            setTimeout(() => {
              setLastMove({ from: scenario.attacker, to: scenario.victim, captured: true });
              setShowEffect(true);
              setCaptureDemo({ 
                attackerSquare: scenario.attacker, 
                victimSquare: scenario.victim, 
                step: 2 
              });
              setMovingPiece(null); // Hide moving piece
            }, 100);
          } else {
            setMovingPiece(prev => prev ? { ...prev, progress } : null);
          }
        }, 40); // 25 FPS animation
        
        // Step 3: End effect and reset after capture effect duration
        setTimeout(() => {
          setShowEffect(false);
          setCaptureDemo(null);
          setLastMove(null);
          setMovingPiece(null);
        }, 2200); // Total: 800ms movement + 100ms delay + 1300ms effect
        
        scenarioIndex++;
      }, 4500); // Slightly longer interval to account for animation

      return () => clearInterval(interval);
    } else if (effectType === 'promotion') {
      // For promotion effects, show pawn moving to promotion square then transforming
      let scenarioIndex = 0;
      
      const interval = setInterval(() => {
        const scenario = promotionScenarios[scenarioIndex % promotionScenarios.length];
        
        // Step 1: Start pawn movement to promotion square
        setCaptureDemo({ 
          attackerSquare: scenario.pawn, 
          victimSquare: scenario.promotion, 
          step: 1 
        });
        
        // Start moving pawn animation
        setMovingPiece({
          from: scenario.pawn,
          to: scenario.promotion,
          piece: { type: 'p', color: scenario.pawnColor },
          progress: 0
        });
        
        // Animate pawn movement over 800ms
        let progress = 0;
        const moveInterval = setInterval(() => {
          progress += 0.05; // 5% per frame
          if (progress >= 1) {
            progress = 1;
            clearInterval(moveInterval);
            
            // Step 2: Pawn reaches promotion square, show promotion effect
            setTimeout(() => {
              setLastMove({ from: scenario.pawn, to: scenario.promotion, captured: false });
              setShowEffect(true);
              setCaptureDemo({ 
                attackerSquare: scenario.pawn, 
                victimSquare: scenario.promotion, 
                step: 2 
              });
              // Transform the moving piece to promoted piece
              setMovingPiece({
                from: scenario.promotion,
                to: scenario.promotion,
                piece: { type: scenario.promoteTo, color: scenario.pawnColor },
                progress: 1
              });
            }, 100);
          } else {
            setMovingPiece(prev => prev ? { ...prev, progress } : null);
          }
        }, 40); // 25 FPS animation
        
        // Step 3: End effect and reset after promotion effect duration
        setTimeout(() => {
          setShowEffect(false);
          setCaptureDemo(null);
          setLastMove(null);
          setMovingPiece(null);
        }, 2500); // Total: 800ms movement + 100ms delay + 1600ms effect
        
        scenarioIndex++;
      }, 5000); // Longer interval for promotion

      return () => clearInterval(interval);
    } else {
      // Auto-play demo moves for move effects only
      let currentStep = 0;
      const interval = setInterval(() => {
        const nextStep = (currentStep + 1) % (demoMoves.length + 3); // +3 for longer pause
        
        if (nextStep === 0) {
          // Reset game
          const newGame = new Chess();
          setGame(newGame);
          setShowEffect(false);
          setLastMove(null);
        } else if (nextStep <= demoMoves.length) {
          // Make next move
          const newGame = new Chess(game.fen());
          try {
            const move = newGame.move(demoMoves[nextStep - 1]);
            setGame(newGame);
            
            // Show move effect for any move - track the move
            if (move) {
              setLastMove({ from: move.from, to: move.to });
              setShowEffect(true);
              setTimeout(() => setShowEffect(false), 1000);
            }
          } catch (err) {
            console.warn('Invalid demo move:', demoMoves[nextStep - 1]);
          }
        }
        
        currentStep = nextStep;
      }, 1800); // Slower for better viewing

      return () => clearInterval(interval);
    }
  }, [effectType, effectId]);

  const renderEffect = () => {
    if (!showEffect) return null;

    return (
      <div className="absolute inset-0 pointer-events-none z-20 rounded-lg overflow-hidden">
        {/* Capture Effects - Show when piece is BEING captured (before disappearing) */}
        {effectType === 'capture' && lastMove?.captured && (
          <>
            {effectId === 'shatter' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Impact rings - showing the moment of capture */}
                  <div className="absolute inset-0 border-4 border-blue-400 animate-ping opacity-60"></div>
                  <div className="absolute inset-2 border-2 border-blue-300 animate-ping animation-delay-200"></div>
                  <div className="absolute inset-4 border-1 border-blue-200 animate-ping animation-delay-100"></div>
                  
                  {/* Glass shards - piece breaking apart */}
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
                  
                  {/* Center impact - moment of contact */}
                  <div className="absolute inset-6 bg-blue-400 rounded-full animate-ping opacity-80"></div>
                  
                  {/* Destruction sparkles */}
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={`sparkle-${i}`}
                      className="absolute text-blue-300 text-lg animate-ping"
                      style={{
                        left: `${30 + i * 15}%`,
                        top: `${30 + (i % 2) * 20}%`,
                        animationDelay: `${i * 0.15}s`,
                        animationDuration: '0.6s'
                      }}
                    >
                      ✨
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {effectId === 'explosion' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Explosion waves - piece being destroyed */}
                  <div className="absolute inset-0 bg-gradient-radial from-red-500 via-orange-500 to-transparent animate-ping opacity-80"></div>
                  <div className="absolute inset-2 bg-gradient-radial from-yellow-400 via-orange-400 to-transparent animate-ping animation-delay-100"></div>
                  <div className="absolute inset-4 bg-gradient-radial from-white via-yellow-300 to-transparent animate-ping animation-delay-200"></div>
                  
                  {/* Explosion debris - piece fragments */}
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
                  
                  {/* Fire particles - burning effect */}
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={`fire-${i}`}
                      className="absolute w-3 h-3 bg-gradient-radial from-red-600 to-orange-500 rounded-full animate-flame-flicker"
                      style={{
                        left: `${35 + Math.cos(i * 60 * Math.PI / 180) * 25}%`,
                        top: `${35 + Math.sin(i * 60 * Math.PI / 180) * 25}%`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '0.5s'
                      }}
                    />
                  ))}
                  
                  {/* Blast center - moment of destruction */}
                  <div className="absolute inset-6 bg-white rounded-full animate-ping opacity-90"></div>
                </div>
              </div>
            )}

            {effectId === 'void' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                <div className="relative w-full h-full">
                  {/* Void portal - piece being sucked in */}
                  <div className="absolute inset-0 border-4 border-purple-500 rounded-full animate-spin opacity-70"></div>
                  <div className="absolute inset-2 border-3 border-purple-400 rounded-full animate-spin animation-reverse"></div>
                  <div className="absolute inset-4 border-2 border-purple-300 rounded-full animate-spin animation-delay-100"></div>
                  
                  {/* Void center - where piece disappears */}
                  <div className="absolute inset-6 bg-gradient-radial from-purple-900 via-purple-600 to-transparent rounded-full animate-pulse"></div>
                  
                  {/* Sucking particles - piece being pulled apart */}
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-2 h-2 bg-purple-400 rounded-full animate-ping"
                      style={{
                        left: `${60 + Math.cos(i * 45 * Math.PI / 180) * 40}%`,
                        top: `${60 + Math.sin(i * 45 * Math.PI / 180) * 40}%`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '1s',
                        transform: `scale(${1 - i * 0.1})` // Shrinking toward center
                      }}
                    />
                  ))}
                  
                  {/* Dark energy - absorption effect */}
                  <div className="absolute inset-3 bg-gradient-radial from-black via-purple-800 to-transparent rounded-full animate-pulse opacity-60"></div>
                  
                  {/* Void sparkles - dimensional tears */}
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={`void-sparkle-${i}`}
                      className="absolute text-purple-300 text-sm animate-ping"
                      style={{
                        left: `${25 + i * 20}%`,
                        top: `${25 + (i % 2) * 30}%`,
                        animationDelay: `${i * 0.2}s`,
                        animationDuration: '0.8s'
                      }}
                    >
                      ⭐
                    </div>
                  ))}
                </div>
              </div>
            )}

            {effectId === 'none' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                {/* Simple highlight - piece being captured */}
                <div className="absolute inset-0 bg-red-400/40 animate-pulse border-2 border-red-500"></div>
              </div>
            )}
          </>
        )}

        {/* Move Effects - Focus on piece movement */}
        {effectType === 'move' && lastMove && (
          <>
            {effectId === 'classic' && (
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

            {effectId === 'slide' && (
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
            
            {effectId === 'flame' && (
              <>
                {/* Flame trail particles along the path */}
                {[...Array(5)].map((_, i) => {
                  const progress = i / 4; // 0 to 1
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
        
        {/* Promotion Effects - Show when pawn reaches promotion square */}
        {effectType === 'promotion' && lastMove && showEffect && (
          <>
            {effectId === 'royal' && (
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
                  
                  {/* Royal particles */}
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={`royal-${i}`}
                      className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-ping"
                      style={{
                        left: `${40 + Math.cos(i * 60 * Math.PI / 180) * 30}%`,
                        top: `${40 + Math.sin(i * 60 * Math.PI / 180) * 30}%`,
                        animationDelay: `${i * 0.15}s`,
                        animationDuration: '0.8s'
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {effectId === 'divine' && (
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
                  <div className="absolute inset-1 bg-gradient-radial from-blue-100/90 via-blue-300/70 to-transparent animate-pulse animation-delay-200"></div>
                  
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

            {effectId === 'transform' && (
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

            {effectId === 'none' && (
              <div 
                className="absolute w-[12.5%] h-[12.5%]"
                style={{
                  left: `${squareToPosition(lastMove.to).x}%`,
                  top: `${squareToPosition(lastMove.to).y}%`
                }}
              >
                {/* Simple highlight - promotion square */}
                <div className="absolute inset-0 bg-yellow-400/40 animate-pulse border-2 border-yellow-500"></div>
              </div>
            )}
          </>
        )}
        
        {/* Finish Effects - Show immediately and loop */}
        {effectType === 'finish' && (
          <>
            {effectId === 'basic' && (
              <div className="absolute inset-0 bg-blue-500/20 animate-fade-in flex items-center justify-center">
                <div className="text-white text-4xl font-bold animate-bounce">🏆</div>
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 text-white text-lg font-bold animate-slide-down">
                  Victory!
                </div>
              </div>
            )}
            
            {effectId === 'confetti' && (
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
                {/* Sparkle effects */}
                {[...Array(8)].map((_, i) => (
                  <div
                    key={`sparkle-${i}`}
                    className="absolute text-yellow-300 text-2xl animate-ping"
                    style={{
                      left: `${20 + i * 10}%`,
                      top: `${30 + (i % 2) * 40}%`,
                      animationDelay: `${i * 0.2}s`,
                      animationDuration: '1s'
                    }}
                  >
                    ✨
                  </div>
                ))}
              </div>
            )}

            {effectId === 'gloom' && (
              <div className="absolute inset-0 bg-gray-900/90 animate-pulse flex items-center justify-center">
                {/* Dark overlay with red glow */}
                <div className="absolute inset-0 bg-gradient-radial from-red-900/40 to-transparent animate-ping"></div>
                {/* Center skull */}
                <div className="text-red-500 text-5xl font-bold animate-pulse">💀</div>
                {/* Defeat text */}
                <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 text-red-400 text-2xl font-bold animate-fade-in">
                  DEFEAT
                </div>
                {/* Dark particles */}
                {[...Array(10)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-2 h-2 bg-red-800 rounded-full animate-float"
                    style={{
                      left: `${Math.random() * 80 + 10}%`,
                      top: `${Math.random() * 70 + 15}%`,
                      animationDelay: `${i * 0.3}s`,
                      animationDuration: '2s',
                      opacity: 0.6
                    }}
                  />
                ))}
                {/* Lightning effect */}
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-0 left-1/4 w-1 h-full bg-red-500 animate-pulse animation-delay-100"></div>
                  <div className="absolute top-0 right-1/3 w-1 h-full bg-red-400 animate-pulse animation-delay-200"></div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="relative">
      <ChessBoard 
        game={game}
        boardId={boardId}
        pieceId={pieceId}
        selectedSquare={null}
        optionSquares={[]}
        lastMoveSquares={[]}
        onSquareClick={() => {}}
        orientation={orientation}
      />
      
      {renderEffect()}
      
      {/* Capture Demo Indicators */}
      {effectType === 'capture' && captureDemo && (
        <>
          {/* Attacker piece indicator */}
          <div 
            className="absolute w-[12.5%] h-[12.5%] border-4 border-green-400 animate-pulse z-10"
            style={{
              left: `${squareToPosition(captureDemo.attackerSquare).x}%`,
              top: `${squareToPosition(captureDemo.attackerSquare).y}%`
            }}
          >
            <div className="absolute inset-0 bg-green-400/20 flex items-center justify-center">
              <span className="text-green-600 text-2xl font-bold">⚔️</span>
            </div>
          </div>
          
          {/* Victim piece indicator */}
          <div 
            className="absolute w-[12.5%] h-[12.5%] border-4 border-red-400 animate-pulse z-10"
            style={{
              left: `${squareToPosition(captureDemo.victimSquare).x}%`,
              top: `${squareToPosition(captureDemo.victimSquare).y}%`
            }}
          >
            <div className="absolute inset-0 bg-red-400/20 flex items-center justify-center">
              <span className="text-red-600 text-2xl font-bold">🎯</span>
            </div>
          </div>
          
          {/* Attack arrow */}
          {captureDemo.step === 1 && (
            <div className="absolute inset-0 pointer-events-none z-15">
              <svg className="w-full h-full">
                <defs>
                  <marker id="arrowhead" markerWidth="10" markerHeight="7" 
                    refX="9" refY="3.5" orient="auto">
                    <polygon points="0 0, 10 3.5, 0 7" fill="#22c55e" />
                  </marker>
                </defs>
                <line 
                  x1={`${squareToPosition(captureDemo.attackerSquare).x + 6.25}%`}
                  y1={`${squareToPosition(captureDemo.attackerSquare).y + 6.25}%`}
                  x2={`${squareToPosition(captureDemo.victimSquare).x + 6.25}%`}
                  y2={`${squareToPosition(captureDemo.victimSquare).y + 6.25}%`}
                  stroke="#22c55e" 
                  strokeWidth="3" 
                  markerEnd="url(#arrowhead)"
                  className="animate-pulse"
                />
              </svg>
            </div>
          )}
        </>
      )}
      
      {/* Moving Piece Animation for Capture */}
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
      
      {/* Effect Label */}
      <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-bold">
        {effectType === 'capture' && 'Capture Animation'}
        {effectType === 'move' && 'Move Effect'} 
        {effectType === 'finish' && 'Game End Effect'}
        {effectType === 'promotion' && 'Promotion Effect'}
      </div>
      
      {/* Demo description for capture and promotion */}
      {(effectType === 'capture' || effectType === 'promotion') && captureDemo && (
        <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
          {effectType === 'capture' && (captureDemo.step === 1 ? 'Piece Moving...' : 'Capture Effect!')}
          {effectType === 'promotion' && (captureDemo.step === 1 ? 'Pawn Advancing...' : 'Promoting!')}
        </div>
      )}
      
      {/* Auto-play indicator */}
      <div className="absolute top-2 right-2 flex items-center gap-1 bg-black/70 text-white px-2 py-1 rounded text-xs">
        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
        {effectType === 'finish' ? 'Live Demo' : effectType === 'capture' ? 'Live Demo' : effectType === 'promotion' ? 'Live Demo' : 'Auto Demo'}
      </div>
    </div>
  );
};

export default EffectPreview;