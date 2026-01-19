import Player from "../models/player.model.js";
import { ensureGlickoState, formatGlickoRank } from "../utils/glicko2.js";
import { generateRandomAvatar, generateAvatarOptions } from "../utils/avatarGenerator.js";

export class PlayerController {
  static async getProfile(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res.status(401).json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const player = await Player.findById(playerId).select("-password");

      if (!player) {
        return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
      }

      ensureGlickoState(player);
      player.rank = formatGlickoRank(player);

      return res.json({ success: true, player });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // Lấy danh sách avatar options cho user chọn
  static async getAvatarOptions(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res.status(401).json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const player = await Player.findById(playerId);
      if (!player) {
        return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
      }

      const avatarOptions = generateAvatarOptions(playerId, player.name, 8);

      return res.json({ 
        success: true, 
        avatars: avatarOptions,
        currentAvatar: player.avatar
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // Cập nhật avatar
  static async updateAvatar(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res.status(401).json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const { avatarUrl } = req.body;
      if (!avatarUrl) {
        return res.status(400).json({ success: false, message: "Avatar URL là bắt buộc" });
      }

      const player = await Player.findById(playerId);
      if (!player) {
        return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
      }

      player.avatar = avatarUrl;
      await player.save();

      return res.json({ 
        success: true, 
        message: "Cập nhật avatar thành công",
        avatar: player.avatar
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // Tạo avatar ngẫu nhiên mới
  static async generateNewAvatar(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res.status(401).json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const player = await Player.findById(playerId);
      if (!player) {
        return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
      }

      // Tạo seed mới bằng cách thêm timestamp
      const newSeed = `${playerId}-${Date.now()}`;
      const newAvatar = generateRandomAvatar(newSeed, player.name);

      player.avatar = newAvatar;
      await player.save();

      return res.json({ 
        success: true, 
        message: "Tạo avatar mới thành công",
        avatar: player.avatar
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // Reset về avatar mặc định
  static async resetToDefaultAvatar(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res.status(401).json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const player = await Player.findById(playerId);
      if (!player) {
        return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
      }

      player.avatar = null; // Reset về null để dùng avatar mặc định
      await player.save();

      return res.json({ 
        success: true, 
        message: "Đã reset về avatar mặc định",
        avatar: player.avatarUrl // Sử dụng virtual field để lấy avatar mặc định
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}

export default PlayerController;