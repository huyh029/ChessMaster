# Debug Game Issue

## Vấn đề
Game không chơi được sau khi thêm time control cho local mode.

## Debug Steps

### 1. Kiểm tra Console Logs
Mở Developer Tools (F12) và xem Console tab khi:
1. Chọn Local mode trong NewMatchPage
2. Chọn time control (ví dụ: Blitz)
3. Click "Start Game"
4. Thử click vào chess board

**Expected logs:**
```
NewMatchPage: Starting local game with data: {type: "local", timeLimit: 3, side: "random"}
ActiveGame: Loading match context: {"type":"local","timeLimit":3,"side":"random"}
ActiveGame: TimeLimit from context: 3
ActiveGame: Setting timed game: 180 seconds
ActiveGame: Square clicked: e2 Game status: playing Turn: w
```

### 2. Kiểm tra LocalStorage
Trong Console, chạy:
```javascript
localStorage.getItem("currentMatch")
```

**Expected result:**
```json
{"type":"local","timeLimit":3,"side":"random"}
```

### 3. Các vấn đề có thể xảy ra

#### A. Timer Logic Issue
- Nếu timer bị set sai, game có thể kết thúc ngay lập tức
- Check console logs để xem timer được set như thế nào

#### B. Game Status Issue  
- Nếu gameStatus không phải 'playing', clicks sẽ bị ignore
- Check console logs khi click vào board

#### C. Board Orientation Issue
- Nếu playerColor() return sai, board có thể bị lộn ngược
- Check xem pieces có hiển thị đúng không

#### D. Match Context Issue
- Nếu localStorage không có data hoặc bị corrupt
- Check localStorage content

### 4. Quick Fixes

#### Fix 1: Reset localStorage
```javascript
localStorage.removeItem("currentMatch")
```
Sau đó thử tạo game mới.

#### Fix 2: Force Default Timer
Nếu timer bị lỗi, có thể tạm thời hardcode:
- Mở ActiveGame.tsx
- Tìm dòng `setInitialTimeLimit(timeInSeconds)`
- Thay bằng `setInitialTimeLimit(600)` (10 phút)

#### Fix 3: Check Game Status
Trong ActiveGame, thêm button debug:
```jsx
<button onClick={() => console.log("Game state:", {
  gameStatus,
  initialTimeLimit,
  whiteTimer,
  blackTimer,
  turn: game.turn(),
  fen: game.fen()
})}>
  Debug Game State
</button>
```

### 5. Test Cases

1. **Unlimited Local Game**:
   - Chọn Local + Unlimited
   - Timer should show "∞"
   - Game should be playable

2. **Timed Local Game**:
   - Chọn Local + Blitz (3 min)
   - Timer should show "3:00"
   - Countdown should work
   - Game should be playable

3. **Bot Game** (để so sánh):
   - Chọn Computer + any time
   - Should work normally

### 6. Rollback Plan

Nếu không fix được, có thể rollback bằng cách:
1. Restore logic cũ trong NewMatchPage:
```javascript
if (opponent === 'local') {
  setTimeControl('unlimited');
}
```

2. Disable time controls cho local:
```javascript
disabled={opponent === 'local'}
```

3. Restore timer logic cũ trong ActiveGame:
```javascript
const [whiteTimer, setWhiteTimer] = useState(600);
const [blackTimer, setBlackTimer] = useState(600);
// Remove all timeLimit logic
```

## Expected Behavior

- Local games should work với tất cả time controls
- Timer should countdown correctly (hoặc show ∞ cho unlimited)
- Board clicks should work normally
- Game should end khi checkmate/stalemate (không phải timeout ngay lập tức)