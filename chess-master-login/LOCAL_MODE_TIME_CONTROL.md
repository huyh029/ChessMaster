# Local Mode Time Control Implementation

## Thay đổi đã thực hiện

### 1. NewMatchPage.tsx
- **Loại bỏ disable time controls** cho local mode
- **Cập nhật thông báo**: Thay đổi từ "Local games are untimed" thành "Local games support all time controls"
- **Loại bỏ force unlimited**: Không còn tự động set `timeControl = 'unlimited'` khi chọn local mode
- **Truyền timeLimit**: Thêm `timeLimit` và `side` vào localStorage khi start local game

### 2. ActiveGame.tsx
- **Đọc timeLimit từ localStorage**: Load time control từ match context
- **Hỗ trợ unlimited time**: Xử lý `timeLimit = -1` cho unlimited games
- **Timer logic**: Skip timer countdown cho unlimited games
- **Timeout handling**: Thêm logic xử lý khi hết thời gian (treat as resignation)
- **Format time**: Hiển thị `∞` cho unlimited time
- **Reset timer**: Sử dụng `initialTimeLimit` khi reset game

## Cách hoạt động

### Time Control Options:
1. **Bullet** - 1 phút
2. **Blitz** - 3 phút  
3. **Rapid** - 10 phút
4. **Classical** - 30 phút
5. **Unlimited** - Không giới hạn thời gian

### Local Mode Flow:
1. User chọn "Local (Pass & Play)"
2. Chọn time control (tất cả options đều available)
3. Chọn side (white/random/black)
4. Click "Start Game"
5. Game bắt đầu với time control đã chọn

### Data Flow:
```javascript
// NewMatchPage -> localStorage
{
  type: "local",
  timeLimit: mapTimeToMinutes(), // 1, 3, 10, 30, or -1
  side: "white" | "random" | "black"
}

// ActiveGame -> đọc từ localStorage
const timeLimit = matchContext.current.timeLimit;
if (timeLimit > 0) {
  // Set timer = timeLimit * 60 seconds
} else if (timeLimit === -1) {
  // Set unlimited time (no countdown)
}
```

### Timer Display:
- **Timed games**: Hiển thị MM:SS format (ví dụ: "10:00", "0:30")
- **Unlimited games**: Hiển thị "∞" symbol
- **Active player**: Timer có highlight màu xanh
- **Timeout**: Khi timer về 0, game kết thúc (treated as resignation)

## Testing

### Test Cases:
1. **Bullet Local Game**:
   - Chọn Local + Bullet (1 min)
   - Verify timer starts at 1:00
   - Verify countdown works
   - Verify timeout ends game

2. **Unlimited Local Game**:
   - Chọn Local + Unlimited
   - Verify timer shows "∞"
   - Verify no countdown
   - Game can continue indefinitely

3. **Game Reset**:
   - Start any timed local game
   - Let some time pass
   - Reset game
   - Verify timer resets to original time

4. **Side Selection**:
   - Test white/black/random side selection
   - Verify board orientation (if implemented)

## Notes

- Local mode giờ đây hoàn toàn tương đương với online mode về time controls
- Timeout được xử lý như resignation để đơn giản
- Timer chỉ chạy khi `gameStatus === 'playing'`
- Unlimited time không có countdown, cho phép chơi không giới hạn
- Reset game sẽ restore timer về thời gian ban đầu