import { formatGlickoRank } from "../utils/glicko2.js";
import Player from "../models/player.model.js";

export class LeaderboardService {
  static async getLeaderboard(playerId, limit = 100) {
    const topPlayers = await Player.find({})
      .sort({ rating: -1 })
      .limit(limit)
      .select("name rating ratingDeviation ratingVolatility rank level win loss coin avatar")
      .lean();

    const normalizedTop = topPlayers.map((p) => ({
      ...p,
      rank: formatGlickoRank(p),
    }));

    let me = null;
    if (playerId) {
      const current = await Player.findById(playerId);
      if (current) {
        const betterCount = await Player.countDocuments({
          rating: { $gt: current.rating },
        });
        me = {
          player: { ...current.toObject(), rank: formatGlickoRank(current) },
          position: betterCount + 1,
        };
      }
    }

    return { topPlayers: normalizedTop, me };
  }

  static async getRankForPlayer(targetPlayerId) {
    const player = await Player.findById(targetPlayerId);
    if (!player) {
      throw new Error("Không tìm thấy người chơi");
    }
    const betterCount = await Player.countDocuments({
      rating: { $gt: player.rating },
    });
    return {
      player: { ...player.toObject(), rank: formatGlickoRank(player) },
      position: betterCount + 1,
    };
  }

  static async getFriendsLeaderboard(playerId) {
    const player = await Player.findById(playerId).select("friends rating");
    if (!player) {
      throw new Error("Không tìm thấy người chơi");
    }
    const friendIds = player.friends?.map((id) => id.toString()) || [];
    // gồm cả bản thân
    if (!friendIds.includes(playerId.toString())) {
      friendIds.push(playerId.toString());
    }
    if (friendIds.length === 0) {
      return { friends: [] };
    }
    const friends = await Player.find({ _id: { $in: friendIds } })
      .sort({ rating: -1 })
      .select("name rating ratingDeviation ratingVolatility rank level win loss coin avatar")
      .lean();

    const normalized = friends.map((p) => ({
      ...p,
      rank: formatGlickoRank(p),
    }));

    return { friends: normalized };
  }
}

export default LeaderboardService;
