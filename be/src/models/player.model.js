import mongoose from "mongoose";
import { generateDefaultAvatar } from "../utils/avatarGenerator.js";

const { Schema, model } = mongoose;

const inventorySchema = new Schema(
  {
    boards: [{ type: String }],
    pieces: [{ type: String }],
    effects: [{ type: String }],
    equipped: {
      board: { type: String, default: "classic" },
      piece: { type: String, default: "classic" },
      effect: { type: String, default: "none" },
    },
  },
  { _id: false }
);

const matchHistorySchema = new Schema(
  {
    batchId: { type: Schema.Types.ObjectId, ref: "Batch" },
    opponentId: { type: Schema.Types.ObjectId, ref: "Player" },
    mode: { type: String, enum: ["bot", "online", "local", "rank"] },
    timeLimit: { type: Number, default: 10 },
    result: { type: String, enum: ["win", "loss", "draw"] },
    reward: { type: Number, default: 0 },
    ratingChange: { type: Number, default: 0 },
    rating: { type: Number, default: null },
    ratingDeviation: { type: Number, default: null },
    ratingVolatility: { type: Number, default: null },
    finishedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// Rating schema for different time controls
const ratingSchema = new Schema(
  {
    rating: { type: Number, default: 1500 },
    ratingDeviation: { type: Number, default: 350 },
    ratingVolatility: { type: Number, default: 0.06 },
    gamesPlayed: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    draws: { type: Number, default: 0 },
    lastPlayed: { type: Date, default: null },
    rank: { type: String, default: "Glicko-2 1500 (RD 350)" },
  },
  { _id: false }
);

const playerSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar: { type: String, default: null },
    rank: { type: String, default: "Glicko-2 1500 (RD 350)" },
    level: { type: Number, default: 1 },
    coin: { type: Number, default: 0 },
    // Legacy fields for backward compatibility
    rating: { type: Number, default: 1500 },
    ratingDeviation: { type: Number, default: 350 },
    ratingVolatility: { type: Number, default: 0.06 },
    win: { type: Number, default: 0 },
    loss: { type: Number, default: 0 },
    reward: { type: Number, default: 0 },
    exp: { type: Number, default: 0 },
    // New rating system by time control
    ratings: {
      bullet: { type: ratingSchema, default: () => ({}) }, // 1 minute
      blitz: { type: ratingSchema, default: () => ({}) },  // 3 minutes
      rapid: { type: ratingSchema, default: () => ({}) },  // 5-10 minutes
      classical: { type: ratingSchema, default: () => ({}) }, // 15+ minutes
      unlimited: { type: ratingSchema, default: () => ({}) }, // No time limit
    },
    friends: [{ type: Schema.Types.ObjectId, ref: "Player" }],
    matchHistory: [matchHistorySchema],
    inventory: {
      type: inventorySchema,
      default: () => ({
        boards: ["classic"],
        pieces: ["classic"],
        effects: ["none"],
        equipped: { board: "classic", piece: "classic", effect: "none" },
      }),
    },
  },
  { timestamps: true }
);

playerSchema.virtual("winRate").get(function getWinRate() {
  const total = this.win + this.loss;
  if (!total) return 0;
  return Math.round((this.win / total) * 100);
});

playerSchema.virtual("avatarUrl").get(function getAvatarUrl() {
  return this.avatar || generateDefaultAvatar(this.name);
});

// Helper method to get time control category
playerSchema.methods.getTimeControlCategory = function(timeLimit) {
  if (timeLimit <= 1) return 'bullet';
  if (timeLimit <= 3) return 'blitz';
  if (timeLimit <= 10) return 'rapid';
  if (timeLimit >= 15) return 'classical';
  return 'unlimited'; // For games with no time limit
};

// Helper method to get rating for specific time control
playerSchema.methods.getRatingForTimeControl = function(timeLimit) {
  const category = this.getTimeControlCategory(timeLimit);
  return this.ratings[category] || {
    rating: 1500,
    ratingDeviation: 350,
    ratingVolatility: 0.06,
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    lastPlayed: null,
    rank: "Glicko-2 1500 (RD 350)"
  };
};

// Helper method to update rating for specific time control
playerSchema.methods.updateRatingForTimeControl = function(timeLimit, newRating, result) {
  const category = this.getTimeControlCategory(timeLimit);
  
  if (!this.ratings[category]) {
    this.ratings[category] = {
      rating: 1500,
      ratingDeviation: 350,
      ratingVolatility: 0.06,
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      lastPlayed: null,
      rank: "Glicko-2 1500 (RD 350)"
    };
  }
  
  this.ratings[category].rating = newRating.rating;
  this.ratings[category].ratingDeviation = newRating.ratingDeviation;
  this.ratings[category].ratingVolatility = newRating.ratingVolatility;
  this.ratings[category].gamesPlayed += 1;
  this.ratings[category].lastPlayed = new Date();
  
  if (result === 'win') this.ratings[category].wins += 1;
  else if (result === 'loss') this.ratings[category].losses += 1;
  else if (result === 'draw') this.ratings[category].draws += 1;
  
  // Update rank string
  this.ratings[category].rank = `Glicko-2 ${Math.round(newRating.rating)} (RD ${Math.round(newRating.ratingDeviation)})`;
};

export default model("Player", playerSchema);
