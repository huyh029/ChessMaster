import Batch from "../models/batch.model.js";

const MATCH_TIME_TO_SECONDS = {
  "-1": null,
  1: 60,
  3: 180,
  5: 300,
  10: 600,
};

const normalizePosition = (position, label) => {
  if (!position && position !== 0) {
    throw new Error(`Missing ${label} position`);
  }

  const ensureNumber = (value) =>
    typeof value === "number" && Number.isFinite(value) ? value : undefined;

  if (typeof position === "string") {
    const algebraic = /^[a-h][1-8]$/i.exec(position.trim());
    if (!algebraic) {
      throw new Error(`Invalid ${label} algebraic notation`);
    }
    return {
      col: position.toLowerCase().charCodeAt(0) - "a".charCodeAt(0),
      row: 8 - parseInt(position[1], 10),
    };
  }

  if (typeof position === "object") {
    const row =
      ensureNumber(position.row) ??
      ensureNumber(position.r) ??
      ensureNumber(position.rowIndex);
    const col =
      ensureNumber(position.col) ??
      ensureNumber(position.c) ??
      ensureNumber(position.colIndex);
    if (row === undefined || col === undefined) {
      throw new Error(`Invalid ${label} position payload`);
    }
    return { row, col };
  }

  throw new Error(`Invalid ${label} position value`);
};

const resolveInitialClock = (timeLimit) => {
  if (timeLimit === undefined || timeLimit === null) {
    return MATCH_TIME_TO_SECONDS["10"];
  }
  const seconds = MATCH_TIME_TO_SECONDS[timeLimit];
  return seconds ?? null;
};

export const BatchService = {
  async createBatch({
    whitePlayerId,
    blackPlayerId,
    type = "rank",
    timeLimit = 10,
    roomId,
    prepRoomId,
    appliedCosmetics = {},
    currentBoard = null,
  }) {
    const clock = resolveInitialClock(timeLimit);
    return Batch.create({
      whitePlayerId,
      blackPlayerId,
      type,
      timeLimit,
      remainingWhite: clock,
      remainingBlack: clock,
      roomId,
      prepRoomId,
      currentBoard,
      appliedCosmetics: {
        board: appliedCosmetics.board || "classic",
        piece: appliedCosmetics.piece || "classic",
        effect: appliedCosmetics.effect || "none",
      },
    });
  },

  async getBatchById(batchId) {
    return Batch.findById(batchId);
  },

  async addMove(batchId, move, playerId) {
    console.log("BATCH_SERVICE_ADD_MOVE:", {
      batchId,
      playerId,
      move,
      timestamp: new Date().toISOString()
    });

    const batch = await Batch.findById(batchId);
    if (!batch) {
      console.error("BATCH_NOT_FOUND:", batchId);
      throw new Error("Batch not found");
    }

    console.log("BATCH_INFO:", {
      batchId,
      status: batch.status,
      type: batch.type,
      currentTurn: batch.currentTurn,
      whitePlayerId: batch.whitePlayerId?.toString(),
      blackPlayerId: batch.blackPlayerId?.toString(),
      currentMovesCount: batch.moves.length
    });

    if (batch.status !== "playing") {
      console.error("BATCH_NOT_PLAYING:", { status: batch.status, batchId });
      throw new Error("Trận đấu đã kết thúc");
    }

    if (!batch.blackPlayerId && batch.type !== "bot") {
      console.error("MISSING_SECOND_PLAYER:", { batchId, type: batch.type });
      throw new Error("Thiếu người chơi thứ hai");
    }

    const singleController = ["bot", "local"].includes(batch.type);
    console.log("TURN_CHECK:", {
      singleController,
      batchType: batch.type,
      currentTurn: batch.currentTurn,
      playerId
    });

    if (!singleController) {
      const expectedPlayerId =
        batch.currentTurn === "white"
          ? batch.whitePlayerId?.toString()
          : batch.blackPlayerId?.toString();

      console.log("TURN_VALIDATION:", {
        currentTurn: batch.currentTurn,
        expectedPlayerId,
        actualPlayerId: playerId,
        isCorrectTurn: playerId === expectedPlayerId
      });

      if (playerId !== expectedPlayerId) {
        console.error("WRONG_TURN:", {
          currentTurn: batch.currentTurn,
          expectedPlayerId,
          actualPlayerId: playerId
        });
        throw new Error("Chưa tới lượt của bạn");
      }
    }

    if (!move?.piece || !["white", "black"].includes(move.color)) {
      console.error("INVALID_MOVE_DATA:", {
        piece: move?.piece,
        color: move?.color,
        hasValidColor: ["white", "black"].includes(move?.color)
      });
      throw new Error("Nước đi phải có quân cờ và màu");
    }

    const from = normalizePosition(
      move.from ?? move.fromPosition ?? move.fromAlgebraic,
      "from"
    );
    const to = normalizePosition(
      move.to ?? move.toPosition ?? move.toAlgebraic,
      "to"
    );

    const newMove = {
      moveNumber:
        typeof move.moveNumber === "number"
          ? move.moveNumber
          : batch.moves.length + 1,
      color: move.color,
      piece: move.piece,
      captured: move.captured || null,
      promotion: move.promotion || null,
      notation: move.notation,
      from,
      to,
      timestamp: new Date()
    };

    console.log("ADDING_MOVE:", newMove);

    batch.moves.push(newMove);
    batch.lastMoveAt = new Date();
    batch.currentTurn = batch.currentTurn === "white" ? "black" : "white";

    console.log("BEFORE_SAVE:", {
      batchId,
      totalMoves: batch.moves.length,
      newCurrentTurn: batch.currentTurn
    });

    try {
      await batch.save();
      
      console.log("AFTER_SAVE_SUCCESS:", {
        batchId,
        totalMoves: batch.moves.length,
        savedSuccessfully: true
      });

      // Verify the save by re-fetching
      const verifyBatch = await Batch.findById(batchId);
      console.log("SAVE_VERIFICATION:", {
        batchId,
        originalMovesCount: batch.moves.length,
        verifiedMovesCount: verifyBatch?.moves.length,
        saveVerified: batch.moves.length === verifyBatch?.moves.length
      });

      return batch;
    } catch (saveError) {
      console.error("BATCH_SAVE_ERROR:", {
        batchId,
        error: saveError.message,
        stack: saveError.stack
      });
      throw new Error(`Failed to save move: ${saveError.message}`);
    }
  },

  async updateBoardState(batchId, payload) {
    const batch = await Batch.findById(batchId);
    if (!batch) {
      throw new Error("Batch not found");
    }
    if (payload.currentBoard !== undefined) {
      batch.currentBoard = payload.currentBoard;
    }
    if (payload.currentTurn) {
      batch.currentTurn = payload.currentTurn;
    }
    if (typeof payload.remainingWhite === "number") {
      batch.remainingWhite = payload.remainingWhite;
    }
    if (typeof payload.remainingBlack === "number") {
      batch.remainingBlack = payload.remainingBlack;
    }
    batch.lastMoveAt = new Date();
    await batch.save();
    return batch;
  },

  async finishBatch(batchId, { winnerId, reason }) {
    const batch = await Batch.findById(batchId);
    if (!batch) {
      throw new Error("Batch not found");
    }
    if (batch.status === "finished") {
      return batch;
    }
    batch.status = "finished";
    batch.winnerId = winnerId || null;
    batch.finishedReason = reason || "finished";
    batch.lastMoveAt = new Date();
    await batch.save();
    return batch;
  },
};

export default BatchService;
