import React, { useState, useEffect } from "react";
import { playerApi, AvatarOption } from "../utils/api";

interface AvatarSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatar?: string;
  onAvatarUpdate: (newAvatar: string) => void;
}

const AvatarSelector: React.FC<AvatarSelectorProps> = ({
  isOpen,
  onClose,
  currentAvatar,
  onAvatarUpdate,
}) => {
  const [avatarOptions, setAvatarOptions] = useState<AvatarOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadAvatarOptions();
    }
  }, [isOpen]);

  const loadAvatarOptions = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    setLoading(true);
    setError(null);
    try {
      const response = await playerApi.getAvatarOptions(token);
      setAvatarOptions(response.avatars || []);
    } catch (err: any) {
      setError(err?.message || "Không thể tải danh sách avatar");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAvatar = async (avatarUrl: string) => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    setUpdating(true);
    setError(null);
    try {
      await playerApi.updateAvatar(avatarUrl, token);
      onAvatarUpdate(avatarUrl);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Không thể cập nhật avatar");
    } finally {
      setUpdating(false);
    }
  };

  const handleGenerateNew = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    setGenerating(true);
    setError(null);
    try {
      const response = await playerApi.generateNewAvatar(token);
      onAvatarUpdate(response.avatar);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Không thể tạo avatar mới");
    } finally {
      setGenerating(false);
    }
  };

  const handleResetToDefault = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    setResetting(true);
    setError(null);
    try {
      const response = await playerApi.resetToDefaultAvatar(token);
      onAvatarUpdate(response.avatar);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Không thể reset avatar");
    } finally {
      setResetting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-[#181b21] rounded-xl border border-[#282e39] max-w-2xl w-full max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#282e39]">
          <h2 className="text-xl font-bold text-white">Chọn Avatar</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {error && (
            <div className="bg-red-500/10 border border-red-500/40 text-red-200 text-sm px-4 py-2 rounded-lg mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-slate-400">Đang tải...</div>
            </div>
          ) : (
            <>
              {/* Action Buttons */}
              <div className="mb-6 space-y-3">
                <button
                  onClick={handleGenerateNew}
                  disabled={generating || updating || resetting}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#1152d4] hover:bg-[#1152d4]/90 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">refresh</span>
                  {generating ? "Đang tạo..." : "Tạo Avatar Ngẫu Nhiên Mới"}
                </button>
                
                <button
                  onClick={handleResetToDefault}
                  disabled={generating || updating || resetting}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-600 hover:bg-slate-500 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">person</span>
                  {resetting ? "Đang reset..." : "Dùng Avatar Mặc Định"}
                </button>
              </div>

              {/* Avatar Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {avatarOptions.map((avatar) => (
                  <div
                    key={avatar.id}
                    className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                      currentAvatar === avatar.url
                        ? "border-[#1152d4] ring-2 ring-[#1152d4]/30"
                        : "border-[#282e39] hover:border-[#1152d4]/50"
                    }`}
                    onClick={() => handleSelectAvatar(avatar.url)}
                  >
                    <div className="aspect-square">
                      <img
                        src={avatar.url}
                        alt={`Avatar ${avatar.id}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = `https://ui-avatars.com/api/?name=U&background=3B82F6&color=fff&size=200&font-size=0.6`;
                        }}
                      />
                    </div>
                    
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      {currentAvatar === avatar.url && (
                        <div className="bg-[#1152d4] text-white p-1 rounded-full">
                          <span className="material-symbols-outlined text-[16px]">check</span>
                        </div>
                      )}
                    </div>

                    {/* Service Label */}
                    <div className="absolute bottom-1 left-1 bg-black/70 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                      {avatar.service}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-6 border-t border-[#282e39]">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-400 hover:text-white transition-colors"
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  );
};

export default AvatarSelector;