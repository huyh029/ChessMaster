// WebRTC Service for Screen Sharing like Google Meet

export class WebRTCService {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private socket: any = null;

  // STUN servers for NAT traversal (like Google Meet)
  private iceServers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ];

  constructor(socket: any) {
    this.socket = socket;
    this.setupPeerConnection();
  }

  private setupPeerConnection() {
    this.peerConnection = new RTCPeerConnection({
      iceServers: this.iceServers
    });

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('ice-candidate', {
          candidate: event.candidate
        });
      }
    };

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      this.remoteStream = event.streams[0];
      this.onRemoteStream?.(this.remoteStream);
    };

    // Handle connection state changes
    this.peerConnection.onconnectionstatechange = () => {
      console.log('Connection state:', this.peerConnection?.connectionState);
      this.onConnectionStateChange?.(this.peerConnection?.connectionState || 'disconnected');
    };
  }

  // Callbacks
  public onRemoteStream?: (stream: MediaStream) => void;
  public onConnectionStateChange?: (state: string) => void;

  // Start screen sharing (Streamer side)
  async startScreenShare(): Promise<MediaStream> {
    try {
      this.localStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          mediaSource: 'screen',
          width: { ideal: 1920, max: 1920 },
          height: { ideal: 1080, max: 1080 },
          frameRate: { ideal: 30, max: 60 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        }
      });

      // Add stream to peer connection
      this.localStream.getTracks().forEach(track => {
        this.peerConnection?.addTrack(track, this.localStream!);
      });

      // Handle stream end
      this.localStream.getVideoTracks()[0].onended = () => {
        this.stopScreenShare();
      };

      return this.localStream;
    } catch (error) {
      console.error('Failed to start screen share:', error);
      throw error;
    }
  }

  // Stop screen sharing
  stopScreenShare() {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    // Notify viewers
    this.socket.emit('screen-share-stopped');
  }

  // Create offer (Streamer initiates)
  async createOffer(): Promise<RTCSessionDescriptionInit> {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');

    const offer = await this.peerConnection.createOffer({
      offerToReceiveVideo: true,
      offerToReceiveAudio: true
    });

    await this.peerConnection.setLocalDescription(offer);
    return offer;
  }

  // Create answer (Viewer responds)
  async createAnswer(offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');

    await this.peerConnection.setRemoteDescription(offer);
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);
    return answer;
  }

  // Set remote description
  async setRemoteDescription(description: RTCSessionDescriptionInit) {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');
    await this.peerConnection.setRemoteDescription(description);
  }

  // Add ICE candidate
  async addIceCandidate(candidate: RTCIceCandidateInit) {
    if (!this.peerConnection) throw new Error('Peer connection not initialized');
    await this.peerConnection.addIceCandidate(candidate);
  }

  // Get connection stats (like Google Meet)
  async getStats(): Promise<RTCStatsReport | null> {
    if (!this.peerConnection) return null;
    return await this.peerConnection.getStats();
  }

  // Cleanup
  cleanup() {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
    }
    
    if (this.peerConnection) {
      this.peerConnection.close();
    }

    this.localStream = null;
    this.remoteStream = null;
    this.peerConnection = null;
  }
}

// Screen Share Manager (Singleton)
export class ScreenShareManager {
  private static instance: ScreenShareManager;
  private webrtcService: WebRTCService | null = null;
  private isStreaming = false;
  private viewers: Set<string> = new Set();

  static getInstance(): ScreenShareManager {
    if (!ScreenShareManager.instance) {
      ScreenShareManager.instance = new ScreenShareManager();
    }
    return ScreenShareManager.instance;
  }

  initializeStreamer(socket: any) {
    this.webrtcService = new WebRTCService(socket);
    
    // Setup socket listeners for signaling
    socket.on('viewer-join', async (data: { viewerId: string }) => {
      this.viewers.add(data.viewerId);
      
      if (this.isStreaming && this.webrtcService) {
        // Send offer to new viewer
        const offer = await this.webrtcService.createOffer();
        socket.emit('offer', { offer, viewerId: data.viewerId });
      }
    });

    socket.on('answer', async (data: { answer: RTCSessionDescriptionInit }) => {
      if (this.webrtcService) {
        await this.webrtcService.setRemoteDescription(data.answer);
      }
    });

    socket.on('ice-candidate', async (data: { candidate: RTCIceCandidateInit }) => {
      if (this.webrtcService) {
        await this.webrtcService.addIceCandidate(data.candidate);
      }
    });
  }

  async startStreaming(): Promise<MediaStream> {
    if (!this.webrtcService) throw new Error('WebRTC service not initialized');
    
    const stream = await this.webrtcService.startScreenShare();
    this.isStreaming = true;
    return stream;
  }

  stopStreaming() {
    if (this.webrtcService) {
      this.webrtcService.stopScreenShare();
    }
    this.isStreaming = false;
    this.viewers.clear();
  }

  getViewerCount(): number {
    return this.viewers.size;
  }

  cleanup() {
    if (this.webrtcService) {
      this.webrtcService.cleanup();
    }
    this.isStreaming = false;
    this.viewers.clear();
  }
}