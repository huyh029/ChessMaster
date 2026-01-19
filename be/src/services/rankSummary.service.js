import Player from "../models/player.model.js";
import { ensureGlickoState, formatGlickoRank } from "../utils/glicko2.js";

export const buildRankSummary = (player) => {
  const state = ensureGlickoState({
    rating: player?.rating,
    ratingDeviation: player?.ratingDeviation,
    ratingVolatility: player?.ratingVolatility,
  });
  return {
    rating: state.rating,
    ratingDeviation: state.ratingDeviation,
    ratingVolatility: state.ratingVolatility,
    label: formatGlickoRank(state),
  };
};

export const applyRankSummaryToPlayer = async (playerId) => {
  const player = await Player.findById(playerId);
  if (!player) return null;
  const summary = buildRankSummary(player);
  player.rank = summary.label;
  player.rating = summary.rating;
  player.ratingDeviation = summary.ratingDeviation;
  player.ratingVolatility = summary.ratingVolatility;
  await player.save();
  return { playerId: player._id.toString(), ...summary };
};

// Use this to normalize rank labels for all players (e.g., after a season reset)
export const refreshAllPlayerRanks = async () => {
  const players = await Player.find({});
  let updated = 0;
  for (const p of players) {
    const summary = buildRankSummary(p);
    p.rank = summary.label;
    p.rating = summary.rating;
    p.ratingDeviation = summary.ratingDeviation;
    p.ratingVolatility = summary.ratingVolatility;
    await p.save();
    updated += 1;
  }
  return { updated };
};
