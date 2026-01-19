import React from "react";

interface AvatarProps {
  src?: string;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  onClick?: () => void;
}

const Avatar: React.FC<AvatarProps> = ({ src, name = "User", size = "md", className = "", onClick }) => {
  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm", 
    lg: "w-12 h-12 text-base",
    xl: "w-16 h-16 text-lg"
  };

  // Tạo avatar mặc định với màu sắc dựa trên tên
  const getDefaultAvatar = (userName: string) => {
    const initials = userName.substring(0, 2).toUpperCase();
    const colors = ['3B82F6', '10B981', 'F59E0B', 'EF4444', '8B5CF6', 'F97316', '06B6D4', 'EC4899'];
    const color = colors[userName.length % colors.length];
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${color}&color=fff&size=200&font-size=0.6`;
  };

  const fallbackAvatar = getDefaultAvatar(name);
  const displayAvatar = src || fallbackAvatar;

  return (
    <div 
      className={`${sizeClasses[size]} rounded-full overflow-hidden bg-primary/30 flex items-center justify-center ${className} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <img 
        src={displayAvatar} 
        alt={name} 
        className="w-full h-full object-cover"
        onError={(e) => {
          const target = e.target as HTMLImageElement;
          if (target.src !== fallbackAvatar) {
            target.src = fallbackAvatar;
          }
        }}
      />
    </div>
  );
};

export default Avatar;