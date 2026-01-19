import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import MatchService from "../services/match.service.js";
import QueueService from "../services/queue.service.js";
import Batch from "../models/batch.model.js";
import WebRTCHandler from "./webrtc.handler.js";

let ioInstance = null;
const batchStates = new Map();
const playerSocketMap = new Map();
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";

const cloneState = (state = {}) => ({
  board: Array.isArray(state.board) ? state.board.map(row => [...row]) : [],
  turn: state.turn || "white",
  whiteKingMoved: Boolean(state.whiteKingMoved),
  blackKingMoved: Boolean(state.blackKingMoved),
  whiteRookAMoved: Boolean(state.whiteRookAMoved),
  whiteRookHMoved: Boolean(state.whiteRookHMoved),
  blackRookAMoved: Boolean(state.blackRookAMoved),
  blackRookHMoved: Boolean(state.blackRookHMoved),
});

const persistState = (batchId, state) => {
  if (!batchId || !state) return;
  batchStates.set(batchId, cloneState(state));
};

export const initSocket = httpServer => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  // Initialize WebRTC handler
  const webrtcHandler = new WebRTCHandler(ioInstance);

  ioInstance.on("connection", socket => {
    console.log(`Socket connected: ${socket.id}`);
    
    // Setup WebRTC signaling for this socket
    webrtcHandler.handleConnection(socket);

    // Screen share signaling (1:1 demo)
    socket.on("screen:join", ({ roomId }) => {
      if (!roomId) return;
      socket.join(`screen:${roomId}`);
    });

    socket.on("screen:offer", ({ roomId, offer }) => {
      if (!roomId || !offer) return;
      socket.to(`screen:${roomId}`).emit("screen:offer", { offer });
    });

    socket.on("screen:answer", ({ roomId, answer }) => {
      if (!roomId || !answer) return;
      socket.to(`screen:${roomId}`).emit("screen:answer", { answer });
    });

    socket.on("screen:candidate", ({ roomId, candidate }) => {
      if (!roomId || !candidate) return;
      socket.to(`screen:${roomId}`).emit("screen:candidate", { candidate });
    });

    socket.on("screen:stop", ({ roomId }) => {
      if (!roomId) return;
      socket.to(`screen:${roomId}`).emit("screen:stop");
    });

    socket.on("screen:request-offer", ({ roomId }) => {
      if (!roomId) return;
      socket.to(`screen:${roomId}`).emit("screen:request-offer");
    });

    socket.on("joinBatch", batchId => {
      if (!batchId) return;
      socket.join(batchId);
      const latestState = batchStates.get(batchId);
      if (latestState) {
        socket.emit("batch:state", latestState);
      }
    });

    socket.on("leaveBatch", batchId => {
      if (!batchId) return;
      socket.leave(batchId);
    });

    socket.on("registerPlayer", token => {
      try {
        if (!token) {
          throw new Error("missing token");
        }
        const decoded = jwt.verify(token, JWT_SECRET);
        const playerRoom = `player:${decoded.id}`;
        socket.join(playerRoom);
        playerSocketMap.set(socket.id, { playerRoom, playerId: decoded.id });
        socket.emit("player:registered", { playerId: decoded.id });
      } catch (authErr) {
        socket.emit("player:register_error", { message: authErr.message });
      }
    });

    socket.on("client:state", payload => {
      const { batchId, state, meta = {} } = payload || {};
      if (!batchId || !state) return;

      persistState(batchId, state);
      socket.to(batchId).emit("batch:state", cloneState(state));
      if (meta && meta.type) {
        socket.to(batchId).emit("batch:event", meta);
      }
    });

    socket.on("client:reset", payload => {
      const { batchId } = payload || {};
      if (!batchId) return;
      batchStates.delete(batchId);
      socket.to(batchId).emit("batch:reset");
    });

    socket.on("client:resign", payload => {
      const { batchId, playerId } = payload || {};
      if (!batchId) return;
      
      console.log(`Player ${playerId} resigned in batch ${batchId}`);
      
      // Notify opponent about resignation
      socket.to(batchId).emit("opponent:resign", { 
        batchId, 
        resignedPlayerId: playerId 
      });
    });

    socket.on("client:draw-offer", payload => {
      const { batchId, playerId } = payload || {};
      if (!batchId) return;
      
      console.log(`Player ${playerId} offered draw in batch ${batchId}`);
      
      // Notify opponent about draw offer
      socket.to(batchId).emit("opponent:draw-offer", { 
        batchId, 
        offeringPlayerId: playerId 
      });
    });

    socket.on("client:draw-accept", payload => {
      const { batchId, playerId } = payload || {};
      if (!batchId) return;
      
      console.log(`Player ${playerId} accepted draw in batch ${batchId}`);
      
      // Notify opponent about draw acceptance
      socket.to(batchId).emit("opponent:draw-accept", { 
        batchId, 
        acceptingPlayerId: playerId 
      });
    });

    socket.on("client:draw-decline", payload => {
      const { batchId, playerId } = payload || {};
      if (!batchId) return;
      
      console.log(`Player ${playerId} declined draw in batch ${batchId}`);
      
      // Notify opponent about draw decline
      socket.to(batchId).emit("opponent:draw-decline", { 
        batchId, 
        decliningPlayerId: playerId 
      });
    });

    socket.on("client:draw-cancel", payload => {
      const { batchId, playerId } = payload || {};
      if (!batchId) return;
      
      console.log(`Player ${playerId} cancelled draw offer in batch ${batchId}`);
      
      // Notify opponent about draw offer cancellation
      socket.to(batchId).emit("opponent:draw-cancel", { 
        batchId, 
        cancellingPlayerId: playerId 
      });
    });

    socket.on("friend:invite", payload => {
      const { friendId, roomCode, timeLimit, timeControl, inviterName } = payload || {};
      if (!friendId) return;
      
      console.log(`Player invited friend ${friendId} to room ${roomCode}`);
      
      // Get inviter info from playerSocketMap
      const inviterEntry = playerSocketMap.get(socket.id);
      if (!inviterEntry) return;
      
      // Find friend's socket
      const friendSocket = Array.from(playerSocketMap.entries())
        .find(([socketId, entry]) => entry.playerId === friendId);
      
      if (friendSocket) {
        const [friendSocketId] = friendSocket;
        ioInstance.to(friendSocketId).emit("friend:invitation-received", {
          from: {
            id: inviterEntry.playerId,
            name: inviterName,
            socketId: socket.id
          },
          roomCode,
          timeLimit,
          timeControl
        });
      }
    });

    socket.on("friend:invite-accept", payload => {
      const { invitationId, friendId, inviterSocketId } = payload || {};
      if (!inviterSocketId) return;
      
      console.log(`Friend ${friendId} accepted invitation`);
      
      // Get accepter info from playerSocketMap
      const accepterEntry = playerSocketMap.get(socket.id);
      if (!accepterEntry) return;
      
      // Notify inviter about acceptance with accepter info
      ioInstance.to(inviterSocketId).emit("friend:invitation-accepted", {
        friendId,
        invitationId,
        accepter: {
          id: accepterEntry.playerId,
          socketId: socket.id
        }
      });
    });

    socket.on("friend:invite-decline", payload => {
      const { invitationId, friendId, inviterSocketId } = payload || {};
      if (!inviterSocketId) return;
      
      console.log(`Friend ${friendId} declined invitation`);
      
      // Notify inviter about decline
      ioInstance.to(inviterSocketId).emit("friend:invitation-declined", {
        friendId,
        invitationId
      });
    });

    socket.on("join-room", roomId => {
      if (!roomId) return;
      socket.join(`room:${roomId}`);
      console.log(`Socket ${socket.id} joined room:${roomId}`);
    });

    socket.on("friend:joined-room", payload => {
      const { roomCode, friend } = payload || {};
      if (!roomCode || !friend) return;
      
      console.log(`Friend ${friend.name} joined room ${roomCode}`);
      
      // Broadcast to all sockets in the room (except sender)
      socket.to(`room:${roomCode}`).emit("friend:joined-room", {
        friend
      });
      
      // Also join the room for future communications
      socket.join(`room:${roomCode}`);
    });

    socket.on("match:starting", payload => {
      const { roomCode, batchId, type, timeLimit } = payload || {};
      if (!roomCode || !batchId) return;
      
      console.log(`Match starting in room ${roomCode}, batch ${batchId}`);
      
      // Broadcast to all sockets in the room (except sender)
      socket.to(`room:${roomCode}`).emit("match:starting", {
        batchId,
        type,
        timeLimit
      });
    });

    socket.on("disconnect", reason => {
      console.log(`Socket ${socket.id} disconnected: ${reason}`);
      const mapEntry = playerSocketMap.get(socket.id);
      playerSocketMap.delete(socket.id);

      // If a registered player disconnects, cancel their queue and auto-finish any active match
      if (mapEntry?.playerId) {
        (async () => {
          try {
            await QueueService.cancelWaitingByPlayer(mapEntry.playerId);
            const activeMatch = await Batch.findOne({
              status: "playing",
              type: { $in: ["online", "rank"] },
              $or: [
                { whitePlayerId: mapEntry.playerId },
                { blackPlayerId: mapEntry.playerId },
              ],
            }).sort({ createdAt: -1 });
            if (activeMatch) {
              const isWhite =
                activeMatch.whitePlayerId?.toString?.() === mapEntry.playerId.toString?.();
              const winnerId = isWhite ? activeMatch.blackPlayerId : activeMatch.whitePlayerId;
              await MatchService.finishMatch(activeMatch._id, {
                winnerId: winnerId || null,
                reason: "disconnect",
              });
            }
          } catch (err) {
            console.warn("Disconnect cleanup failed:", err.message);
          }
        })();
      }
    });
  });

  return ioInstance;
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error("Socket.io is not initialized yet");
  }
  return ioInstance;
};
