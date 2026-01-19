# Hướng dẫn cài đặt Avatar ngẫu nhiên

## Tính năng

Hệ thống avatar cho phép:
- **Avatar mặc định**: User mới sẽ có avatar mặc định dựa trên tên (màu sắc khác nhau)
- **Avatar tùy chỉnh**: User có thể chọn từ nhiều avatar options khác nhau
- **Tạo avatar ngẫu nhiên**: User có thể tạo avatar ngẫu nhiên mới
- **Reset về mặc định**: User có thể quay lại dùng avatar mặc định
- Avatar được hiển thị ở profile, danh sách bạn bè, leaderboard

## Các dịch vụ avatar được sử dụng

1. **DiceBear API** - Avatar SVG đẹp với nhiều style
   - avataaars: Avatar kiểu cartoon
   - bottts: Avatar kiểu robot
   - personas: Avatar kiểu minimalist

2. **Robohash** - Avatar robot độc đáo

3. **UI Avatars** - Avatar text-based với màu sắc

## Cài đặt

### 1. Cập nhật database cho users hiện có

Chạy script để cập nhật avatar field cho các user đã tồn tại (sẽ dùng avatar mặc định):

```bash
cd be
node scripts/updateAvatars.js
```

Nếu muốn tạo avatar ngẫu nhiên cho tất cả users hiện có:

```bash
cd be
node scripts/generateRandomAvatars.js
```

### 2. API Endpoints mới

- `GET /api/players/avatar/options` - Lấy danh sách avatar options
- `PUT /api/players/avatar` - Cập nhật avatar
- `POST /api/players/avatar/generate` - Tạo avatar ngẫu nhiên mới
- `DELETE /api/players/avatar` - Reset về avatar mặc định

### 3. Frontend

Avatar selector modal đã được thêm vào UserProfile component. User có thể:
- Click vào icon camera trên avatar để mở modal
- Chọn từ 8 avatar options khác nhau
- Click "Tạo Avatar Ngẫu Nhiên Mới" để tạo avatar mới
- Click "Dùng Avatar Mặc Định" để reset về avatar mặc định

## Cách hoạt động

1. **User mới**: Khi đăng ký, avatar field = null → sử dụng avatar mặc định
2. **Avatar mặc định**: Được tạo dựa trên tên user với màu sắc khác nhau
3. **Avatar tùy chỉnh**: User có thể chọn/tạo avatar → lưu URL vào database
4. **Virtual field**: Model có `avatarUrl` virtual field trả về avatar hoặc default
5. **Frontend**: Hiển thị avatar với fallback nếu load lỗi

## Tùy chỉnh

Để thêm dịch vụ avatar mới, chỉnh sửa file `be/src/utils/avatarGenerator.js`:

```javascript
const avatarServices = [
  {
    name: 'service-name',
    generateUrl: (seed) => `https://avatar-service.com/${seed}`
  }
];
```

## Lưu ý

- Avatar URLs là external links, không lưu file trên server
- Các dịch vụ avatar đều miễn phí và không cần API key
- Avatar được cache bởi browser để tăng performance
