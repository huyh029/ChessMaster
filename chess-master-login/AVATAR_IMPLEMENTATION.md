# Avatar Implementation - Frontend Summary

## Đã cập nhật

### Components sử dụng Avatar component:

1. **UserProfile.tsx** ✅
   - Avatar chính của user (profile header)
   - Danh sách bạn bè (friends list)
   - Lời mời kết bạn (friend requests - inbox)
   - Lời mời đã gửi (sent requests - outbox)

2. **LeaderboardPage.tsx** ✅
   - Top 3 players (podium)
   - Danh sách leaderboard

3. **NewMatchPage.tsx** ✅
   - Danh sách bạn bè để mời chơi
   - Avatar của bạn đã được mời

4. **PuzzlesPage.tsx** ✅
   - Leaderboard trong puzzle mode

5. **Layout.tsx** ✅
   - Sidebar user info (desktop)
   - Mobile header user avatar
   - Hiển thị tên user thực tế thay vì "ChallengerOne"

6. **Avatar.tsx** ✅
   - Component tái sử dụng với avatar mặc định
   - Tự động fallback nếu avatar không load được
   - Hỗ trợ onClick handler

7. **AvatarSelector.tsx** ✅
   - Modal để chọn/tạo/reset avatar

### Context & State Management:

8. **UserContext.tsx** ✅
   - Context để chia sẻ user data giữa components
   - Tránh gọi API nhiều lần
   - Cung cấp updateUser function để sync avatar changes

9. **App.tsx** ✅
   - Wrap authenticated views với UserProvider
   - Quản lý user state globally

## Components có hardcoded avatars (mock data)

Các component sau sử dụng hardcoded avatars cho mock/demo data. Có thể cập nhật sau nếu cần:

1. **WatchPage.tsx** - Mock streaming data
2. **AnalysisPage.tsx** - Mock game analysis data
3. **PuzzlesPage.tsx** - Mock leaderboard data (đã cập nhật display nhưng data vẫn hardcoded)

## Components không cần avatar

1. **Header.tsx** - Không hiển thị user info (chỉ dùng cho login page)
2. **GameHome.tsx** - Không hiển thị avatar
3. **MatchHistoryPage.tsx** - Không hiển thị avatar
4. **ActiveGame.tsx** - Không hiển thị avatar
5. **ChessBoard.tsx** - Game board component
6. **ChessPiece.tsx** - Chess piece component

## Cách hoạt động

### Avatar mặc định:
```typescript
const getDefaultAvatar = (userName: string) => {
  const initials = userName.substring(0, 2).toUpperCase();
  const colors = ['3B82F6', '10B981', 'F59E0B', 'EF4444', '8B5CF6', 'F97316', '06B6D4', 'EC4899'];
  const color = colors[userName.length % colors.length];
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${color}&color=fff&size=200&font-size=0.6`;
};
```

### Sử dụng Avatar component:
```tsx
<Avatar 
  src={user.avatar}  // URL từ database hoặc null
  name={user.name}   // Tên user để tạo fallback
  size="md"          // sm | md | lg | xl
  className=""       // Custom classes
/>
```

## API Endpoints

- `GET /api/players/me` - Lấy thông tin user (bao gồm avatar)
- `GET /api/players/avatar/options` - Lấy 8 avatar options
- `PUT /api/players/avatar` - Cập nhật avatar
- `POST /api/players/avatar/generate` - Tạo avatar ngẫu nhiên mới
- `DELETE /api/players/avatar` - Reset về avatar mặc định

## Testing

Để test avatar system:

1. Đăng ký user mới → Sẽ có avatar mặc định
2. Vào Profile → Click icon camera trên avatar
3. Chọn avatar từ danh sách hoặc tạo mới
4. Kiểm tra avatar hiển thị ở:
   - **Sidebar** (desktop) - Tên và avatar user
   - **Mobile header** - Avatar user
   - **Profile page** - Avatar chính và trong lists
   - **Friends list** - Avatar của bạn bè
   - **Leaderboard** - Avatar trong bảng xếp hạng
   - **New match page** - Avatar khi mời bạn chơi

## User Context

UserContext cung cấp:
- `user`: Thông tin user hiện tại
- `loading`: Trạng thái loading
- `error`: Lỗi nếu có
- `refreshUser()`: Reload user data
- `updateUser(data)`: Cập nhật user data locally

Khi avatar thay đổi, tất cả components sử dụng UserContext sẽ tự động cập nhật.

## Notes

- Avatar được lưu dưới dạng URL trong database
- Nếu avatar = null → Sử dụng avatar mặc định
- Avatar mặc định dựa trên tên user với màu sắc khác nhau
- Tất cả avatar đều có fallback nếu load lỗi
