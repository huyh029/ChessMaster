
import React from 'react';
import { Chess, Square as ChessSquare } from 'chess.js';
import ChessPiece from './ChessPiece';
import { BOARD_THEMES } from '../utils/gameAssets';

interface ChessBoardProps {
  game: Chess;
  boardId: string;
  pieceId: string;
  selectedSquare: ChessSquare | null;
  optionSquares: ChessSquare[];
  lastMoveSquares: ChessSquare[];
  onSquareClick: (square: ChessSquare) => void;
  orientation?: 'white' | 'black';
}

const ChessBoard: React.FC<ChessBoardProps> = ({ 
  game, 
  boardId, 
  pieceId, 
  selectedSquare, 
  optionSquares, 
  lastMoveSquares,
  onSquareClick,
  orientation = 'white'
}) => {
  const board = game.board(); 
  const theme = BOARD_THEMES[boardId] || BOARD_THEMES['wood'];

  // Generate grid based on orientation
  const rows = orientation === 'white' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const cols = orientation === 'white' ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'];

  // Helper to get piece at specific square from chess.js board array
  // Note: chess.js board() always returns rank 8 to 1, file a to h.
  // We need to map our visual loop to the data correctly.
  const getPieceAt = (square: ChessSquare) => {
    // This is inefficient but safe for the visual loop
    return game.get(square);
  };

  return (
    <div className={`w-full aspect-square relative rounded shadow-2xl ring-4 select-none overflow-hidden ${boardId === 'neon' ? 'ring-cyan-500/50' : 'ring-slate-200 dark:ring-slate-800'}`}>
      
      {/* Background Image Layer (for Glass/Texture themes) */}
      {theme.image && (
        <div className="absolute inset-0 bg-cover bg-center opacity-50 z-0" style={{ backgroundImage: `url(${theme.image})` }}></div>
      )}

      {/* Coordinates Labels Left */}
      <div className="absolute left-0.5 top-0 bottom-0 flex flex-col justify-around text-[10px] font-bold text-slate-500/80 z-20 pointer-events-none h-full py-2">
        {rows.map(r => <span key={r} className={boardId === 'neon' ? 'text-cyan-500' : ''}>{r}</span>)}
      </div>
      {/* Coordinates Labels Bottom */}
      <div className="absolute bottom-0.5 left-0 right-0 flex justify-around text-[10px] font-bold text-slate-500/80 z-20 pointer-events-none w-full px-2 pl-4">
        {cols.map(c => <span key={c} className={boardId === 'neon' ? 'text-cyan-500' : ''}>{c}</span>)}
      </div>
      
      {/* The Grid */}
      <div className="grid grid-cols-8 grid-rows-8 h-full w-full relative z-10">
        {rows.map((row, rowIndex) => 
          cols.map((col, colIndex) => {
            const squareId = `${col}${row}` as ChessSquare;
            // Determine Color
            // Logic: (rowIndex + colIndex) % 2 === 0 works if we start from a8. 
            // We need to be careful with orientation.
            // Standard chess coloring: a1 is black (dark).
            const fileIdx = col.charCodeAt(0) - 'a'.charCodeAt(0);
            const rankIdx = row - 1;
            const isLight = (fileIdx + rankIdx) % 2 !== 0;

            const isSelected = selectedSquare === squareId;
            const isOption = optionSquares.includes(squareId);
            const isLastMove = lastMoveSquares.includes(squareId);
            const piece = getPieceAt(squareId);

            // Castling Hint Logic
            let isCastlingMove = false;
            if (selectedSquare && isOption) {
               const selectedPiece = getPieceAt(selectedSquare);
               if (selectedPiece && selectedPiece.type === 'k') {
                  if (Math.abs(selectedSquare.charCodeAt(0) - squareId.charCodeAt(0)) > 1) {
                     isCastlingMove = true;
                  }
               }
            }

            return (
              <div 
                  key={squareId}
                  onClick={() => onSquareClick(squareId)}
                  className={`
                    flex items-center justify-center relative cursor-pointer transition-colors duration-150
                    ${isLight ? theme.light : theme.dark}
                    ${isSelected ? 'ring-inset ring-4 ring-yellow-400/50 !bg-yellow-200/40' : ''}
                    ${isLastMove && !isSelected ? 'bg-yellow-200/30' : ''}
                  `}
              >
                {/* Move Hint Dot */}
                {isOption && !piece && (
                  <div className={`rounded-full ${boardId === 'neon' ? 'bg-cyan-400 shadow-[0_0_10px_#0ff]' : 'bg-black/20 dark:bg-black/30'} ${isCastlingMove ? 'size-4 ring-2 ring-black/10' : 'size-3'}`}></div>
                )}
                
                {/* Capture Hint Ring */}
                {isOption && piece && (
                  <div className={`absolute inset-0 ring-inset ring-4 rounded-full ${boardId === 'neon' ? 'ring-red-500 shadow-[0_0_15px_#f00]' : 'ring-black/10'}`}></div>
                )}

                {/* Chess Piece */}
                {piece && (
                  <ChessPiece 
                    type={piece.type} 
                    color={piece.color} 
                    setId={pieceId} 
                    size="large" 
                  />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ChessBoard;
