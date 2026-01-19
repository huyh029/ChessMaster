# Emergency Rollback - Local Mode Fix

## Vấn đề hiện tại
Local mode không chơi được sau khi thêm time control.

## Quick Fix Options

### Option 1: Disable Time Control cho Local Mode
Rollback về logic cũ trong NewMatchPage:

```javascript
// In NewMatchPage.tsx - renderTimeControls()
{opponent === 'local' && (
  <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 px-1">
    <span className="material-symbols-outlined text-base text-amber-500">info</span>
    Local pass-and-play games are untimed. Clock settings are disabled.
  </div>
)}

// Disable all time control buttons for local
disabled={opponent === 'local'}

// Force unlimited time
useEffect(() => {
  if (opponent === 'local') {
    setTimeControl('unlimited');
  }
}, [opponent]);
```

### Option 2: Simplify ActiveGame Logic
Trong ActiveGame.tsx, replace onSquareClick với simple version:

```javascript
function onSquareClick(square: ChessSquare) {
  if (gameStatus !== 'playing') return;
  
  // Simple logic for all modes
  if (selectedSquare === square) {
    setSelectedSquare(null);
    setOptionSquares([]);
    return;
  }

  if (selectedSquare) {
    const moves = game.moves({ square: selectedSquare, verbose: true });
    const foundMove = moves.find((m) => m.to === square);
    if (foundMove) {
      executeMove({ from: selectedSquare, to: square });
      return;
    }
  }

  const piece = game.get(square);
  if (piece && piece.color === game.turn()) {
    setSelectedSquare(square);
    const moves = game.moves({ square, verbose: true });
    setOptionSquares(moves.map((m) => m.to));
  } else {
    setSelectedSquare(null);
    setOptionSquares([]);
  }
}
```

### Option 3: Remove Timer Logic
Trong ActiveGame.tsx:

```javascript
// Remove all timer logic
const [whiteTimer, setWhiteTimer] = useState(600);
const [blackTimer, setBlackTimer] = useState(600);
// Remove initialTimeLimit state
// Remove timer useEffect
// Remove timeout logic
```

## Current Debug Status

### Debug Buttons Added:
1. **Debug State** - Shows complete game state
2. **Reset Game** - Resets to initial position

### Console Logs Added:
- Square clicks
- Move execution
- Game state changes
- Match context loading

### Test Steps:
1. Start local game
2. Click "Debug State" button
3. Check console logs
4. Try clicking pieces
5. Use "Reset Game" if needed

## Expected Working State

Local mode should:
- ✅ Allow piece selection (any color)
- ✅ Show valid moves (green dots)
- ✅ Execute moves when clicking valid squares
- ✅ Switch turns after moves
- ✅ Handle promotion dialog
- ✅ Detect checkmate/stalemate

## If Still Broken

### Immediate Rollback:
1. Revert NewMatchPage to force unlimited for local
2. Revert ActiveGame timer logic
3. Simplify onSquareClick to basic version
4. Remove all complex match type checks

### Files to Rollback:
- `chess-master-login/components/NewMatchPage.tsx`
- `chess-master-login/components/ActiveGame.tsx`

### Backup Working Version:
Save current working bot/online modes before making changes to local mode.