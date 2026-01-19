
import React, { useState, useEffect, useRef } from 'react';
import { Chess, Square as ChessSquare, Move } from 'chess.js';
import Layout from './Layout';
import ChessBoard from './ChessBoard';
import ChessPiece from './ChessPiece'; // Used for HUD previews
import Avatar from './Avatar';
import GameEffects from './GameEffects';
import { UserPreferences } from '../App';
import { engineApi, matchApi } from '../utils/api';
import { io, Socket } from 'socket.io-client';
import { useUser } from '../contexts/UserContext';

const decodePlayerId = (token: string | null) => {
  if (!token) return null;
  try {
    const [, payload] = token.split(".");
    const parsed = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return parsed?.id || parsed?._id || null;
  } catch {
    return null;
  }
};

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface ActiveGameProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
  userPreferences: UserPreferences;
}

const ActiveGame: React.FC<ActiveGameProps> = ({ onNavigate, currentView, userPreferences }) => {
  const { user } = useUser();
  
  // Game State
  const [game, setGame] = useState(new Chess());
  const [selectedSquare, setSelectedSquare] = useState<ChessSquare | null>(null);
  const [optionSquares, setOptionSquares] = useState<ChessSquare[]>([]);
  const [lastMoveSquares, setLastMoveSquares] = useState<ChessSquare[]>([]);
  const [lastMoveForEffects, setLastMoveForEffects] = useState<Move | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [moveHistory, setMoveHistory] = useState<Array<{from: string, to: string, san: string}>>([]);

  // Rebuild moveHistory when history changes (for loaded games)
  useEffect(() => {
    if (history.length > 0 && moveHistory.length < history.length) {
      // This means we have more history than moveHistory, need to rebuild
      try {
        const tempGame = new Chess();
        const tempMoveHistory: Array<{from: string, to: string, san: string}> = [];
        
        for (const san of history) {
          const moves = tempGame.moves({ verbose: true });
          const matchingMove = moves.find(m => m.san === san);
          
          if (matchingMove) {
            tempMoveHistory.push({
              from: matchingMove.from,
              to: matchingMove.to,
              san: matchingMove.san
            });
            tempGame.move(san);
          } else {
            console.warn("Could not find matching move for SAN:", san);
          }
        }
        
        console.log("Rebuilt move history:", tempMoveHistory);
        setMoveHistory(tempMoveHistory);
      } catch (err) {
        console.warn("Failed to rebuild move history:", err);
      }
    }
  }, [history, moveHistory.length]);
  
  // Promotion State
  const [showPromotionDialog, setShowPromotionDialog] = useState<{ from: ChessSquare, to: ChessSquare } | null>(null);

  // HUD State
  const [whiteTimer, setWhiteTimer] = useState(600); // Default 10 minutes
  const [blackTimer, setBlackTimer] = useState(600);
  const [initialTimeLimit, setInitialTimeLimit] = useState(600);
  const [gameStatus, setGameStatus] = useState<'playing' | 'checkmate' | 'draw' | 'resigned'>('playing');
  const [resignedBy, setResignedBy] = useState<'self' | 'opponent' | null>(null);
  const [drawOffer, setDrawOffer] = useState<{
    from: 'self' | 'opponent' | null;
    pending: boolean;
  }>({ from: null, pending: false });
  const [aiMoveLoading, setAiMoveLoading] = useState(false);

  // Streaming State
  const [isStreaming, setIsStreaming] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const matchContext = useRef<{ batchId?: string; botLevel?: number; side?: string; type?: string }>({});
  const authToken = useRef<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const [matchMeta, setMatchMeta] = useState<{ 
    batchId?: string; 
    type?: string; 
    myColor?: "white" | "black"; 
    whiteId?: string; 
    blackId?: string;
    whitePlayer?: { name: string; rating: number; };
    blackPlayer?: { name: string; rating: number; };
  }>({});
  const finishedRef = useRef(false);

  // Match Context (Simulated for this demo)
  // In a real app, this would come from the navigation state or match setup
  const isRankedMatch = true; 
  const [ratingChange, setRatingChange] = useState<number | null>(null);
  const [coinsEarned, setCoinsEarned] = useState<number | null>(null);

  const isBotMatch = () => matchContext.current?.type === "bot";
  const aiColor = () => (isBotMatch() ? (matchContext.current?.side === "black" ? "w" : "b") : null);
  const [localPlayerColor, setLocalPlayerColor] = useState<"w" | "b">("w");

  const playerColor = () => {
    const ai = aiColor();
    if (ai) {
      // Bot match: player plays opposite color of AI
      return ai === "w" ? "b" : "w";
    }
    
    // For online matches, use myColor from matchMeta
    if (isLiveMatch()) {
      if (matchMeta.myColor) {
        return matchMeta.myColor === "white" ? "w" : "b";
      }
      // If myColor is not set yet, default to white for now
      // This will be updated when matchMeta is loaded
      return "w";
    }
    
    // For local matches, use stored color
    return localPlayerColor;
  };

  const isLiveMatch = () => matchMeta.type === "online" || matchMeta.type === "rank";

  const handleResign = () => {
    // Set local game status
    setGameStatus('resigned');
    setResignedBy('self');
    
    // Notify opponent via socket for live matches
    if (isLiveMatch() && matchMeta.batchId && socketRef.current?.connected) {
      socketRef.current.emit("client:resign", {
        batchId: matchMeta.batchId,
        playerId: localStorage.getItem("playerId") || "unknown"
      });
    }
  };

  const handleOfferDraw = () => {
    // Set pending draw offer from self
    setDrawOffer({ from: 'self', pending: true });
    
    // Notify opponent via socket for live matches
    if (isLiveMatch() && matchMeta.batchId && socketRef.current?.connected) {
      socketRef.current.emit("client:draw-offer", {
        batchId: matchMeta.batchId,
        playerId: localStorage.getItem("playerId") || "unknown"
      });
    }
  };

  const handleAcceptDraw = () => {
    // Accept draw offer
    setGameStatus('draw');
    setDrawOffer({ from: null, pending: false });
    
    // Notify opponent via socket
    if (isLiveMatch() && matchMeta.batchId && socketRef.current?.connected) {
      socketRef.current.emit("client:draw-accept", {
        batchId: matchMeta.batchId,
        playerId: localStorage.getItem("playerId") || "unknown"
      });
    }
  };

  const handleDeclineDraw = () => {
    // Decline draw offer
    setDrawOffer({ from: null, pending: false });
    
    // Notify opponent via socket
    if (isLiveMatch() && matchMeta.batchId && socketRef.current?.connected) {
      socketRef.current.emit("client:draw-decline", {
        batchId: matchMeta.batchId,
        playerId: localStorage.getItem("playerId") || "unknown"
      });
    }
  };

  const handleCancelDrawOffer = () => {
    // Cancel own draw offer
    setDrawOffer({ from: null, pending: false });
    
    // Notify opponent via socket
    if (isLiveMatch() && matchMeta.batchId && socketRef.current?.connected) {
      socketRef.current.emit("client:draw-cancel", {
        batchId: matchMeta.batchId,
        playerId: localStorage.getItem("playerId") || "unknown"
      });
    }
  };

  const decodePlayerId = (token: string | null) => {
    if (!token) return null;
    try {
      const [, payload] = token.split(".");
      const parsed = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
      return parsed?.id || parsed?._id || null;
    } catch {
      return null;
    }
  };

  // Timers
  useEffect(() => {
    if (gameStatus !== 'playing') return;
    if (initialTimeLimit === -1) return; // Skip timer for unlimited games

    const timer = setInterval(() => {
      if (game.turn() === 'w') {
        setWhiteTimer(t => {
          if (t <= 0) return 0; // Already at 0, don't trigger timeout again
          const newTime = Math.max(0, t - 1);
          if (newTime === 0) {
            setTimeout(() => setGameStatus('resigned'), 100);
          }
          return newTime;
        });
      } else {
        setBlackTimer(t => {
          if (t <= 0) return 0; // Already at 0, don't trigger timeout again
          const newTime = Math.max(0, t - 1);
          if (newTime === 0) {
            setTimeout(() => setGameStatus('resigned'), 100);
          }
          return newTime;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [game.turn(), gameStatus, initialTimeLimit]);

  // Handle Game Over Logic (Rating & Coins Calculation)
  useEffect(() => {
    if (gameStatus !== 'playing' && isRankedMatch && ratingChange === null) {
        // Mock rating & coin calculation
        let calculatedRatingChange = 0;
        let calculatedCoins = 0;

        // Assuming User is White
        // If checkmate happens on Black's turn, it means White delivered it.
        const userWon = (gameStatus === 'checkmate' && game.turn() === 'b') || (gameStatus === 'resigned' && game.turn() === 'b'); 
        
        if (gameStatus === 'draw') {
            calculatedRatingChange = 0;
            calculatedCoins = 15;
        } else if (userWon) {
            calculatedRatingChange = 12;
            calculatedCoins = 50;
        } else {
            calculatedRatingChange = -10;
            calculatedCoins = 5; // Consolation prize
        }
        
        setRatingChange(calculatedRatingChange);
        setCoinsEarned(calculatedCoins);
    }
  }, [gameStatus, isRankedMatch, game]);

  // Notify server on finish for ALL matches (not just live matches)
  useEffect(() => {
    const sendFinish = async () => {
      if (gameStatus === 'playing') return;
      if (finishedRef.current) return;
      if (!matchMeta.batchId && !matchContext.current?.batchId) return;
      
      finishedRef.current = true;
      const batchId = matchMeta.batchId || matchContext.current?.batchId;
      
      console.log("Finishing match:", {
        batchId,
        gameStatus,
        matchType: matchMeta.type || matchContext.current?.type,
        isLiveMatch: isLiveMatch()
      });
      
      let winnerColor: string | null = null;
      
      if (gameStatus === "draw") {
        winnerColor = null;
      } else if (gameStatus === "resigned") {
        // For resignation, the current player (who resigned) loses
        const resignedColor = playerColor() === "w" ? "white" : "black";
        winnerColor = resignedColor === "white" ? "black" : "white";
      } else {
        // For checkmate, the player whose turn it is lost (couldn't move)
        const loserTurn = game.turn() === "w" ? "white" : "black";
        winnerColor = loserTurn === "white" ? "black" : "white";
      }
      
      let winnerId: string | null = null;
      
      // For live matches, use matchMeta player IDs
      if (isLiveMatch()) {
        if (winnerColor === "white" && matchMeta.whiteId) winnerId = matchMeta.whiteId;
        if (winnerColor === "black" && matchMeta.blackId) winnerId = matchMeta.blackId;
      } else {
        // For local/bot matches, use current user ID as winner if they won
        const currentUserId = decodePlayerId(authToken.current);
        if (currentUserId && winnerColor) {
          // Determine if current user won based on their color and winner color
          const userColor = playerColor() === "w" ? "white" : "black";
          if (userColor === winnerColor) {
            winnerId = currentUserId;
          }
          // For bot matches, opponent is always bot, so no opponent ID needed
          // For local matches, both players are the same user
        }
      }
      
      try {
        await matchApi.finishMatch(
          batchId,
          { winnerId, reason: gameStatus },
          authToken.current
        );
        console.log("Match finished successfully:", { batchId, winnerId, reason: gameStatus });
      } catch (err) {
        console.error("finishMatch failed:", err);
      }
    };
    void sendFinish();
  }, [gameStatus, matchMeta.batchId, matchMeta.whiteId, matchMeta.blackId, matchContext.current?.batchId]);

  // Load match context and token once
  useEffect(() => {
    try {
      const stored = localStorage.getItem("currentMatch");
      if (stored) {
        matchContext.current = JSON.parse(stored);
        console.log("Loaded match context:", matchContext.current);
        
        setMatchMeta({
          batchId: matchContext.current.batchId,
          type: (matchContext.current as any).type,
        });
        
        // Set timer based on timeLimit from match context
        const timeLimit = (matchContext.current as any).timeLimit;
        
        if (timeLimit === -1) {
          // Unlimited time
          setInitialTimeLimit(-1);
          setWhiteTimer(-1);
          setBlackTimer(-1);
        } else if (timeLimit && timeLimit > 0) {
          const timeInSeconds = timeLimit * 60; // Convert minutes to seconds
          setInitialTimeLimit(timeInSeconds);
          setWhiteTimer(timeInSeconds);
          setBlackTimer(timeInSeconds);
        } else {
          // Default to 10 minutes if no timeLimit specified
          const defaultTime = 600; // 10 minutes
          setInitialTimeLimit(defaultTime);
          setWhiteTimer(defaultTime);
          setBlackTimer(defaultTime);
        }

        // Set player color for local matches
        const matchType = (matchContext.current as any)?.type;
        if (matchType === 'local') {
          const side = (matchContext.current as any)?.side;
          if (side === "black") {
            setLocalPlayerColor("b");
          } else if (side === "white") {
            setLocalPlayerColor("w");
          } else if (side === "random") {
            setLocalPlayerColor(Math.random() > 0.5 ? "w" : "b");
          } else {
            setLocalPlayerColor("w"); // Default to white
          }
        }
      } else {
        const defaultTime = 600;
        setInitialTimeLimit(defaultTime);
        setWhiteTimer(defaultTime);
        setBlackTimer(defaultTime);
      }
    } catch (error) {
      matchContext.current = {};
      const defaultTime = 600;
      setInitialTimeLimit(defaultTime);
      setWhiteTimer(defaultTime);
      setBlackTimer(defaultTime);
    }
    authToken.current = localStorage.getItem("authToken");

    // Check if this match is being streamed
    const streamingMatchId = localStorage.getItem("streamingMatchId");
    if (streamingMatchId && matchContext.current?.batchId === streamingMatchId) {
      setIsStreaming(true);
      setViewerCount(1); // Start with 1 viewer
      
      // Simulate realistic viewer count changes during the game
      const viewerInterval = setInterval(() => {
        setViewerCount(prev => {
          const change = Math.random() > 0.5 ? 1 : -1;
          const newCount = prev + change;
          return Math.max(1, Math.min(newCount, 150)); // Keep between 1-150 viewers
        });
      }, 8000); // Update every 8 seconds
      
      // Store interval for cleanup
      (window as any).gameViewerInterval = viewerInterval;
    }
  }, []);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      if ((window as any).gameViewerInterval) {
        clearInterval((window as any).gameViewerInterval);
        (window as any).gameViewerInterval = null;
      }
    };
  }, []);

  // Fetch match detail to determine my color for live matches
  useEffect(() => {
    const fetchMatchDetail = async () => {
      if (!isLiveMatch() || !matchMeta.batchId || !authToken.current) return;
      try {
        const res = await matchApi.getMatchDetail(matchMeta.batchId, authToken.current);
        const match = res.match;
        
        const myId = decodePlayerId(authToken.current);
        const myColor =
          myId && match.whitePlayer?.id === myId
            ? "white"
            : myId && match.blackPlayer?.id === myId
            ? "black"
            : undefined;
        
        setMatchMeta((prev) => ({
          ...prev,
          myColor,
          whiteId: match.whitePlayer?.id,
          blackId: match.blackPlayer?.id,
          whitePlayer: match.whitePlayer ? { name: match.whitePlayer.name, rating: match.whitePlayer.rating } : undefined,
          blackPlayer: match.blackPlayer ? { name: match.blackPlayer.name, rating: match.blackPlayer.rating } : undefined,
        }));
      } catch (err) {
        console.warn("Không thể lấy thông tin trận để xác định màu quân", err);
      }
    };
    fetchMatchDetail();
  }, [matchMeta.batchId, matchMeta.type]);

  // Socket: connect for live matches and join batch room for move sync
  useEffect(() => {
    if (!isLiveMatch() || !matchMeta.batchId) return;
    if (socketRef.current?.connected) return;

    const baseApi =
      (import.meta.env.VITE_SOCKET_URL ??
        import.meta.env.VITE_API_URL ??
        "http://localhost:5000/api")
        .replace(/\/+$/, "");
    const socketBase = baseApi.replace(/\/api$/, "");
    const socket = io(socketBase, { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      if (authToken.current) {
        socket.emit("registerPlayer", authToken.current);
      }
      socket.emit("joinBatch", matchMeta.batchId);
    });

    socket.on("batch:event", (meta: any) => {
      if (!meta || meta.type !== "move") return;
      if (meta.sender && meta.sender === socket.id) return;
      if (!meta.fen) return;
      try {
        const updated = new Chess(meta.fen);
        setGame(updated);
        const newHistory = updated.history();
        setHistory(newHistory);
        
        if (meta.from && meta.to) {
          setLastMoveSquares([meta.from, meta.to]);
          
          // Create Move object for effects immediately from socket data
          if (meta.san) {
            // Create Move object directly from socket data for instant effects
            const moveForEffects = {
              from: meta.from,
              to: meta.to,
              san: meta.san,
              piece: meta.piece || 'p',
              color: meta.color || (updated.turn() === 'w' ? 'b' : 'w'),
              captured: meta.captured || false,
              promotion: meta.promotion || undefined,
              flags: meta.flags || ''
            };
            setLastMoveForEffects(moveForEffects);
          }
          
          // Update move history with from-to format
          // Only add if it's a new move (not already in history)
          if (meta.san) {
            setMoveHistory(prev => {
              // Check if this move already exists
              const exists = prev.some(m => 
                m.from === meta.from && m.to === meta.to && m.san === meta.san
              );
              
              if (!exists) {
                return [...prev, {
                  from: meta.from,
                  to: meta.to,
                  san: meta.san
                }];
              }
              return prev;
            });
          }
        }
        setSelectedSquare(null);
        setOptionSquares([]);
        setShowPromotionDialog(null);
      } catch (err) {
        console.warn("Failed to apply incoming move", err);
      }
    });

    // Listen for opponent resignation
    socket.on("opponent:resign", (data: any) => {
      console.log("Opponent resigned:", data);
      setGameStatus('resigned');
      setResignedBy('opponent');
    });

    // Listen for draw offer from opponent
    socket.on("opponent:draw-offer", (data: any) => {
      console.log("Opponent offered draw:", data);
      setDrawOffer({ from: 'opponent', pending: true });
    });

    // Listen for draw acceptance from opponent
    socket.on("opponent:draw-accept", (data: any) => {
      console.log("Opponent accepted draw:", data);
      setGameStatus('draw');
      setDrawOffer({ from: null, pending: false });
    });

    // Listen for draw decline from opponent
    socket.on("opponent:draw-decline", (data: any) => {
      console.log("Opponent declined draw:", data);
      setDrawOffer({ from: null, pending: false });
    });

    // Listen for draw offer cancellation from opponent
    socket.on("opponent:draw-cancel", (data: any) => {
      console.log("Opponent cancelled draw offer:", data);
      setDrawOffer({ from: null, pending: false });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [matchMeta.batchId, matchMeta.type]);

  // Computer Opponent (Backend engine)
  useEffect(() => {
    if (gameStatus !== "playing") return;
    if (!isBotMatch()) return;
    if (game.turn() !== aiColor()) return;
    let cancelled = false;
    const makeEngineMove = async () => {
      setAiMoveLoading(true);
      try {
        const response = await engineApi.bestMove(
          {
            fen: game.fen(),
            skillLevel: matchContext.current?.botLevel || 10,
          },
          authToken.current
        );
        if (cancelled) return;
        const uci = response.bestmove;
        const from = uci.slice(0, 2) as ChessSquare;
        const to = uci.slice(2, 4) as ChessSquare;
        const promotion = uci.length > 4 ? (uci.slice(4, 5) as Move["promotion"]) : undefined;
        const moveResult = executeMove({ from, to, promotion });
        if (matchContext.current?.batchId && moveResult) {
          sendMoveToServerWithMove(moveResult);
        }
      } catch (e) {
        console.error("Engine move failed", e);
      } finally {
        setAiMoveLoading(false);
      }
    };
    makeEngineMove();
    return () => {
      cancelled = true;
    };
  }, [game.fen(), gameStatus]);

  function onSquareClick(square: ChessSquare) {
    // Basic checks
    if (gameStatus !== 'playing') return;

    // For local matches, skip all complex logic
    const matchType = (matchContext.current as any)?.type;
    if (matchType === 'local') {
      // Skip AI and live match checks for local games
    } else {
      // Original logic for non-local matches
      const ai = aiColor();
      if (ai && game.turn() === ai) {
        return; // Disable clicking if not playing or if computer turn
      }
      if (isLiveMatch()) {
        if (!matchMeta.myColor) return; // chưa biết màu thì không cho đi
        if ((game.turn() === 'w' ? 'white' : 'black') !== matchMeta.myColor) {
          return; // Chặn nước đi nếu không phải lượt của bạn trong trận online/rank
        }
      }
    }

    // If clicking the same square, deselect
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setOptionSquares([]);
      return;
    }

    // Attempt to move if a square is already selected
    if (selectedSquare) {
      // Check if the clicked square is a valid move option
      const moves = game.moves({ square: selectedSquare, verbose: true });
      const foundMove = moves.find((m) => m.to === square);

      if (foundMove) {
        // Check for Promotion
        // Logic: Moving a pawn to the last rank (1 or 8)
        const piece = game.get(selectedSquare);
        const isPromotion = 
          piece.type === 'p' && 
          ((piece.color === 'w' && square[1] === '8') || (piece.color === 'b' && square[1] === '1'));

        if (isPromotion) {
          setShowPromotionDialog({ from: selectedSquare, to: square });
          return;
        }

        // Execute Standard Move (includes Castling automatically via chess.js logic)
        executeMove({ from: selectedSquare, to: square });
        return;
      }
    }

    // Select new piece
    const piece = game.get(square);
    
    if (piece && piece.color === game.turn()) {
      // In live matches, only allow selecting your own color (skip for local)
      if (matchType !== 'local' && isLiveMatch() && matchMeta.myColor) {
        const pieceColor = piece.color === 'w' ? 'white' : 'black';
        if (pieceColor !== matchMeta.myColor) {
          return;
        }
      }
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      setOptionSquares(moves.map((m) => m.to));
    } else {
      setSelectedSquare(null);
      setOptionSquares([]);
    }
  }

  const executeMove = (move: { from: string; to: string; promotion?: string }) => {
    // Clone game state to validate move before updating state
    const gameCopy = new Chess(game.fen());
    
    try {
      const moveResult = gameCopy.move(move) as Move | null;

      if (moveResult) {
        setGame(gameCopy);
        setHistory((prev) => [...prev, moveResult.san]);
        setMoveHistory((prev) => [...prev, {
          from: moveResult.from,
          to: moveResult.to,
          san: moveResult.san
        }]);
        setLastMoveSquares([moveResult.from, moveResult.to]);
        setLastMoveForEffects(moveResult); // Add this for effects
        setSelectedSquare(null);
        setOptionSquares([]);
        setShowPromotionDialog(null);

        // Check game over status on the new state
        if (gameCopy.isGameOver()) {
             if (gameCopy.isCheckmate()) setGameStatus('checkmate');
             else setGameStatus('draw');
        }
        if (matchContext.current?.batchId && moveResult) {
          sendMoveToServerWithMove(moveResult);
        }

        // Cancel any pending draw offers when a move is made
        if (drawOffer.pending) {
          setDrawOffer({ from: null, pending: false });
          
          // Notify opponent that draw offer is cancelled due to move
          if (isLiveMatch() && matchMeta.batchId && socketRef.current?.connected) {
            socketRef.current.emit("client:draw-cancel", {
              batchId: matchMeta.batchId,
              playerId: localStorage.getItem("playerId") || "unknown",
              reason: "move_made"
            });
          }
        }

        // Broadcast move over socket for live matches
        if (isLiveMatch() && matchMeta.batchId && socketRef.current?.connected) {
          socketRef.current.emit("client:state", {
            batchId: matchMeta.batchId,
            state: { turn: gameCopy.turn() === "w" ? "white" : "black" },
            meta: {
              type: "move",
              fen: gameCopy.fen(),
              san: moveResult.san,
              from: moveResult.from,
              to: moveResult.to,
              piece: moveResult.piece,
              color: moveResult.color,
              captured: moveResult.captured || false,
              promotion: moveResult.promotion,
              flags: moveResult.flags,
              sender: socketRef.current.id,
            },
          });
        }
      }
      return moveResult;
    } catch (e) {
      setSelectedSquare(null);
      setOptionSquares([]);
      setShowPromotionDialog(null);
    }
    return null;
  };

  // Standard coordinate conversion for server (always from white's perspective)
  const squareToStandardPos = (square: ChessSquare) => {
    const file = square.charCodeAt(0) - "a".charCodeAt(0);
    const rank = parseInt(square[1], 10);
    return { row: 8 - rank, col: file };
  };

  // UI coordinate conversion based on player's orientation
  const squareToPos = (square: ChessSquare) => {
    const file = square.charCodeAt(0) - "a".charCodeAt(0);
    const rank = parseInt(square[1], 10);
    
    // Adjust coordinates based on player's orientation for UI display
    const isPlayerBlack = playerColor() === 'b';
    
    if (isPlayerBlack) {
      // For black player, flip both row and column for UI
      return { row: rank - 1, col: 7 - file };
    } else {
      // For white player, use standard coordinates
      return { row: 8 - rank, col: file };
    }
  };

  const pieceCodeToName = (piece: string) => {
    switch (piece.toLowerCase()) {
      case "p":
        return "pawn";
      case "n":
        return "knight";
      case "b":
        return "bishop";
      case "r":
        return "rook";
      case "q":
        return "queen";
      case "k":
        return "king";
      default:
        return piece;
    }
  };

  const sendMoveToServerWithMove = async (moveResult: Move) => {
    const from = moveResult.from as ChessSquare;
    const to = moveResult.to as ChessSquare;
    const promotion = moveResult.promotion;
    const color = moveResult.color;
    const piece = moveResult.piece;
    
    if (!matchContext.current?.batchId) {
      console.warn("No batchId available for move sync");
      return;
    }
    
    const moveData = {
      batchId: matchContext.current.batchId!,
      from: squareToStandardPos(from),
      to: squareToStandardPos(to),
      piece: pieceCodeToName(piece),
      color: (color === "w" ? "white" : "black") as "white" | "black",
      promotion: promotion ? pieceCodeToName(promotion) : undefined,
    };
    
    console.log("Sending move to server:", moveData);
    
    try {
      const response = await matchApi.addMove(moveData, authToken.current);
      console.log("Move sync successful:", response);
    } catch (err) {
      console.error("Failed to sync move:", err);
      console.error("Move data that failed:", moveData);
    }
  };

  const sendMoveToServer = async (
    from: ChessSquare,
    to: ChessSquare,
    promotion?: string,
    colorOverride?: "w" | "b",
    pieceOverride?: string
  ) => {
    if (!matchContext.current?.batchId) return;
    const pieceInfo = game.get(from);
    if (!pieceInfo && !pieceOverride) return;
    const color = colorOverride || pieceInfo?.color;
    const piece = pieceOverride || pieceInfo?.type;
    try {
      await matchApi.addMove(
        {
          batchId: matchContext.current.batchId!,
          from: squareToStandardPos(from),
          to: squareToStandardPos(to),
          piece: pieceCodeToName(piece || ""),
          color: (color === "w" ? "white" : "black") as "white" | "black",
          promotion: promotion ? pieceCodeToName(promotion) : undefined,
        },
        authToken.current
      );
    } catch (err) {
      console.warn("Failed to sync move", err);
    }
  };

  const onPromotionSelect = (pieceType: 'q' | 'r' | 'b' | 'n') => {
    if (showPromotionDialog) {
      executeMove({
        from: showPromotionDialog.from,
        to: showPromotionDialog.to,
        promotion: pieceType,
      });
    }
  };

  // Formatting helpers
  const formatTime = (seconds: number) => {
    if (seconds === -1) return '∞'; // Unlimited time
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getResultTitle = () => {
    if (gameStatus === 'draw') return 'Draw';
    if (gameStatus === 'resigned') {
      if (resignedBy === 'self') return 'You Resigned';
      if (resignedBy === 'opponent') return 'Opponent Resigned';
      return 'Game Resigned'; // fallback
    }
    // If it's black's turn now, it means White moved last and delivered Mate
    return game.turn() === 'b' ? 'Victory' : 'Defeat';
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      {/* Streaming Indicator */}
      {isStreaming && (
        <div className="fixed top-4 right-4 z-50 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <span className="font-medium text-sm">LIVE</span>
          <span className="text-sm">{viewerCount} viewers</span>
        </div>
      )}

      {/* Draw Offer Notification */}
      {drawOffer.pending && drawOffer.from === 'opponent' && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg animate-bounce">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined">handshake</span>
              <span className="font-medium">Opponent offers a draw</span>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={handleAcceptDraw}
                className="px-3 py-1 bg-green-500 hover:bg-green-600 rounded text-sm font-medium transition-colors"
              >
                Accept
              </button>
              <button 
                onClick={handleDeclineDraw}
                className="px-3 py-1 bg-red-500 hover:bg-red-600 rounded text-sm font-medium transition-colors"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Draw Offer Sent Notification */}
      {drawOffer.pending && drawOffer.from === 'self' && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-amber-600 text-white px-6 py-3 rounded-lg shadow-lg">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined">schedule</span>
            <span className="font-medium">Draw offer sent - Waiting for opponent's response</span>
          </div>
        </div>
      )}
      
      <div className="flex flex-1 overflow-hidden h-full relative">
        {/* MAIN CONTENT: Chess Board */}
        <main className="flex-1 flex flex-col items-center justify-center p-4 lg:p-6 relative overflow-y-auto">
          <div className="w-full max-w-[560px] flex flex-col gap-3">
            
            {/* Top HUD - Opponent's Pieces (Always opposite of player's color) */}
            <div className={`flex items-center justify-between w-full bg-white dark:bg-[#1e232e] p-3 rounded-xl shadow-sm border ${(() => {
              const isPlayerBlack = playerColor() === 'b';
              const isOpponentTurn = isPlayerBlack ? game.turn() === 'w' : game.turn() === 'b';
              return isOpponentTurn ? 'border-[#1152d4] ring-1 ring-[#1152d4]/50' : 'border-slate-200 dark:border-slate-800';
            })()}`}>
              <div className="flex items-center gap-3">
                {(() => {
                  const matchType = matchContext.current?.type;
                  const isPlayerBlack = playerColor() === 'b';
                  // Top HUD always shows the opponent's pieces (opposite color from player)
                  const opponentColor = isPlayerBlack ? 'White' : 'Black';
                  
                  // Debug logging for online matches
                  if (matchType === 'online' || matchType === 'rank') {
                    console.log('Top HUD - Online match debug:', {
                      matchType,
                      playerColor: playerColor(),
                      isPlayerBlack,
                      opponentColor,
                      myColor: matchMeta.myColor,
                      batchId: matchMeta.batchId
                    });
                  }
                  
                  if (matchType === 'local') {
                    // Local mode: Show the opponent player
                    return (
                      <>
                        <Avatar 
                          src={null} 
                          name={`${opponentColor} Player`} 
                          size="md"
                          className="size-10"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold leading-none">{opponentColor} Player</h3>
                            <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-[10px] font-bold">LOCAL</span>
                          </div>
                          <div className="flex gap-1 mt-1 text-xs text-slate-400">
                            Playing {opponentColor}
                          </div>
                        </div>
                      </>
                    );
                  } else if (matchType === 'bot') {
                    // Bot mode: Show AI with opponent's color
                    const botLevel = matchContext.current?.botLevel || 5;
                    const botName = botLevel >= 8 ? 'Grandmaster AI' : botLevel >= 6 ? 'Expert AI' : botLevel >= 4 ? 'Advanced AI' : 'Beginner AI';
                    const botRating = botLevel * 300 + 800;
                    const botBadge = botLevel >= 8 ? 'GM' : botLevel >= 6 ? 'IM' : botLevel >= 4 ? 'FM' : 'BOT';
                    
                    return (
                      <>
                        <Avatar 
                          src={null} 
                          name={botName} 
                          size="md"
                          className="size-10"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold leading-none">{botName}</h3>
                            <span className="px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 text-[10px] font-bold">{botBadge}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">({botRating})</span>
                          </div>
                          <div className="flex gap-1 mt-1 text-xs text-slate-400">
                            Playing {opponentColor}
                          </div>
                        </div>
                      </>
                    );
                  } else {
                    // Online mode: Show opponent with real info
                    const opponentPlayer = isPlayerBlack ? matchMeta.whitePlayer : matchMeta.blackPlayer;
                    const opponentName = opponentPlayer?.name || "Opponent";
                    const opponentRating = opponentPlayer?.rating || "???";
                    const displayText = matchMeta.myColor ? `Playing ${opponentColor}` : 'Loading...';
                    
                    return (
                      <>
                        <Avatar 
                          src={null} 
                          name={opponentName} 
                          size="md"
                          className="size-10"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold leading-none">{opponentName}</h3>
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] font-bold">ONLINE</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">({opponentRating})</span>
                          </div>
                          <div className="flex gap-1 mt-1 text-xs text-slate-400">
                            {displayText}
                          </div>
                        </div>
                      </>
                    );
                  }
                })()}
              </div>
              <div className="flex flex-col items-end">
                {(() => {
                  const isPlayerBlack = playerColor() === 'b';
                  // Top HUD shows opponent's timer (opposite color from player)
                  const opponentTimer = isPlayerBlack ? whiteTimer : blackTimer;
                  const isOpponentTurn = isPlayerBlack ? game.turn() === 'w' : game.turn() === 'b';
                  
                  return (
                    <div className={`px-3 py-1 rounded text-2xl font-mono font-bold tracking-widest ${isOpponentTurn ? 'bg-[#282e39] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                      {formatTime(opponentTimer)}
                    </div>
                  );
                })()}
              </div>
            </div>



            {/* CHESS BOARD COMPONENT */}
            <div className="relative">
              <ChessBoard 
                game={game}
                boardId={userPreferences.boardId}
                pieceId={userPreferences.pieceId}
                selectedSquare={selectedSquare}
                optionSquares={optionSquares}
                lastMoveSquares={lastMoveSquares}
                onSquareClick={onSquareClick}
                orientation={playerColor() === "w" ? "white" : "black"}
              />

              {/* Game Effects Overlay */}
              <GameEffects 
                game={game}
                lastMove={lastMoveForEffects}
                userPreferences={userPreferences}
                boardId={userPreferences.boardId}
                pieceId={userPreferences.pieceId}
                orientation={playerColor() === "w" ? "white" : "black"}
                fastMode={isLiveMatch()}
              />

              {/* Promotion Modal Overlay */}
              {showPromotionDialog && (
                <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center rounded">
                  <div className="bg-white dark:bg-[#1e232e] p-4 rounded-xl shadow-2xl border border-slate-700 flex gap-4 animate-fade-in-up">
                    {[
                      { type: 'q', label: 'Queen' },
                      { type: 'r', label: 'Rook' },
                      { type: 'b', label: 'Bishop' },
                      { type: 'n', label: 'Knight' }
                    ].map((p) => (
                      <button
                        key={p.type}
                        onClick={() => onPromotionSelect(p.type as 'q' | 'r' | 'b' | 'n')}
                        className="flex flex-col items-center gap-2 p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-[#282e39] transition-colors group"
                      >
                        <div className="relative w-10 h-10">
                          <ChessPiece type={p.type} color="w" setId={userPreferences.pieceId} size="large" />
                        </div>
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Game Over Summary Overlay */}
              {gameStatus !== 'playing' && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-lg overflow-hidden">
                  <div className="bg-[#1e232e] w-full max-w-sm h-full max-h-[90%] md:h-auto md:rounded-2xl shadow-2xl border border-slate-700 animate-fade-in-up flex flex-col overflow-hidden">
                      
                      {/* Header Result */}
                      <div className={`p-6 text-center border-b border-slate-700 ${
                        getResultTitle() === 'Victory' || getResultTitle() === 'Opponent Resigned' ? 'bg-green-500/10' : 
                        getResultTitle() === 'Defeat' || getResultTitle() === 'You Resigned' ? 'bg-red-500/10' : 
                        'bg-slate-500/10'
                      }`}>
                          <h2 className={`text-3xl font-black mb-1 ${
                            getResultTitle() === 'Victory' || getResultTitle() === 'Opponent Resigned' ? 'text-green-500' : 
                            getResultTitle() === 'Defeat' || getResultTitle() === 'You Resigned' ? 'text-red-500' : 
                            'text-slate-300'
                          }`}>
                            {getResultTitle()}
                          </h2>
                          <p className="text-slate-400 text-sm font-medium">
                            {gameStatus === 'checkmate' ? 'by Checkmate' : gameStatus === 'resigned' ? 'by Resignation' : 'by Draw'}
                          </p>
                          
                          {/* Rating Change & Coins (Ranked Only) */}
                          {isRankedMatch && (
                              <div className="mt-6 flex justify-center gap-8">
                                  {/* Rating */}
                                  <div className="flex flex-col items-center">
                                      <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Rating</div>
                                      <div className="flex items-center gap-2">
                                          <span className="text-xl font-bold text-white">1512</span>
                                          <span className={`px-1.5 py-0.5 rounded text-xs font-bold flex items-center ${ratingChange && ratingChange > 0 ? 'bg-green-500/20 text-green-500' : ratingChange && ratingChange < 0 ? 'bg-red-500/20 text-red-500' : 'bg-slate-500/20 text-slate-400'}`}>
                                              {ratingChange && ratingChange > 0 ? '+' : ''}{ratingChange}
                                          </span>
                                      </div>
                                  </div>

                                  {/* Vertical Separator */}
                                  <div className="w-px bg-slate-700/50"></div>

                                  {/* Coins */}
                                  <div className="flex flex-col items-center">
                                      <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Earned</div>
                                      <div className="flex items-center gap-1.5">
                                          <span className="text-xl font-bold text-yellow-400">+{coinsEarned}</span>
                                          <span className="material-symbols-outlined text-yellow-500 text-xl">monetization_on</span>
                                      </div>
                                  </div>
                              </div>
                          )}
                      </div>

                      {/* Move History List */}
                      <div className="flex-1 overflow-y-auto p-4 bg-[#151921] min-h-[150px]">
                          <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2 sticky top-0 bg-[#151921] py-1">Game History</h4>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                              {Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, i) => (
                                  <React.Fragment key={i}>
                                      <div className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-800">
                                          <span className="text-slate-500 w-4 text-right">{i + 1}.</span>
                                          <span className="text-white font-medium">
                                            {moveHistory[i * 2] ? `${moveHistory[i * 2].from}→${moveHistory[i * 2].to}` : ''}
                                          </span>
                                      </div>
                                      <div className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-800">
                                          <span className="text-slate-400 font-medium">
                                            {moveHistory[i * 2 + 1] ? `${moveHistory[i * 2 + 1].from}→${moveHistory[i * 2 + 1].to}` : ''}
                                          </span>
                                      </div>
                                  </React.Fragment>
                              ))}
                          </div>
                      </div>

                      {/* Actions */}
                      <div className="p-4 bg-[#1e232e] border-t border-slate-700 flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-3">
                            <button 
                                onClick={() => {
                                  try {
                                    const batchId = matchMeta.batchId || matchContext.current?.batchId;
                                    if (batchId) {
                                      localStorage.setItem("analysisBatchId", batchId);
                                      console.log("ActiveGame: Set analysisBatchId:", batchId);
                                    } else {
                                      console.warn("ActiveGame: No batchId available for analysis");
                                    }
                                    onNavigate('analysis');
                                  } catch (error) {
                                    console.error("ActiveGame: Error navigating to analysis:", error);
                                  }
                                }}
                                className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold transition-colors"
                            >
                                <span className="material-symbols-outlined text-lg">search</span>
                                Analyze
                            </button>
                            <button 
                                onClick={() => {
                                  setGame(new Chess());
                                  setHistory([]);
                                  setMoveHistory([]);
                                  setLastMoveSquares([]);
                                  setLastMoveForEffects(null);
                                  setGameStatus('playing');
                                  setWhiteTimer(initialTimeLimit);
                                  setBlackTimer(initialTimeLimit);
                                  setRatingChange(null);
                                  setCoinsEarned(null);
                                }}
                                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#1152d4] hover:bg-blue-600 text-white rounded-lg font-bold transition-colors"
                            >
                                <span className="material-symbols-outlined text-lg">replay</span>
                                Rematch
                            </button>
                        </div>
                        <button 
                            onClick={() => onNavigate('new-match')}
                            className="w-full py-3 text-slate-400 hover:text-white font-medium text-sm transition-colors"
                        >
                            New Match
                        </button>
                      </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom HUD - Player's Pieces (Always player's color) */}
            <div className={`flex items-center justify-between w-full bg-white dark:bg-[#1e232e] p-3 rounded-xl shadow-sm border ${(() => {
              const isPlayerBlack = playerColor() === 'b';
              const isPlayerTurn = isPlayerBlack ? game.turn() === 'b' : game.turn() === 'w';
              return isPlayerTurn ? 'border-[#1152d4] ring-1 ring-[#1152d4]/50' : 'border-slate-200 dark:border-slate-800';
            })()}`}>
              <div 
                onClick={() => onNavigate('profile')}
                className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              >
                {(() => {
                  const matchType = matchContext.current?.type;
                  const isPlayerBlack = playerColor() === 'b';
                  // Bottom HUD always shows the player's pieces (their actual color)
                  const playerColorName = isPlayerBlack ? 'Black' : 'White';
                  

                  
                  if (matchType === 'local') {
                    // Local mode: Show current player with their color
                    return (
                      <>
                        <Avatar 
                          src={null} 
                          name={`${playerColorName} Player`} 
                          size="md"
                          className="size-10"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold leading-none">{playerColorName} Player</h3>
                            <span className="px-1.5 py-0.5 rounded bg-green-500/20 text-green-600 dark:text-green-400 text-[10px] font-bold">YOU</span>
                          </div>
                          <div className="flex gap-1 mt-1 text-xs text-slate-400">
                            Playing {playerColorName}
                          </div>
                        </div>
                      </>
                    );
                  } else {
                    // Bot or online mode: Show actual user with their color
                    const userName = user?.name || 'Player';
                    const userRating = user?.rating || 1500;
                    const userAvatar = user?.avatar;
                    const displayText = (matchType === 'online' || matchType === 'rank') && !matchMeta.myColor 
                      ? 'Loading...' 
                      : `Playing ${playerColorName}`;
                    
                    return (
                      <>
                        <Avatar 
                          src={userAvatar} 
                          name={userName} 
                          size="md"
                          className="size-10"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold leading-none">{userName}</h3>
                            <span className="px-1.5 py-0.5 rounded bg-green-500/20 text-green-600 dark:text-green-400 text-[10px] font-bold">YOU</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">({userRating})</span>
                          </div>
                          <div className="flex gap-1 mt-1 text-xs text-slate-400">
                            {displayText}
                          </div>
                        </div>
                      </>
                    );
                  }
                })()}
              </div>
              <div className="flex flex-col items-end">
                {/* Player's Timer */}
                {(() => {
                  const isPlayerBlack = playerColor() === 'b';
                  // Bottom HUD shows player's timer (their actual color)
                  const playerTimer = isPlayerBlack ? blackTimer : whiteTimer;
                  const isPlayerTurn = isPlayerBlack ? game.turn() === 'b' : game.turn() === 'w';
                  
                  return (
                    <div className={`px-3 py-1 rounded text-2xl font-mono font-bold tracking-widest ${isPlayerTurn ? 'bg-[#1152d4] text-white shadow-lg shadow-blue-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                      {formatTime(playerTimer)}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </main>

        {/* RIGHT SIDEBAR: Info/Chat */}
        <aside className="hidden xl:flex flex-col w-80 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111318] h-full shrink-0">
          {/* Tabs */}
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800">
            <button className="flex-1 py-3 text-sm font-semibold text-[#1152d4] border-b-2 border-[#1152d4]">Moves</button>
            <button className="flex-1 py-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">Chat</button>
            <button className="flex-1 py-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">Info</button>
          </div>
          
          {/* Moves List */}
          <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-[#151921] p-0 no-scrollbar">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 dark:bg-[#1e232e] text-xs uppercase text-slate-500 dark:text-slate-400 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2 w-12 font-medium">#</th>
                  <th className="px-4 py-2 font-medium">White</th>
                  <th className="px-4 py-2 font-medium">Black</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {/* Parse history pairs */}
                {Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, i) => (
                  <tr key={i} className="hover:bg-slate-100 dark:hover:bg-slate-800/50 cursor-pointer">
                    <td className="px-4 py-2 bg-slate-100 dark:bg-[#1a1f29] text-slate-500 text-xs font-mono">{i + 1}.</td>
                    <td className="px-4 py-2 font-medium hover:text-[#1152d4]">
                      {moveHistory[i * 2] ? `${moveHistory[i * 2].from}→${moveHistory[i * 2].to}` : ''}
                    </td>
                    <td className="px-4 py-2 font-medium hover:text-[#1152d4]">
                      {moveHistory[i * 2 + 1] ? `${moveHistory[i * 2 + 1].from}→${moveHistory[i * 2 + 1].to}` : ''}
                    </td>
                  </tr>
                ))}
                {moveHistory.length === 0 && (
                  <tr className="h-10">
                      <td colSpan={3} className="text-center text-slate-500 italic py-4">Game Start</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Game Controls */}
          <div className="p-4 bg-white dark:bg-[#111318] border-t border-slate-200 dark:border-slate-800 space-y-4">
            {/* Analysis/Replay Controls */}
            <div className="flex items-center justify-center gap-2 py-2 rounded-lg bg-slate-100 dark:bg-[#1e232e]">
              <button className="p-2 text-slate-400 hover:text-[#1152d4] dark:hover:text-white"><span className="material-symbols-outlined text-xl">first_page</span></button>
              <button className="p-2 text-slate-400 hover:text-[#1152d4] dark:hover:text-white"><span className="material-symbols-outlined text-xl">chevron_left</span></button>
              <button className="p-2 text-slate-400 hover:text-[#1152d4] dark:hover:text-white"><span className="material-symbols-outlined text-xl">chevron_right</span></button>
              <button className="p-2 text-slate-400 hover:text-[#1152d4] dark:hover:text-white"><span className="material-symbols-outlined text-xl">last_page</span></button>
              <button className="p-2 text-slate-400 hover:text-[#1152d4] dark:hover:text-white ml-2 border-l border-slate-200 dark:border-slate-700 pl-4"><span className="material-symbols-outlined text-xl">flip_camera_android</span></button>
            </div>
            
            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={handleResign} className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold transition-colors">
                <span className="material-symbols-outlined text-lg">flag</span> Resign
              </button>
              
              {/* Draw button logic */}
              {!drawOffer.pending && (
                <button onClick={handleOfferDraw} className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold transition-colors">
                  <span className="material-symbols-outlined text-lg">handshake</span> Offer Draw
                </button>
              )}
              
              {drawOffer.pending && drawOffer.from === 'self' && (
                <button onClick={handleCancelDrawOffer} className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-amber-100 dark:bg-amber-900/30 hover:bg-amber-200 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-sm font-semibold transition-colors">
                  <span className="material-symbols-outlined text-lg">cancel</span> Cancel Offer
                </button>
              )}
            </div>
            
            {/* Analysis Toggle */}
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-medium text-slate-500">Local Analysis</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[#1152d4]"></div>
              </label>
            </div>
            
            {/* Chat Input */}
            <div className="relative">
              <input type="text" className="w-full bg-slate-50 dark:bg-[#1a1f29] border border-slate-200 dark:border-slate-700 rounded-lg py-2.5 px-3 pl-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1152d4]/50 placeholder:text-slate-400" placeholder="Send a message..." />
              <button className="absolute right-2 top-2 text-slate-400 hover:text-[#1152d4]">
                <span className="material-symbols-outlined text-xl">send</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </Layout>
  );
};

export default ActiveGame;
