import Player from "../models/player.model.js";

export class LeaderboardController {
  // Get leaderboard for all time controls
  static async getAllLeaderboards(req, res) {
    try {
      const { limit = 50, page = 1 } = req.query;
      const skip = (page - 1) * limit;

      const timeControls = ['bullet', 'blitz', 'rapid', 'classical', 'unlimited'];
      const leaderboards = {};

      for (const timeControl of timeControls) {
        const players = await Player.find({
          [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 } // Minimum 1 game to appear on leaderboard
        })
        .select(`name avatar ratings.${timeControl} createdAt`)
        .sort({ [`ratings.${timeControl}.rating`]: -1 })
        .limit(parseInt(limit))
        .skip(skip);

        leaderboards[timeControl] = {
          timeControl,
          displayName: getTimeControlDisplayName(timeControl),
          players: players.map((player, index) => ({
            rank: skip + index + 1,
            id: player._id,
            name: player.name,
            avatar: player.avatarUrl,
            rating: player.ratings[timeControl]?.rating || 1500,
            ratingDeviation: player.ratings[timeControl]?.ratingDeviation || 350,
            gamesPlayed: player.ratings[timeControl]?.gamesPlayed || 0,
            wins: player.ratings[timeControl]?.wins || 0,
            losses: player.ratings[timeControl]?.losses || 0,
            draws: player.ratings[timeControl]?.draws || 0,
            winRate: calculateWinRate(
              player.ratings[timeControl]?.wins || 0,
              player.ratings[timeControl]?.losses || 0,
              player.ratings[timeControl]?.draws || 0
            ),
            lastPlayed: player.ratings[timeControl]?.lastPlayed,
            memberSince: player.createdAt
          }))
        };
      }

      return res.json({
        success: true,
        leaderboards,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          hasMore: leaderboards.bullet?.players?.length === parseInt(limit)
        }
      });
    } catch (err) {
      console.error('Get all leaderboards error:', err);
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // Get leaderboard for specific time control
  static async getLeaderboardByTimeControl(req, res) {
    try {
      const { timeControl } = req.params;
      const { limit = 50, page = 1 } = req.query;
      const skip = (page - 1) * limit;

      const validTimeControls = ['bullet', 'blitz', 'rapid', 'classical', 'unlimited'];
      if (!validTimeControls.includes(timeControl)) {
        return res.status(400).json({
          success: false,
          message: `Invalid time control. Valid options: ${validTimeControls.join(', ')}`
        });
      }

      const players = await Player.find({
        [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 } // Minimum 1 game
      })
      .select(`name avatar ratings.${timeControl} createdAt`)
      .sort({ [`ratings.${timeControl}.rating`]: -1 })
      .limit(parseInt(limit))
      .skip(skip);

      const totalPlayers = await Player.countDocuments({
        [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 }
      });

      const leaderboard = players.map((player, index) => ({
        rank: skip + index + 1,
        id: player._id,
        name: player.name,
        avatar: player.avatarUrl,
        rating: player.ratings[timeControl]?.rating || 1500,
        ratingDeviation: player.ratings[timeControl]?.ratingDeviation || 350,
        gamesPlayed: player.ratings[timeControl]?.gamesPlayed || 0,
        wins: player.ratings[timeControl]?.wins || 0,
        losses: player.ratings[timeControl]?.losses || 0,
        draws: player.ratings[timeControl]?.draws || 0,
        winRate: calculateWinRate(
          player.ratings[timeControl]?.wins || 0,
          player.ratings[timeControl]?.losses || 0,
          player.ratings[timeControl]?.draws || 0
        ),
        lastPlayed: player.ratings[timeControl]?.lastPlayed,
        memberSince: player.createdAt
      }));

      return res.json({
        success: true,
        timeControl,
        displayName: getTimeControlDisplayName(timeControl),
        leaderboard,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalPlayers,
          totalPages: Math.ceil(totalPlayers / limit),
          hasMore: skip + players.length < totalPlayers
        }
      });
    } catch (err) {
      console.error('Get leaderboard by time control error:', err);
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // Get player's ranking in specific time control
  static async getPlayerRanking(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res.status(401).json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const { timeControl } = req.params;
      const validTimeControls = ['bullet', 'blitz', 'rapid', 'classical', 'unlimited'];
      
      if (!validTimeControls.includes(timeControl)) {
        return res.status(400).json({
          success: false,
          message: `Invalid time control. Valid options: ${validTimeControls.join(', ')}`
        });
      }

      const player = await Player.findById(playerId);
      if (!player) {
        return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
      }

      const playerRating = player.ratings[timeControl]?.rating || 1500;
      
      // Count players with higher rating
      const playersAbove = await Player.countDocuments({
        [`ratings.${timeControl}.rating`]: { $gt: playerRating },
        [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 }
      });

      // Get total qualified players
      const totalPlayers = await Player.countDocuments({
        [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 }
      });

      const rank = playersAbove + 1;
      const percentile = totalPlayers > 0 ? Math.round(((totalPlayers - rank + 1) / totalPlayers) * 100) : 0;

      return res.json({
        success: true,
        timeControl,
        displayName: getTimeControlDisplayName(timeControl),
        player: {
          id: player._id,
          name: player.name,
          avatar: player.avatarUrl,
          rating: playerRating,
          ratingDeviation: player.ratings[timeControl]?.ratingDeviation || 350,
          gamesPlayed: player.ratings[timeControl]?.gamesPlayed || 0,
          wins: player.ratings[timeControl]?.wins || 0,
          losses: player.ratings[timeControl]?.losses || 0,
          draws: player.ratings[timeControl]?.draws || 0,
          winRate: calculateWinRate(
            player.ratings[timeControl]?.wins || 0,
            player.ratings[timeControl]?.losses || 0,
            player.ratings[timeControl]?.draws || 0
          ),
          lastPlayed: player.ratings[timeControl]?.lastPlayed,
          rank,
          percentile,
          totalPlayers
        }
      });
    } catch (err) {
      console.error('Get player ranking error:', err);
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  // Get player's rankings across all time controls
  static async getPlayerAllRankings(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res.status(401).json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const player = await Player.findById(playerId);
      if (!player) {
        return res.status(404).json({ success: false, message: "Không tìm thấy người chơi" });
      }

      const timeControls = ['bullet', 'blitz', 'rapid', 'classical', 'unlimited'];
      const rankings = {};

      for (const timeControl of timeControls) {
        const playerRating = player.ratings[timeControl]?.rating || 1500;
        const gamesPlayed = player.ratings[timeControl]?.gamesPlayed || 0;

        if (gamesPlayed >= 1) {
          // Count players with higher rating
          const playersAbove = await Player.countDocuments({
            [`ratings.${timeControl}.rating`]: { $gt: playerRating },
            [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 }
          });

          // Get total qualified players
          const totalPlayers = await Player.countDocuments({
            [`ratings.${timeControl}.gamesPlayed`]: { $gte: 1 }
          });

          const rank = playersAbove + 1;
          const percentile = totalPlayers > 0 ? Math.round(((totalPlayers - rank + 1) / totalPlayers) * 100) : 0;

          rankings[timeControl] = {
            timeControl,
            displayName: getTimeControlDisplayName(timeControl),
            rating: playerRating,
            ratingDeviation: player.ratings[timeControl]?.ratingDeviation || 350,
            gamesPlayed,
            wins: player.ratings[timeControl]?.wins || 0,
            losses: player.ratings[timeControl]?.losses || 0,
            draws: player.ratings[timeControl]?.draws || 0,
            winRate: calculateWinRate(
              player.ratings[timeControl]?.wins || 0,
              player.ratings[timeControl]?.losses || 0,
              player.ratings[timeControl]?.draws || 0
            ),
            lastPlayed: player.ratings[timeControl]?.lastPlayed,
            rank,
            percentile,
            totalPlayers
          };
        } else {
          rankings[timeControl] = {
            timeControl,
            displayName: getTimeControlDisplayName(timeControl),
            rating: playerRating,
            ratingDeviation: player.ratings[timeControl]?.ratingDeviation || 350,
            gamesPlayed,
            wins: player.ratings[timeControl]?.wins || 0,
            losses: player.ratings[timeControl]?.losses || 0,
            draws: player.ratings[timeControl]?.draws || 0,
            winRate: 0,
            lastPlayed: player.ratings[timeControl]?.lastPlayed,
            rank: null,
            percentile: null,
            totalPlayers: null,
            message: "Cần chơi ít nhất 1 trận để xuất hiện trên bảng xếp hạng"
          };
        }
      }

      return res.json({
        success: true,
        player: {
          id: player._id,
          name: player.name,
          avatar: player.avatarUrl
        },
        rankings
      });
    } catch (err) {
      console.error('Get player all rankings error:', err);
      return res.status(500).json({ success: false, message: err.message });
    }
  }
}

// Helper functions
function getTimeControlDisplayName(timeControl) {
  const names = {
    bullet: 'Bullet (1 phút)',
    blitz: 'Blitz (3 phút)',
    rapid: 'Rapid (5-10 phút)',
    classical: 'Classical (15+ phút)',
    unlimited: 'Unlimited (Không giới hạn)'
  };
  return names[timeControl] || timeControl;
}

function calculateWinRate(wins, losses, draws) {
  const total = wins + losses + draws;
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
}

export default LeaderboardController;