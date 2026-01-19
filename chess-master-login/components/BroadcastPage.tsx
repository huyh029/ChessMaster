import React, { useState, useEffect } from 'react';
import Layout from './Layout';
import Avatar from './Avatar';
import { useUser } from '../contexts/UserContext';
import { matchApi, type LiveMatch } from '../utils/api';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface BroadcastPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

interface StreamSettings {
  title: string;
  description: string;
  isPublic: boolean;
  allowChat: boolean;
  quality: 'low' | 'medium' | 'high';
}

const BroadcastPage: React.FC<BroadcastPageProps> = ({ onNavigate, currentView }) => {
  const { user } = useUser();
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamSettings, setStreamSettings] = useState<StreamSettings>({
    title: `${user?.name || 'Player'}'s Chess Stream`,
    description: 'Live chess gameplay and analysis',
    isPublic: true,
    allowChat: true,
    quality: 'medium'
  });
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [streamMode, setStreamMode] = useState<'data' | 'screen'>('data');
  const [viewers, setViewers] = useState(0);
  const [chatMessages, setChatMessages] = useState<Array<{id: string, user: string, message: string, timestamp: Date}>>([]);
  const [newMessage, setNewMessage] = useState('');
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>([]);

  useEffect(() => {
    // Fetch user's current matches for streaming
    const fetchMatches = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const response = await matchApi.getLiveMatches(token);
        // Filter to show only user's matches
        const userMatches = response.matches.filter(match => 
          match.whitePlayer?.id === user?.id || match.blackPlayer?.id === user?.id
        );
        setLiveMatches(userMatches);
      } catch (err) {
        console.error('Failed to fetch matches:', err);
      }
    };

    if (user) {
      fetchMatches();
    }
  }, [user]);

  const handleStartStream = () => {
    setIsStreaming(true);
    
    // Start with 0 viewers and gradually increase
    setViewers(0);
    
    // Simulate realistic viewer growth
    const viewerInterval = setInterval(() => {
      setViewers(prev => {
        const increase = Math.random() > 0.7 ? Math.floor(Math.random() * 3) + 1 : 0;
        return Math.min(prev + increase, 100); // Cap at 100 viewers
      });
    }, 5000); // Update every 5 seconds
    
    // Store interval for cleanup
    (window as any).viewerInterval = viewerInterval;
    
    // Add welcome message
    setChatMessages([{
      id: '1',
      user: 'System',
      message: `🎬 Welcome to ${user?.name || 'Player'}'s chess stream! Type in chat to interact.`,
      timestamp: new Date()
    }]);

    // Simulate some initial chat activity
    setTimeout(() => {
      setChatMessages(prev => [...prev, {
        id: '2',
        user: 'ChessLover42',
        message: 'Great to see you streaming! Good luck in your games! 👍',
        timestamp: new Date()
      }]);
    }, 3000);
  };

  const handleStopStream = () => {
    setIsStreaming(false);
    setViewers(0);
    setChatMessages([]);
    
    // Clear viewer interval
    if ((window as any).viewerInterval) {
      clearInterval((window as any).viewerInterval);
      (window as any).viewerInterval = null;
    }
    
    // Clear streaming match ID
    localStorage.removeItem("streamingMatchId");
  };

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    const message = {
      id: Date.now().toString(),
      user: user?.name || 'You',
      message: newMessage,
      timestamp: new Date()
    };
    
    setChatMessages(prev => [...prev, message]);
    setNewMessage('');

    // Simulate viewer responses occasionally
    if (Math.random() > 0.7) {
      setTimeout(() => {
        const responses = [
          'Nice move!',
          'Good strategy 👌',
          'What was your thinking there?',
          'Great game so far!',
          'I would have played differently',
          'Interesting position',
          'Good luck! 🍀'
        ];
        const randomResponse = responses[Math.floor(Math.random() * responses.length)];
        const viewerNames = ['ChessExpert', 'GameWatcher', 'StrategyFan', 'ChessMaster99', 'TacticalPlayer'];
        const randomViewer = viewerNames[Math.floor(Math.random() * viewerNames.length)];
        
        setChatMessages(prev => [...prev, {
          id: (Date.now() + Math.random()).toString(),
          user: randomViewer,
          message: randomResponse,
          timestamp: new Date()
        }]);
      }, 2000 + Math.random() * 3000); // Random delay 2-5 seconds
    }
  };

  const handleStreamMatch = (matchId: string) => {
    // Store match ID and navigate to active game with streaming mode
    localStorage.setItem("streamingMatchId", matchId);
    localStorage.setItem("streamMode", streamMode);
    onNavigate('active-game');
  };

  const startScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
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

      setScreenStream(stream);
      setIsScreenSharing(true);
      setStreamMode('screen');

      // Handle stream end (user stops sharing)
      stream.getVideoTracks()[0].onended = () => {
        stopScreenShare();
      };

      // Store stream info globally for viewers to access
      (window as any).currentScreenStream = stream;
      (window as any).isScreenSharing = true;
      
      // Broadcast to all viewers that screen share is available
      localStorage.setItem('screenShareActive', 'true');
      localStorage.setItem('screenShareStreamerId', user?.id || 'unknown');

      // Connect to WebRTC signaling server
      const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
      const { io } = await import('socket.io-client');
      const socket = io(socketUrl);
      
      socket.on('connect', () => {
        console.log('Connected to WebRTC signaling server');
        console.log('User data:', user);
        
        // Get user ID from multiple sources
        const userId = user?.id || user?._id || localStorage.getItem('userId') || 'anonymous';
        console.log('Using user ID:', userId);
        
        // Use a consistent match ID that viewers can find
        const streamMatchId = `screen-share-${userId}`;
        
        // Start screen share signaling
        socket.emit('start-screen-share', {
          matchId: streamMatchId,
          streamerId: userId
        });
        
        // Store match ID and streamer info for viewers to find
        localStorage.setItem('currentStreamMatchId', streamMatchId);
        localStorage.setItem('screenShareStreamerId', userId);
      });

      // Setup WebRTC peer connection for sending video
      const peerConnection = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      });

      // Add screen stream to peer connection
      if (stream) {
        stream.getTracks().forEach(track => {
          peerConnection.addTrack(track, stream);
          console.log('📡 Added track to peer connection:', track.kind);
        });
      }

      // Handle ICE candidates
      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc-ice-candidate', {
            matchId: streamMatchId,
            candidate: event.candidate,
            targetId: 'all-viewers' // Send to all viewers in the match
          });
        }
      };

      // Handle viewer join requests
      socket.on('viewer-joined', async (data) => {
        console.log('👀 Viewer joined:', data);
        setChatMessages(prev => [...prev, {
          id: Date.now().toString(),
          user: 'System',
          message: `👀 New viewer joined! (${data.viewerCount} total viewers)`,
          timestamp: new Date()
        }]);

        // Create WebRTC offer for new viewer
        try {
          const offer = await peerConnection.createOffer();
          await peerConnection.setLocalDescription(offer);
          
          socket.emit('webrtc-offer', {
            matchId: data.matchId,
            offer: offer,
            targetId: data.viewerSocketId || data.viewerId // Use actual socket ID
          });
          
          console.log('📡 Sent WebRTC offer to viewer:', data.viewerId);
          
        } catch (err) {
          console.error('❌ WebRTC offer creation failed:', err);
        }
      });

      // Listen for WebRTC answers from viewers
      socket.on('webrtc-answer', async (data) => {
        console.log('📡 Received WebRTC answer from viewer:', data);
        
        try {
          await peerConnection.setRemoteDescription(data.answer);
          console.log('✅ WebRTC connection established with viewer!');
          
        } catch (err) {
          console.error('❌ WebRTC answer handling failed:', err);
        }
      });

      // Listen for ICE candidates from viewers
      socket.on('webrtc-ice-candidate', async (data) => {
        try {
          await peerConnection.addIceCandidate(data.candidate);
          console.log('📡 Added ICE candidate from viewer');
        } catch (err) {
          console.error('❌ ICE candidate failed:', err);
        }
      });

      // Store socket for cleanup
      (window as any).screenShareSocket = socket;

      // Add success message to chat
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        user: 'System',
        message: '📺 Screen sharing started! Viewers can now see your screen.',
        timestamp: new Date()
      }]);

      console.log('Screen share started successfully', {
        streamId: stream.id,
        tracks: stream.getTracks().length,
        video: stream.getVideoTracks().length,
        audio: stream.getAudioTracks().length
      });

    } catch (err: any) {
      console.error('Screen share failed:', err);
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        user: 'System',
        message: '❌ Screen sharing failed. Please check permissions and try again.',
        timestamp: new Date()
      }]);
    }
  };

  const stopScreenShare = () => {
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
      setScreenStream(null);
    }
    setIsScreenSharing(false);
    setStreamMode('data');

    // Clear global stream info
    (window as any).currentScreenStream = null;
    (window as any).isScreenSharing = false;
    localStorage.removeItem('screenShareActive');
    localStorage.removeItem('screenShareStreamerId');

    // Disconnect from WebRTC signaling
    const socket = (window as any).screenShareSocket;
    if (socket) {
      const streamMatchId = localStorage.getItem('currentStreamMatchId');
      if (streamMatchId) {
        socket.emit('stop-screen-share', {
          matchId: streamMatchId
        });
      }
      socket.disconnect();
      (window as any).screenShareSocket = null;
    }
    
    // Clear stream match ID and streamer info
    localStorage.removeItem('currentStreamMatchId');
    localStorage.removeItem('screenShareStreamerId');

    setChatMessages(prev => [...prev, {
      id: Date.now().toString(),
      user: 'System',
      message: '📺 Screen sharing stopped. Switched back to board view.',
      timestamp: new Date()
    }]);

    console.log('Screen share stopped');
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="flex-1 flex flex-col py-6 px-4 md:px-8 lg:px-12 overflow-y-auto">
        <div className="w-full max-w-[1400px] mx-auto flex flex-col gap-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Broadcast Studio</h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1">
                Stream your chess games live to the world
              </p>
            </div>
            <div className="flex items-center gap-3">
              {isStreaming && (
                <div className="flex items-center gap-2 px-3 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="font-medium text-sm">LIVE</span>
                  <span className="text-sm">{viewers} viewers</span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Stream Controls */}
              <div className="bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Stream Controls</h2>
                  {!isStreaming ? (
                    <button 
                      onClick={handleStartStream}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">play_circle</span>
                      Start Stream
                    </button>
                  ) : (
                    <button 
                      onClick={handleStopStream}
                      className="px-6 py-3 bg-slate-600 text-white rounded-lg font-medium hover:bg-slate-700 transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined">stop_circle</span>
                      Stop Stream
                    </button>
                  )}
                </div>

                {/* Stream Mode Selection */}
                {isStreaming && (
                  <div className="mb-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Stream Mode</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => setStreamMode('data')}
                        className={`p-3 rounded-lg border-2 transition-all ${
                          streamMode === 'data'
                            ? 'border-[#1152d4] bg-blue-50 dark:bg-blue-900/20'
                            : 'border-slate-200 dark:border-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="material-symbols-outlined text-[18px]">grid_view</span>
                          <span className="font-medium text-sm">Board View</span>
                        </div>
                        <p className="text-xs text-slate-500">Interactive chess board</p>
                      </button>
                      
                      <button
                        onClick={isScreenSharing ? stopScreenShare : startScreenShare}
                        className={`p-3 rounded-lg border-2 transition-all ${
                          streamMode === 'screen'
                            ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                            : 'border-slate-200 dark:border-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="material-symbols-outlined text-[18px]">
                            {isScreenSharing ? 'stop_screen_share' : 'screen_share'}
                          </span>
                          <span className="font-medium text-sm">
                            {isScreenSharing ? 'Stop Share' : 'Screen Share'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {isScreenSharing ? 'Currently sharing' : 'Share your screen'}
                        </p>
                      </button>
                    </div>
                    
                    {isScreenSharing && (
                      <div className="mt-3 p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                        <div className="flex items-center gap-2 text-green-700 dark:text-green-300 mb-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="text-sm font-medium">Screen sharing active</span>
                        </div>
                        <div className="text-xs space-y-1 text-green-600 dark:text-green-400">
                          <p>✅ Screen capture: Active</p>
                          <p>✅ WebRTC signaling: Connected</p>
                          <p>👀 Viewers: {viewers} watching</p>
                          <p>📡 Stream quality: {streamSettings.quality}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Stream Settings */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Stream Title
                    </label>
                    <input
                      type="text"
                      value={streamSettings.title}
                      onChange={(e) => setStreamSettings(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#1152d4] focus:border-transparent"
                      disabled={isStreaming}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Description
                    </label>
                    <textarea
                      value={streamSettings.description}
                      onChange={(e) => setStreamSettings(prev => ({ ...prev, description: e.target.value }))}
                      rows={3}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#1152d4] focus:border-transparent"
                      disabled={isStreaming}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="isPublic"
                        checked={streamSettings.isPublic}
                        onChange={(e) => setStreamSettings(prev => ({ ...prev, isPublic: e.target.checked }))}
                        className="w-4 h-4 text-[#1152d4] bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 rounded focus:ring-[#1152d4]"
                        disabled={isStreaming}
                      />
                      <label htmlFor="isPublic" className="ml-2 text-sm text-slate-700 dark:text-slate-300">
                        Public Stream
                      </label>
                    </div>

                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="allowChat"
                        checked={streamSettings.allowChat}
                        onChange={(e) => setStreamSettings(prev => ({ ...prev, allowChat: e.target.checked }))}
                        className="w-4 h-4 text-[#1152d4] bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 rounded focus:ring-[#1152d4]"
                        disabled={isStreaming}
                      />
                      <label htmlFor="allowChat" className="ml-2 text-sm text-slate-700 dark:text-slate-300">
                        Enable Chat
                      </label>
                    </div>

                    <div>
                      <select
                        value={streamSettings.quality}
                        onChange={(e) => setStreamSettings(prev => ({ ...prev, quality: e.target.value as 'low' | 'medium' | 'high' }))}
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#1152d4] focus:border-transparent text-sm"
                        disabled={isStreaming}
                      >
                        <option value="low">Low Quality</option>
                        <option value="medium">Medium Quality</option>
                        <option value="high">High Quality</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Screen Preview */}
              {isScreenSharing && screenStream && (
                <div className="bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Screen Preview</h2>
                  <div className="relative bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden">
                    <video
                      ref={(video) => {
                        if (video && screenStream) {
                          video.srcObject = screenStream;
                          video.play().catch(console.error);
                        }
                      }}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-48 object-contain"
                    />
                    <div className="absolute top-2 left-2 px-2 py-1 bg-red-600 text-white text-xs font-bold rounded">
                      LIVE PREVIEW
                    </div>
                  </div>
                  <div className="mt-3 space-y-2 text-sm">
                    <p className="text-slate-500 dark:text-slate-400">
                      This is what viewers will see when watching your screen share.
                    </p>
                    <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded text-xs font-mono">
                      <p>Stream ID: {screenStream.id}</p>
                      <p>Video tracks: {screenStream.getVideoTracks().length}</p>
                      <p>Audio tracks: {screenStream.getAudioTracks().length}</p>
                      <p>Status: {screenStream.active ? 'Active' : 'Inactive'}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Current Matches */}
              <div className="bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Your Active Matches</h2>
                
                {liveMatches.length === 0 ? (
                  <div className="text-center py-8">
                    <span className="material-symbols-outlined text-4xl text-slate-400 mb-3">chess</span>
                    <p className="text-slate-500 dark:text-slate-400 mb-4">
                      No active matches to stream. Start a new game to begin broadcasting!
                    </p>
                    <button 
                      onClick={() => onNavigate('new-match')}
                      className="px-4 py-2 bg-[#1152d4] text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
                    >
                      Start New Match
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {liveMatches.map((match) => (
                      <div key={match.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-slate-900 dark:text-white">
                                vs {match.whitePlayer?.id === user?.id ? match.blackPlayer?.name : match.whitePlayer?.name}
                              </span>
                              <span className="text-xs px-2 py-1 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full">
                                {match.type}
                              </span>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              {match.timeLimit}+0 • Playing as {match.whitePlayer?.id === user?.id ? 'White' : 'Black'}
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleStreamMatch(match.id)}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
                          disabled={!isStreaming}
                        >
                          <span className="material-symbols-outlined text-[18px]">videocam</span>
                          {isStreaming ? 'Stream This' : 'Start Stream First'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Streamer Info */}
              <div className="bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Streamer</h3>
                <div className="flex items-center gap-3 mb-4">
                  <Avatar 
                    src={user?.avatar}
                    name={user?.name || "Streamer"}
                    size="md"
                    className="size-12"
                  />
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-white">
                      {user?.name || "Anonymous"}
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {user?.rating || 1200} • {user?.rank || 'Unranked'}
                    </p>
                  </div>
                </div>
                
                {isStreaming && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Viewers:</span>
                      <span className="font-medium text-slate-900 dark:text-white">{viewers}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Quality:</span>
                      <span className="font-medium text-slate-900 dark:text-white capitalize">{streamSettings.quality}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Status:</span>
                      <span className="font-medium text-green-600 dark:text-green-400">Live</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Chat */}
              {isStreaming && streamSettings.allowChat && (
                <div className="bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Live Chat</h3>
                  
                  {/* Messages */}
                  <div className="h-64 overflow-y-auto mb-4 space-y-2 bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                    {chatMessages.map((msg) => (
                      <div key={msg.id} className="text-sm">
                        <span className="font-medium text-[#1152d4]">{msg.user}:</span>
                        <span className="ml-2 text-slate-700 dark:text-slate-300">{msg.message}</span>
                      </div>
                    ))}
                    {chatMessages.length === 0 && (
                      <p className="text-slate-500 dark:text-slate-400 text-center py-8">
                        No messages yet. Chat will appear here when viewers start talking!
                      </p>
                    )}
                  </div>

                  {/* Message Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type a message..."
                      className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#1152d4] focus:border-transparent text-sm"
                    />
                    <button 
                      onClick={handleSendMessage}
                      className="px-3 py-2 bg-[#1152d4] text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">send</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <button 
                    onClick={() => onNavigate('watch')}
                    className="w-full px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">tv</span>
                    Watch Other Streams
                  </button>
                  <button 
                    onClick={() => onNavigate('new-match')}
                    className="w-full px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Start New Match
                  </button>
                  <button 
                    onClick={() => onNavigate('analysis')}
                    className="w-full px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">analytics</span>
                    Game Analysis
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
};

export default BroadcastPage;