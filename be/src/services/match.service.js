import mongoose from "mongoose";
import Player from "../models/player.model.js";
import QueueEntry from "../models/queueEntry.model.js";
import Batch from "../models/batch.model.js";
import { BatchService } from "./batch.service.js";
import { QueueService } from "./queue.service.js";
import PrepRoom from "../models/prepRoom.model.js";
import { getIO } from "../socket/index.js";
import {
  ensureGlickoState,
  formatGlickoRank,
  updateGlicko2Rating,
  GLICKO_DEFAULTS,
} from "../utils/glicko2.js";
import StockfishService from "./stockfish.service.js";

const DEFAULT_BOT_PLAYER_ID = new mongoose.Types.ObjectId("000000000000000000000000");

const rewardTable = {
  win: { coin: 50, exp: 30 },
  loss: { coin: 20, exp: 10 },
  draw: { coin: 30, exp: 20 },
};

const LIVE_MATCH_TYPES = ["online", "rank"];

const summarizePlayer = (playerDoc) => {
  if (!playerDoc) return null;
  if (typeof playerDoc === "string") {
    return { id: playerDoc };
  }
  const toId = (doc) =>
    doc._id?.toString?.() ||
    doc.id?.toString?.() ||
    (typeof doc.toString === "function" ? doc.toString() : null);

  const plain = typeof playerDoc.toObject === "function" ? playerDoc.toObject() : playerDoc;
  const rating = plain.rating ?? GLICKO_DEFAULTS.rating;
  const ratingDeviation = plain.ratingDeviation ?? GLICKO_DEFAULTS.ratingDeviation;
  const ratingVolatility = plain.ratingVolatility ?? GLICKO_DEFAULTS.ratingVolatility;

  return {
    id: toId(plain),
    name: plain.name || null,
    rating,
    ratingDeviation,
    ratingVolatility,
    rank: formatGlickoRank({ rating, ratingDeviation }),
  };
};

const resultToScore = (result) => (result === "win" ? 1 : result === "draw" ? 0.5 : 0);

const toGlickoSnapshot = (playerDoc) =>
  ensureGlickoState({
    rating: playerDoc?.rating,
    ratingDeviation: playerDoc?.ratingDeviation,
    ratingVolatility: playerDoc?.ratingVolatility,
  });

const calculateGlickoOutcome = (playerDoc, opponentDoc, result, isRanked) => {
  if (!isRanked) return null;
  const playerState = toGlickoSnapshot(playerDoc);
  const opponentState = toGlickoSnapshot(opponentDoc);
  const next = updateGlicko2Rating(playerState, [
    {
      opponentRating: opponentState.rating,
      opponentRatingDeviation: opponentState.ratingDeviation,
      score: resultToScore(result),
    },
  ]);
  const ratingChange = Number((next.rating - playerState.rating).toFixed(2));
  return { ...next, ratingChange };
};

const pushHistory = (player, historyItem) => {
  if (!Array.isArray(player.matchHistory)) {
    player.matchHistory = [];
  }
  player.matchHistory.unshift(historyItem);
  if (player.matchHistory.length > 20) {
    player.matchHistory.pop();
  }
};

const applyResultToPlayer = async ({
  player,
  opponentId,
  batchId,
  result,
  ratingUpdate,
  mode,
  timeLimit,
}) => {
  ensureGlickoState(player);
  
  // Update legacy win/loss counters
  if (result === "win") player.win += 1;
  else if (result === "loss") player.loss += 1;

  const reward = rewardTable[result] || rewardTable.draw;
  player.coin += reward.coin;
  player.exp += reward.exp;
  player.reward += reward.coin;

  let appliedRatingChange = 0;
  
  // Update rating for specific time control
  if (ratingUpdate && mode === "rank") {
    appliedRatingChange = ratingUpdate.ratingChange || 0;
    
    // Update legacy rating (for backward compatibility)
    player.rating = ratingUpdate.rating;
    player.ratingDeviation = ratingUpdate.ratingDeviation;
    player.ratingVolatility = ratingUpdate.ratingVolatility;
    
    // Update time control specific rating
    player.updateRatingForTimeControl(timeLimit, ratingUpdate, result);
  } else if (mode === "rank") {
    // For ranked matches without rating update, still track the game
    const currentRating = player.getRatingForTimeControl(timeLimit);
    player.updateRatingForTimeControl(timeLimit, currentRating, result);
  }
  
  player.rank = formatGlickoRank(player);

  pushHistory(player, {
    batchId,
    opponentId,
    mode,
    timeLimit,
    result,
    reward: reward.coin,
    ratingChange: appliedRatingChange || 0,
    rating: player.rating,
    ratingDeviation: player.ratingDeviation,
    ratingVolatility: player.ratingVolatility,
    finishedAt: new Date(),
  });

  await player.save();
};

export class MatchService {
  static async createBotMatch({ playerId, timeLimit = 5, botLevel = "normal" }) {
    const batch = await BatchService.createBatch({
      whitePlayerId: playerId,
      blackPlayerId: null,
      type: "bot",
      timeLimit,
      appliedCosmetics: {},
      currentBoard: null,
    });
    return { ...batch.toObject(), botLevel };
  }

  static async createLocalMatch({
    hostPlayerId,
    secondPlayerId = hostPlayerId,
    timeLimit = -1,
  }) {
    return BatchService.createBatch({
      whitePlayerId: hostPlayerId,
      blackPlayerId: secondPlayerId,
      type: "local",
      timeLimit,
    });
  }

  static async startMatchFromPrepRoom(room) {
    if (!room.hostPlayerId || !room.guestPlayerId) {
      throw new Error("PhA�ng ch��a �`�� ng����?i");
    }

    const whiteFirst = Math.random() >= 0.5;
    const batch = await BatchService.createBatch({
      whitePlayerId: whiteFirst ? room.hostPlayerId : room.guestPlayerId,
      blackPlayerId: whiteFirst ? room.guestPlayerId : room.hostPlayerId,
      type: room.matchType === "rank" ? "rank" : "online",
      timeLimit: room.timeLimit,
      roomId: room.roomId,
      prepRoomId: room._id,
    });

    await PrepRoom.updateOne({ _id: room._id }, { status: "full" });
    this.notifyPlayers([room.hostPlayerId, room.guestPlayerId], "match:created", {
      batchId: batch._id,
      roomId: room.roomId,
      type: batch.type,
    });

    await this.emitLiveMatchUpsert(batch);
    return batch;
  }

  static async startMatchFromQueue(entryA, entryB) {
    const whiteFirst = Math.random() >= 0.5;
    const [whiteEntry, blackEntry] = whiteFirst ? [entryA, entryB] : [entryB, entryA];
    const batch = await BatchService.createBatch({
      whitePlayerId: whiteEntry.playerId,
      blackPlayerId: blackEntry.playerId,
      type: entryA.type,
      timeLimit: entryA.timeLimit || entryB.timeLimit || 10,
    });

    await QueueService.markMatched(entryA._id, batch._id);
    await QueueService.markMatched(entryB._id, batch._id);

    this.notifyPlayers(
      [entryA.playerId, entryB.playerId],
      "match:found",
      { batchId: batch._id, type: batch.type }
    );

    await this.emitLiveMatchUpsert(batch);
    return batch;
  }

  static async finishMatch(batchId, { winnerId, reason }) {
    console.log("FINISH_MATCH_START:", {
      batchId,
      winnerId,
      reason,
      timestamp: new Date().toISOString()
    });

    const batch = await BatchService.finishBatch(batchId, { winnerId, reason });
    
    console.log("BATCH_INFO:", {
      batchId,
      type: batch.type,
      status: batch.status,
      whitePlayerId: batch.whitePlayerId?.toString(),
      blackPlayerId: batch.blackPlayerId?.toString(),
      timeLimit: batch.timeLimit
    });

    const players = await Player.find({
      _id: { $in: [batch.whitePlayerId, batch.blackPlayerId].filter(Boolean) },
    });

    console.log("PLAYERS_FOUND:", {
      totalPlayers: players.length,
      playerIds: players.map(p => p._id.toString())
    });

    const whitePlayer = players.find(
      (p) => p._id.toString() === batch.whitePlayerId?.toString()
    );
    const blackPlayer = players.find(
      (p) => p._id.toString() === batch.blackPlayerId?.toString()
    );

    const mode = batch.type;
    const rankedMatch = mode === "rank" && whitePlayer && blackPlayer;
    
    console.log("MATCH_ANALYSIS:", {
      mode,
      rankedMatch,
      hasWhitePlayer: !!whitePlayer,
      hasBlackPlayer: !!blackPlayer,
      whitePlayerId: whitePlayer?._id.toString(),
      blackPlayerId: blackPlayer?._id.toString()
    });

    if (whitePlayer) {
      const winnerMatches =
        winnerId && winnerId.toString() === whitePlayer._id.toString();
      const result = !winnerId ? "draw" : winnerMatches ? "win" : "loss";
      let ratingUpdate = null;
      try {
        ratingUpdate =
          rankedMatch && blackPlayer
            ? calculateGlickoOutcome(whitePlayer, blackPlayer, result, true)
            : null;
      } catch (err) {
        console.warn("finishMatch rating calc white error", err?.message);
      }
      try {
        await applyResultToPlayer({
          player: whitePlayer,
          opponentId: blackPlayer?._id || DEFAULT_BOT_PLAYER_ID,
          batchId,
          result,
          ratingUpdate,
          mode,
          timeLimit: batch.timeLimit,
        });
      } catch (err) {
        console.warn("finishMatch applyResult white error", err?.message);
        throw err;
      }
    }

    const samePlayer =
      whitePlayer &&
      blackPlayer &&
      whitePlayer._id.toString() === blackPlayer._id.toString();

    console.log("SAME_PLAYER_CHECK:", {
      samePlayer,
      whitePlayerId: whitePlayer?._id.toString(),
      blackPlayerId: blackPlayer?._id.toString(),
      batchType: batch.type
    });

    // For local matches, we still want to save history even if same player
    // But we only save it once to avoid duplicates
    if (blackPlayer && !samePlayer) {
      const winnerMatches =
        winnerId && winnerId.toString() === blackPlayer._id.toString();
      const result = !winnerId ? "draw" : winnerMatches ? "win" : "loss";
      let ratingUpdate = null;
      try {
        ratingUpdate =
          rankedMatch && whitePlayer
            ? calculateGlickoOutcome(blackPlayer, whitePlayer, result, true)
            : null;
      } catch (err) {
        console.warn("finishMatch rating calc black error", err?.message);
      }
      try {
        console.log("APPLYING_RESULT_TO_BLACK_PLAYER:", {
          playerId: blackPlayer._id.toString(),
          result,
          batchId,
          mode
        });
        await applyResultToPlayer({
          player: blackPlayer,
          opponentId: whitePlayer?._id || DEFAULT_BOT_PLAYER_ID,
          batchId,
          result,
          ratingUpdate,
          mode,
          timeLimit: batch.timeLimit,
        });
      } catch (err) {
        console.warn("finishMatch applyResult black error", err?.message);
        throw err;
      }
    } else if (samePlayer && batch.type === "local") {
      // For local matches with same player, save history with special handling
      console.log("HANDLING_LOCAL_MATCH_SAME_PLAYER:", {
        playerId: whitePlayer._id.toString(),
        batchId,
        winnerId
      });
      
      // Determine result from player's perspective
      // For local matches, we can't determine who "won" since it's the same player
      // So we'll save it as a completed local match
      const result = !winnerId ? "draw" : "win"; // Default to win for completed local matches
      
      try {
        await applyResultToPlayer({
          player: whitePlayer,
          opponentId: DEFAULT_BOT_PLAYER_ID, // Use bot ID as placeholder for local opponent
          batchId,
          result,
          ratingUpdate: null, // No rating change for local matches
          mode,
          timeLimit: batch.timeLimit,
        });
        console.log("LOCAL_MATCH_HISTORY_SAVED:", {
          playerId: whitePlayer._id.toString(),
          result,
          batchId
        });
      } catch (err) {
        console.error("Failed to save local match history:", err?.message);
      }
    }

    try {
      const io = getIO();
      [batch.whitePlayerId, batch.blackPlayerId].forEach((playerId) => {
        if (!playerId) return;
        io.to(`player:${playerId.toString()}`).emit("match:finished", {
          batchId,
          winnerId,
          reason: reason || batch.finishedReason || null,
          status: batch.status,
        });
      });

      io.to(batchId.toString()).emit("match:finished", {
        batchId,
        winnerId,
        reason: reason || batch.finishedReason || null,
        status: batch.status,
      });
    } catch (err) {
      console.warn("match:finished socket emit failed:", err.message);
    }

    if (LIVE_MATCH_TYPES.includes(batch.type)) {
      this.emitLiveMatchRemove(batch._id);
    }

    console.log("FINISH_MATCH_COMPLETE:", {
      batchId,
      type: batch.type,
      status: batch.status,
      winnerId,
      reason,
      historyUpdated: true
    });

    return batch;
  }

  static notifyPlayers(playerIds, event, payload) {
    try {
      const io = getIO();
      playerIds.forEach((playerId) => {
        if (!playerId) return;
        io.to(`player:${playerId.toString()}`).emit(event, payload);
      });
    } catch (err) {
      console.warn("Socket notify error:", err.message);
    }
  }

  static toLiveMatchPayload(batch) {
    return {
      id: batch._id?.toString?.() || batch._id,
      type: batch.type,
      status: batch.status,
      timeLimit: batch.timeLimit,
      createdAt: batch.createdAt,
      lastMoveAt: batch.lastMoveAt,
      roomId: batch.roomId || null,
      whitePlayer: summarizePlayer(batch.whitePlayerId),
      blackPlayer: summarizePlayer(batch.blackPlayerId),
    };
  }

  static async emitLiveMatchUpsert(batch) {
    if (
      !batch ||
      batch.status !== "playing" ||
      !LIVE_MATCH_TYPES.includes(batch.type)
    ) {
      return;
    }
    const populated =
      typeof batch.populate === "function"
        ? await batch.populate([
            { path: "whitePlayerId", select: "name rating ratingDeviation ratingVolatility rank" },
            { path: "blackPlayerId", select: "name rating ratingDeviation ratingVolatility rank" },
          ])
        : batch;
    try {
      const io = getIO();
      io.emit("live:match-upsert", {
        match: this.toLiveMatchPayload(populated),
      });
    } catch (err) {
      console.warn("live match upsert emit failed:", err.message);
    }
  }

  static emitLiveMatchRemove(batchId) {
    if (!batchId) return;
    try {
      const io = getIO();
      io.emit("live:match-remove", {
        batchId: batchId.toString(),
      });
    } catch (err) {
      console.warn("live match remove emit failed:", err.message);
    }
  }

  static async getLiveMatches() {
    const liveMatches = await Batch.find({
      status: "playing"
    })
      .populate("whitePlayerId", "name rating ratingDeviation ratingVolatility rank")
      .populate("blackPlayerId", "name rating ratingDeviation ratingVolatility rank")
      .sort({ createdAt: -1 })
      .limit(30);
    
    // Simple mapping without toLiveMatchPayload for now
    return liveMatches.map((match) => ({
      id: match._id.toString(),
      type: match.type,
      status: match.status,
      timeLimit: match.timeLimit,
      createdAt: match.createdAt,
      whitePlayer: match.whitePlayerId ? {
        id: match.whitePlayerId._id?.toString(),
        name: match.whitePlayerId.name,
        rating: match.whitePlayerId.rating,
        rank: match.whitePlayerId.rank
      } : null,
      blackPlayer: match.blackPlayerId ? {
        id: match.blackPlayerId._id?.toString(),
        name: match.blackPlayerId.name,
        rating: match.blackPlayerId.rating,
        rank: match.blackPlayerId.rank
      } : null
    }));
  }

  static async getHistory(playerId, { page = 1, limit = 10 } = {}) {
    if (!playerId) {
      throw new Error("Thi���u thA'ng tin ng����?i ch��i");
    }

    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);

    const player = await Player.findById(playerId)
      .select("matchHistory")
      .populate({
        path: "matchHistory.opponentId",
        select: "name rating ratingDeviation ratingVolatility rank",
      })
      .populate({
        path: "matchHistory.batchId",
        select:
          "type timeLimit status createdAt updatedAt finishedReason winnerId whitePlayerId blackPlayerId",
      });

    if (!player) {
      throw new Error("KhA'ng tA�m th���y ng����?i ch��i");
    }

    const total = player.matchHistory?.length || 0;
    const start = (safePage - 1) * safeLimit;
    const paged = (player.matchHistory || []).slice(start, start + safeLimit);
    const playerIdStr = playerId.toString();

    const history = paged.map((entry) => {
      const batchDoc = entry.batchId;
      const opponentDoc = entry.opponentId;

      const opponent = opponentDoc ? summarizePlayer(opponentDoc) : null;

      let color = null;
      if (batchDoc?.whitePlayerId) {
        if (batchDoc.whitePlayerId.toString() === playerIdStr) {
          color = "white";
        } else if (
          batchDoc.blackPlayerId &&
          batchDoc.blackPlayerId.toString() === playerIdStr
        ) {
          color = "black";
        }
      }

      return {
        batchId: batchDoc?._id?.toString() || batchDoc?.toString() || null,
        opponent,
        result: entry.result,
        mode: entry.mode,
        timeLimit: entry.timeLimit,
        reward: entry.reward,
        ratingChange: entry.ratingChange,
        rating: entry.rating ?? null,
        ratingDeviation: entry.ratingDeviation ?? null,
        ratingVolatility: entry.ratingVolatility ?? null,
        finishedAt: entry.finishedAt,
        status: batchDoc?.status || null,
        finishedReason: batchDoc?.finishedReason || null,
        winnerId: batchDoc?.winnerId?.toString() || null,
        color,
      };
    });

    return {
      total,
      page: safePage,
      limit: safeLimit,
      history,
    };
  }

  static async getMatchDetail(batchId, viewerId) {
    if (!batchId) {
      throw new Error("Thi���u batchId");
    }

    const batch = await Batch.findById(batchId)
      .populate("whitePlayerId", "name rating ratingDeviation ratingVolatility rank email")
      .populate("blackPlayerId", "name rating ratingDeviation ratingVolatility rank email");

    if (!batch) {
      throw new Error("KhA'ng tA�m th���y tr��-n �`���u");
    }

    const toPlayerSummary = (playerDoc) => {
      if (!playerDoc) return null;
      const rating = playerDoc.rating ?? GLICKO_DEFAULTS.rating;
      const ratingDeviation = playerDoc.ratingDeviation ?? GLICKO_DEFAULTS.ratingDeviation;
      const ratingVolatility = playerDoc.ratingVolatility ?? GLICKO_DEFAULTS.ratingVolatility;
      return {
        id: playerDoc._id?.toString?.() || playerDoc.toString(),
        name: playerDoc.name,
        rating,
        ratingDeviation,
        ratingVolatility,
        rank: formatGlickoRank({ rating, ratingDeviation }),
        email: playerDoc.email,
      };
    };

    const viewerRole = (() => {
      if (!viewerId) return null;
      if (batch.whitePlayerId && batch.whitePlayerId._id?.toString() === viewerId) {
        return "white";
      }
      if (batch.blackPlayerId && batch.blackPlayerId._id?.toString() === viewerId) {
        return "black";
      }
      return "spectator";
    })();

    const payload = {
      id: batch._id.toString(),
      type: batch.type,
      status: batch.status,
      timeLimit: batch.timeLimit,
      roomId: batch.roomId,
      prepRoomId: batch.prepRoomId,
      currentTurn: batch.currentTurn,
      lastMoveAt: batch.lastMoveAt,
      createdAt: batch.createdAt,
      updatedAt: batch.updatedAt,
      winnerId: batch.winnerId?.toString() || null,
      finishedReason: batch.finishedReason || null,
      remainingWhite: batch.remainingWhite,
      remainingBlack: batch.remainingBlack,
      whitePlayer: toPlayerSummary(batch.whitePlayerId),
      blackPlayer: toPlayerSummary(batch.blackPlayerId),
      currentBoard: batch.currentBoard,
      appliedCosmetics: batch.appliedCosmetics,
      moves: (batch.moves || []).map((move) => ({
        moveNumber: move.moveNumber,
        color: move.color,
        piece: move.piece,
        captured: move.captured,
        from: move.from,
        to: move.to,
        notation: move.notation,
        timestamp: move.timestamp,
      })),
      viewerRole,
    };
    console.log("GET_MATCH_DETAIL", {
      batchId,
      viewerId,
      moves: payload.moves?.length || 0,
      status: payload.status,
      winnerId: payload.winnerId,
    });
    return payload;
  }
}

// Phan tich tran dau bang Stockfish (danh gia the truyen, score tung nuoc)
MatchService.analyzeMatch = async function (batchId) {
  if (!batchId) {
    throw new Error("Thiếu batchId");
  }

  const batch = await Batch.findById(batchId)
    .populate("whitePlayerId", "name rating ratingDeviation ratingVolatility rank email")
    .populate("blackPlayerId", "name rating ratingDeviation ratingVolatility rank email");
  
  if (!batch) {
    throw new Error("Không tìm thấy trận đấu");
  }

  const board = rebuildBoardFromMoves(batch.moves || []);
  const fen = boardToFen(board, batch.currentTurn || "white");

  // Giảm tải engine để tránh treo API: depth/movetime thấp và giới hạn số nước phân tích
  let engine = null;
  try {
    engine = await StockfishService.evaluateFEN({ fen, depth: 10, movetime: 1000 });
    engine.score = normalizeScore(engine.score);
  } catch (err) {
    engine = { error: err?.message || "Engine evaluate failed", score: { type: "cp", value: 0 } };
  }

  let moveAnalyses = [];
  const movesForAnalysis = Array.isArray(batch.moves) ? batch.moves.length : 0;
  if (movesForAnalysis > 0) {
    const recentMoves = batch.moves || [];
    moveAnalyses = await evaluateMovesWithEngine(recentMoves, {
      depth: 6,
      movetime: 400,
      maxMoves: null, // chỉ phân tích tối đa 8 nước gần nhất
    });
  }

  console.log("ANALYZE", {
    batchId,
    totalMoves: movesForAnalysis,
    analyzedMoves: moveAnalyses.length,
    engineScore: engine?.score,
    sample: moveAnalyses[0]?.engine?.score || null,
  });
  // Helper function to format player info
  const formatPlayerInfo = (playerDoc) => {
    if (!playerDoc) return null;
    return {
      id: playerDoc._id?.toString(),
      name: playerDoc.name || "Unknown Player",
      rating: playerDoc.rating || null,
      ratingDeviation: playerDoc.ratingDeviation || null,
      rank: playerDoc.rank || null,
      email: playerDoc.email || null
    };
  };

  return {
    id: batch._id.toString(),
    summary: {
      winnerId: batch.winnerId?.toString() || null,
      status: batch.status,
      finishedReason: batch.finishedReason || null,
      totalMoves: batch.moves?.length || 0,
      timeLimit: batch.timeLimit,
      whitePlayer: formatPlayerInfo(batch.whitePlayerId),
      blackPlayer: formatPlayerInfo(batch.blackPlayerId),
    },
    fen,
    engine,
    moveAnalyses,
    moves: (batch.moves || []).map((move) => ({
      moveNumber: move.moveNumber,
      color: move.color,
      piece: move.piece,
      captured: move.captured,
      promotion: move.promotion,
      from: move.from,
      to: move.to,
      notation: move.notation,
      timestamp: move.timestamp,
    })),
  };
};

const evaluateMovesWithEngine = async (moves = [], options = {}) => {
  const depth = typeof options.depth === "number" ? options.depth : 10;
  const movetime = typeof options.movetime === "number" ? options.movetime : undefined;
  const maxMoves = typeof options.maxMoves === "number" ? options.maxMoves : null;

  const snapshots = [];
  const board = rebuildBoardFromMoves([]);

  const sourceMoves =
    maxMoves && moves.length > maxMoves ? moves.slice(-maxMoves) : moves;

  sourceMoves.forEach((move) => {
    if (!move?.from || !move?.to) return;
    const piece = board[move.from.row]?.[move.from.col] || { type: move.piece, color: move.color };
    if (!board[move.from.row] || !board[move.to.row]) return;
    board[move.from.row][move.from.col] = null;
    const promote = move.promotion || piece.type;
    board[move.to.row][move.to.col] = { type: promote, color: piece.color };
    const turn = piece.color === "white" ? "black" : "white";
    snapshots.push({ board: structuredClone(board), turn, moveNumber: move.moveNumber });
  });

  const results = [];
  for (const snap of snapshots) {
    const fen = boardToFen(snap.board, snap.turn);
    try {
      const evalResult = await StockfishService.evaluateFEN({ fen, depth, movetime });
      results.push({
        moveNumber: snap.moveNumber,
        fen,
        engine: { ...evalResult, score: normalizeScore(evalResult.score) },
      });
    } catch (err) {
      results.push({
        moveNumber: snap.moveNumber,
        fen,
        engine: { error: err?.message || "Engine evaluate failed", score: { type: "cp", value: 0 } },
      });
    }
  }
  return results;
};

const rebuildBoardFromMoves = (moves = []) => {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const placeBackRank = (row, color) => {
    const back = ["rook", "knight", "bishop", "queen", "king", "bishop", "knight", "rook"];
    back.forEach((type, col) => {
      board[row][col] = { type, color };
    });
  };
  placeBackRank(0, "black");
  placeBackRank(7, "white");
  for (let c = 0; c < 8; c++) {
    board[1][c] = { type: "pawn", color: "black" };
    board[6][c] = { type: "pawn", color: "white" };
  }

  moves.forEach((move) => {
    if (!move?.from || !move?.to) return;
    const piece = board[move.from.row]?.[move.from.col] || { type: move.piece, color: move.color };
    if (!board[move.from.row] || !board[move.to.row]) return;
    board[move.from.row][move.from.col] = null;
    const promote = move.promotion || piece.type;
    board[move.to.row][move.to.col] = { type: promote, color: piece.color };
  });

  return board;
};

const boardToFen = (board, turn) => {
  const fenPieceMap = {
    white: { king: "K", queen: "Q", rook: "R", bishop: "B", knight: "N", pawn: "P" },
    black: { king: "k", queen: "q", rook: "r", bishop: "b", knight: "n", pawn: "p" },
  };
  const rows = [];
  for (let r = 0; r < 8; r++) {
    let fenRow = "";
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) {
        empty += 1;
      } else {
        if (empty > 0) {
          fenRow += empty.toString();
          empty = 0;
        }
        fenRow += fenPieceMap[piece.color]?.[piece.type] || "?";
      }
    }
    if (empty > 0) fenRow += empty.toString();
    rows.push(fenRow);
  }
  const sideToMove = turn === "black" ? "b" : "w";
  return `${rows.join("/")} ${sideToMove} - - 0 1`;
};

export default MatchService;

const normalizeScore = (score) => {
  if (!score || typeof score !== "object") {
    return { type: "cp", value: 0 };
  }
  if (score.type === "mate") {
    return { type: "mate", value: Number(score.value) || 0 };
  }
  return { type: "cp", value: Number(score.value) || 0 };
};
