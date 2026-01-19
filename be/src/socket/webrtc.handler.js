// WebRTC Signaling Handler for Screen Share

class WebRTCHandler {
  constructor(io) {
    this.io = io;
    this.streamers = new Map(); // matchId -> streamerId
    this.viewers = new Map();   // matchId -> Set of viewerIds
  }

  handleConnection(socket) {
    console.log('WebRTC client connected:', socket.id);

    // Streamer starts screen sharing
    socket.on('start-screen-share', (data) => {
      const { matchId, streamerId } = data;
      
      this.streamers.set(matchId, streamerId);
      if (!this.viewers.has(matchId)) {
        this.viewers.set(matchId, new Set());
      }

      // Join streamer to match room
      socket.join(`match:${matchId}`);
      
      console.log(`Screen share started for match ${matchId} by ${streamerId}`);
      
      // Notify all viewers that screen share is available (broadcast to all sockets)
      this.io.emit('screen-share-available', {
        matchId,
        streamerId
      });
      
      // Also notify specific match room
      socket.to(`match:${matchId}`).emit('screen-share-available', {
        matchId,
        streamerId
      });
    });

    // Viewer wants to watch screen share
    socket.on('join-screen-share', (data) => {
      const { matchId, viewerId } = data;
      
      if (!this.viewers.has(matchId)) {
        this.viewers.set(matchId, new Set());
      }
      
      // Store viewer socket ID instead of custom viewerId
      this.viewers.get(matchId).add(socket.id);
      socket.join(`match:${matchId}`);
      
      console.log(`Viewer ${socket.id} (${viewerId}) joined screen share for match ${matchId}`);
      
      // Notify streamer about new viewer with actual socket ID
      const streamerId = this.streamers.get(matchId);
      if (streamerId) {
        this.io.emit('viewer-joined', {
          matchId,
          viewerId: socket.id, // Use actual socket ID
          viewerSocketId: socket.id,
          customViewerId: viewerId,
          viewerCount: this.viewers.get(matchId).size
        });
      }
    });

    // WebRTC Signaling: Offer
    socket.on('webrtc-offer', (data) => {
      const { matchId, offer, targetId } = data;
      console.log(`WebRTC offer for match ${matchId} from ${socket.id} to ${targetId}`);
      
      // If targetId is 'viewer', send to all viewers in the match
      if (targetId === 'viewer' || targetId === 'all-viewers') {
        socket.to(`match:${matchId}`).emit('webrtc-offer', {
          matchId,
          offer,
          fromId: socket.id
        });
      } else {
        // Send to specific target
        socket.to(targetId).emit('webrtc-offer', {
          matchId,
          offer,
          fromId: socket.id
        });
      }
    });

    // WebRTC Signaling: Answer
    socket.on('webrtc-answer', (data) => {
      const { matchId, answer, targetId } = data;
      console.log(`WebRTC answer for match ${matchId} from ${socket.id} to ${targetId}`);
      
      socket.to(targetId).emit('webrtc-answer', {
        matchId,
        answer,
        fromId: socket.id
      });
    });

    // WebRTC Signaling: ICE Candidate
    socket.on('webrtc-ice-candidate', (data) => {
      const { matchId, candidate, targetId } = data;
      console.log(`WebRTC ICE candidate for match ${matchId} from ${socket.id} to ${targetId}`);
      
      // If targetId is 'viewer', send to all viewers in the match
      if (targetId === 'viewer' || targetId === 'all-viewers') {
        socket.to(`match:${matchId}`).emit('webrtc-ice-candidate', {
          matchId,
          candidate,
          fromId: socket.id
        });
      } else {
        // Send to specific target
        socket.to(targetId).emit('webrtc-ice-candidate', {
          matchId,
          candidate,
          fromId: socket.id
        });
      }
    });

    // Stop screen sharing
    socket.on('stop-screen-share', (data) => {
      const { matchId } = data;
      
      console.log(`Screen share stopped for match ${matchId}`);
      
      // Notify all viewers
      socket.to(`match:${matchId}`).emit('screen-share-stopped', {
        matchId
      });
      
      // Clean up
      this.streamers.delete(matchId);
      this.viewers.delete(matchId);
    });

    // Handle request for available screen shares
    socket.on('request-screen-shares', () => {
      console.log('Client requesting available screen shares');
      
      // Send info about all active streams
      for (const [matchId, streamerId] of this.streamers.entries()) {
        socket.emit('screen-share-available', {
          matchId,
          streamerId
        });
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('WebRTC client disconnected:', socket.id);
      
      // Clean up streamer
      for (const [matchId, streamerId] of this.streamers.entries()) {
        if (streamerId === socket.id) {
          this.streamers.delete(matchId);
          
          // Notify viewers
          socket.to(`match:${matchId}`).emit('screen-share-stopped', {
            matchId
          });
          break;
        }
      }
      
      // Clean up viewer
      for (const [matchId, viewerSet] of this.viewers.entries()) {
        if (viewerSet.has(socket.id)) {
          viewerSet.delete(socket.id);
          
          // Notify streamer about viewer count change
          const streamerId = this.streamers.get(matchId);
          if (streamerId) {
            this.io.to(streamerId).emit('viewer-left', {
              matchId,
              viewerId: socket.id,
              viewerCount: viewerSet.size
            });
          }
          
          // Remove empty viewer sets
          if (viewerSet.size === 0) {
            this.viewers.delete(matchId);
          }
          break;
        }
      }
    });
  }

  // Get current screen share stats
  getScreenShareStats() {
    const stats = {
      activeStreams: this.streamers.size,
      totalViewers: 0,
      streams: []
    };

    for (const [matchId, streamerId] of this.streamers.entries()) {
      const viewerCount = this.viewers.get(matchId)?.size || 0;
      stats.totalViewers += viewerCount;
      
      stats.streams.push({
        matchId,
        streamerId,
        viewerCount
      });
    }

    return stats;
  }
}

export default WebRTCHandler;