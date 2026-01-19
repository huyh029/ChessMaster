// Avatar generator utility
// Sử dụng các dịch vụ avatar miễn phí để tạo avatar ngẫu nhiên

const avatarServices = [
  // DiceBear API - tạo avatar SVG đẹp
  {
    name: 'dicebear-avataaars',
    generateUrl: (seed) => `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`
  },
  {
    name: 'dicebear-bottts',
    generateUrl: (seed) => `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`
  },
  {
    name: 'dicebear-personas',
    generateUrl: (seed) => `https://api.dicebear.com/7.x/personas/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`
  },
  // Robohash - robot avatars
  {
    name: 'robohash',
    generateUrl: (seed) => `https://robohash.org/${seed}?set=set1&size=200x200`
  },
  // UI Avatars - text-based avatars
  {
    name: 'ui-avatars',
    generateUrl: (seed) => {
      const colors = ['3B82F6', '10B981', 'F59E0B', 'EF4444', '8B5CF6', 'F97316', '06B6D4', 'EC4899'];
      const color = colors[seed.length % colors.length];
      const name = seed.substring(0, 2).toUpperCase();
      return `https://ui-avatars.com/api/?name=${name}&background=${color}&color=fff&size=200&font-size=0.6`;
    }
  }
];

/**
 * Tạo avatar mặc định cho user
 * @param {string} userName - Tên user
 * @returns {string} URL của avatar mặc định
 */
export const generateDefaultAvatar = (userName = 'User') => {
  const initials = userName.substring(0, 2).toUpperCase();
  const colors = ['3B82F6', '10B981', 'F59E0B', 'EF4444', '8B5CF6', 'F97316', '06B6D4', 'EC4899'];
  const color = colors[userName.length % colors.length];
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${color}&color=fff&size=200&font-size=0.6`;
};

/**
 * Tạo avatar ngẫu nhiên cho user
 * @param {string} userId - ID của user để làm seed
 * @param {string} userName - Tên user để làm fallback
 * @returns {string} URL của avatar
 */
export const generateRandomAvatar = (userId, userName = 'User') => {
  // Sử dụng userId làm seed để đảm bảo avatar nhất quán cho mỗi user
  const seed = userId || userName || Math.random().toString(36).substring(7);
  
  // Chọn ngẫu nhiên một service dựa trên seed
  const serviceIndex = seed.length % avatarServices.length;
  const service = avatarServices[serviceIndex];
  
  return service.generateUrl(seed);
};

/**
 * Tạo nhiều avatar options cho user chọn
 * @param {string} userId - ID của user
 * @param {string} userName - Tên user
 * @param {number} count - Số lượng avatar cần tạo (default: 6)
 * @returns {Array} Mảng các URL avatar
 */
export const generateAvatarOptions = (userId, userName = 'User', count = 6) => {
  const avatars = [];
  const baseSeed = userId || userName || 'default';
  
  for (let i = 0; i < count; i++) {
    const seed = `${baseSeed}-${i}`;
    const serviceIndex = i % avatarServices.length;
    const service = avatarServices[serviceIndex];
    
    avatars.push({
      id: i,
      url: service.generateUrl(seed),
      service: service.name
    });
  }
  
  return avatars;
};

export default {
  generateDefaultAvatar,
  generateRandomAvatar,
  generateAvatarOptions
};