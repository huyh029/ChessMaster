import React, { useEffect, useState } from 'react';
import Layout from './Layout';
import Avatar from './Avatar';
import { matchApi, type LiveMatch } from '../utils/api';
import { io, Socket } from 'socket.io-client';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface WatchPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

const WatchPage: React.FC<WatchPageProps> = ({ onNavigate, currentView }) => {
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<LiveMatch | null>(null);
  const [connectedToSocket, setConnectedToSocket] = useState(false);
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [watchMode, setWatchMode] = useState<'board' | 'screen'>('board');
  const [chatMessages, setChatMessages] = useState<Array<{id: string, user: string, message: string, timestamp: Date, avatar?: string}>>([]);
  const [newChatMessage, setNewChatMessage] = useState('');
  const [showChat, setShowChat] = useState(true);
  const [viewerCount, setViewerCount] = useState(0);

  // Check server health
  const checkServerHealth = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
      const healthUrl = apiUrl.replace('/api', '/health') || "http://localhost:5000/health";
      
      const response = await fetch(healthUrl, { 
        method: 'GET',
        timeout: 5000 
      } as any);
      
      if (response.ok) {
        setServerStatus('online');
        return true;
      } else {
        setServerStatus('offline');
        return false;
      }
    } catch (err) {
      console.log("Server health check failed:", err);
      setServerStatus('offline');
      return false;
    }
  };

  // Monitor screen share status and force re-render
  const [screenShareActive, setScreenShareActive] = useState(false);
  
  useEffect(() => {
    const checkScreenShareStatus = () => {
      const isActive = localStorage.getItem('screenShareActive') === 'true';
      const hasStream = !!(window as any).currentScreenStream;
      
      setScreenShareActive(isActive);
      
      // If watching screen share but stream is gone, close modal
      if (watchMode === 'screen' && !isActive && !hasStream) {
        setSelectedMatch(null);
        setWatchMode('board');
      }
    };

    // Check immediately
    checkScreenShareStatus();
    
    const interval = setInterval(checkScreenShareStatus, 1000);
    return () => clearInterval(interval);
  }, [watchMode]);

  // Auto-reconnect when modal is opened
  useEffect(() => {
    if (selectedMatch && watchMode === 'screen') {
      // Small delay to ensure modal is fully rendered
      const timer = setTimeout(() => {
        // If no existing connection, try to reconnect
        if (!(window as any).viewerSocket || !(window as any).currentScreenStream) {
          console.log('Modal opened, attempting to reconnect to stream...');
          handleWatchMatch(selectedMatch, 'screen');
        }
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [selectedMatch, watchMode]);

  useEffect(() => {
    const fetchLiveMatches = async () => {
      try {
        // First check if server is running
        const serverOnline = await checkServerHealth();
        if (!serverOnline) {
          throw new Error("Backend server is not running. Please start the server and try again.");
        }

        const token = localStorage.getItem("authToken");
        console.log("WatchPage: Fetching live matches...");
        console.log("WatchPage: Token exists:", !!token);
        console.log("WatchPage: API URL:", import.meta.env.VITE_API_URL || "http://localhost:5000/api");
        
        const response = await matchApi.getLiveMatches(token);
        console.log("WatchPage: API Response:", response);
        
        const matches = response.matches || [];
        
        setLiveMatches(matches);
        
        console.log("WatchPage: Live matches set:", matches.length);
      } catch (err: any) {
        console.error("WatchPage: API Error:", err);
        console.error("WatchPage: Error details:", {
          message: err?.message,
          status: err?.status,
          response: err?.response
        });
        
        // Set appropriate error message
        if (err?.message?.includes('Backend server is not running')) {
          setError(err.message);
        } else if (err?.message?.includes('fetch') || err?.message?.includes('network') || err?.message?.includes('Failed to fetch')) {
          setError("Cannot connect to server. Please check if the backend is running on " + (import.meta.env.VITE_API_URL || "http://localhost:5000"));
        } else {
          setError(err?.message || "Failed to load live matches");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchLiveMatches();

    // Also connect to WebRTC signaling to detect active screen shares
    const connectToDetectScreenShares = async () => {
      try {
        const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
        const { io } = await import('socket.io-client');
        const detectionSocket = io(socketUrl);
        
        detectionSocket.on('connect', () => {
          console.log('WatchPage: Connected to detect screen shares');
          
          // Request any active screen shares
          detectionSocket.emit('request-screen-shares');
        });

        // Listen for active screen shares
        detectionSocket.on('screen-share-available', (data) => {
          console.log('WatchPage: Found active screen share:', data);
          
          // Update localStorage to trigger re-render
          localStorage.setItem('screenShareActive', 'true');
          localStorage.setItem('screenShareStreamerId', data.streamerId);
          localStorage.setItem('currentStreamMatchId', data.matchId);
          
          // Force re-render
          setScreenShareActive(true);
        });

        // Listen for screen shares stopping
        detectionSocket.on('screen-share-stopped', (data) => {
          console.log('WatchPage: Screen share stopped:', data);
          
          // Clear localStorage
          localStorage.removeItem('screenShareActive');
          localStorage.removeItem('screenShareStreamerId');
          localStorage.removeItem('currentStreamMatchId');
          
          // Force re-render
          setScreenShareActive(false);
        });

        // Store socket for cleanup
        (window as any).detectionSocket = detectionSocket;
        
      } catch (err) {
        console.error('WatchPage: Failed to connect for screen share detection:', err);
      }
    };

    connectToDetectScreenShares();

    // Setup socket connection for real-time updates
    const token = localStorage.getItem("authToken");
    const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
    const newSocket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('Connected to live matches socket');
      setConnectedToSocket(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from live matches socket');
      setConnectedToSocket(false);
    });

    newSocket.on('live:match-upsert', (data: { match: LiveMatch }) => {
      setLiveMatches(prev => {
        const existing = prev.find(m => m.id === data.match.id);
        if (existing) {
          return prev.map(m => m.id === data.match.id ? data.match : m);
        } else {
          return [data.match, ...prev];
        }
      });
    });

    newSocket.on('live:match-remove', (data: { batchId: string }) => {
      setLiveMatches(prev => prev.filter(m => m.id !== data.batchId));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      
      // Cleanup detection socket
      const detectionSocket = (window as any).detectionSocket;
      if (detectionSocket) {
        detectionSocket.disconnect();
        (window as any).detectionSocket = null;
      }
    };
  }, []);

  const handleWatchMatch = (match: LiveMatch, mode: 'board' | 'screen' = 'board') => {
    if (mode === 'screen') {
      setSelectedMatch(match);
      setWatchMode('screen');
      
      console.log('Opening screen share viewer for match:', match.id);
      
      // Connect to WebRTC signaling to watch screen share
      const connectToScreenShare = async () => {
        try {
          // Cleanup any existing connections first
          const existingSocket = (window as any).viewerSocket;
          if (existingSocket) {
            existingSocket.disconnect();
            (window as any).viewerSocket = null;
          }
          
          const existingPeer = (window as any).currentPeerConnection;
          if (existingPeer) {
            existingPeer.close();
            (window as any).currentPeerConnection = null;
          }
          
          const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
          const { io } = await import('socket.io-client');
          const viewerSocket = io(socketUrl);
          
          viewerSocket.on('connect', () => {
            console.log('Connected to WebRTC signaling as viewer');
            
            // Listen for any active screen shares first
            viewerSocket.on('screen-share-available', (data) => {
              console.log('Found active screen share:', data);
              
              // Join this screen share
              viewerSocket.emit('join-screen-share', {
                matchId: data.matchId,
                viewerId: `viewer-${Date.now()}`
              });
            });
            
            // Try to find active screen share by checking multiple possible match IDs
            const possibleMatchIds = [
              match.id, // Original match ID
              `screen-share-${match.whitePlayer?.id}`, // White player's screen share
              `screen-share-${match.blackPlayer?.id}`, // Black player's screen share
            ];
            
            // Try each possible match ID
            possibleMatchIds.forEach(matchId => {
              if (matchId && matchId !== 'screen-share-null') {
                console.log('Trying to join screen share with match ID:', matchId);
                viewerSocket.emit('join-screen-share', {
                  matchId: matchId,
                  viewerId: `viewer-${Date.now()}`
                });
              }
            });
            
            // Also request any available screen shares
            viewerSocket.emit('request-screen-shares');
          });

          // Listen for screen share availability
          viewerSocket.on('screen-share-available', (data) => {
            console.log('Screen share available:', data);
          });

          // Setup WebRTC peer connection for receiving video
          const peerConnection = new RTCPeerConnection({
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          });

          // Store peer connection globally for cleanup
          (window as any).currentPeerConnection = peerConnection;

          // Handle incoming video stream
          peerConnection.ontrack = (event) => {
            console.log('✅ Received video stream from streamer!');
            const remoteStream = event.streams[0];
            
            // Store stream globally so video element can access it
            (window as any).currentScreenStream = remoteStream;
            
            // Force re-render to show real video
            setSelectedMatch({...match});
          };

          // Handle ICE candidates
          peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
              viewerSocket.emit('webrtc-ice-candidate', {
                matchId: selectedMatch?.id,
                candidate: event.candidate,
                targetId: 'streamer' // Will be replaced with actual streamer socket ID
              });
            }
          };

          // Listen for WebRTC offers from streamer
          viewerSocket.on('webrtc-offer', async (data) => {
            console.log('📡 Received WebRTC offer from streamer:', data);
            
            try {
              // Set remote description (streamer's offer)
              await peerConnection.setRemoteDescription(data.offer);
              
              // Create answer
              const answer = await peerConnection.createAnswer();
              await peerConnection.setLocalDescription(answer);
              
              // Send answer back to streamer
              viewerSocket.emit('webrtc-answer', {
                matchId: data.matchId,
                answer: answer,
                targetId: data.fromId
              });
              
              console.log('📡 Sent WebRTC answer to streamer');
              
            } catch (err) {
              console.error('❌ WebRTC offer handling failed:', err);
            }
          });

          // Listen for ICE candidates from streamer
          viewerSocket.on('webrtc-ice-candidate', async (data) => {
            try {
              await peerConnection.addIceCandidate(data.candidate);
              console.log('📡 Added ICE candidate from streamer');
            } catch (err) {
              console.error('❌ ICE candidate failed:', err);
            }
          });

          // Store socket for cleanup
          (window as any).viewerSocket = viewerSocket;
          
          // Auto-retry connection if no stream after 3 seconds
          setTimeout(() => {
            if (!(window as any).currentScreenStream) {
              console.log('No stream received, retrying connection...');
              viewerSocket.emit('request-screen-shares');
              
              // Try all possible match IDs again
              const retryMatchIds = [
                match.id,
                `screen-share-${match.whitePlayer?.id}`,
                `screen-share-${match.blackPlayer?.id}`,
                localStorage.getItem('currentStreamMatchId')
              ].filter(Boolean);
              
              retryMatchIds.forEach(matchId => {
                if (matchId && matchId !== 'screen-share-null') {
                  viewerSocket.emit('join-screen-share', {
                    matchId: matchId,
                    viewerId: `viewer-${Date.now()}`
                  });
                }
              });
            }
          }, 3000);
          
        } catch (err) {
          console.error('Failed to connect to screen share:', err);
        }
      };
      
      connectToScreenShare();
    } else {
      // Store the match ID for analysis page (board view)
      localStorage.setItem("analysisBatchId", match.id);
      onNavigate('analysis');
    }
  };

  const getTimeControlLabel = (timeLimit: number) => {
    if (timeLimit === 1) return 'Bullet';
    if (timeLimit === 3) return 'Blitz';
    if (timeLimit <= 10) return 'Rapid';
    return 'Classical';
  };

  const getMatchTypeLabel = (type: string) => {
    switch (type) {
      case 'rank': return 'Ranked';
      case 'online': return 'Casual';
      default: return type;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="flex-1 flex flex-col py-6 px-4 md:px-8 lg:px-12 overflow-y-auto">
        <div className="w-full max-w-[1200px] mx-auto flex flex-col gap-6">
          {/* Header */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Live Matches</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">
                  Watch live games from players around the world
                </p>
              </div>
              <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${
                    serverStatus === 'online' ? 'bg-green-500 animate-pulse' : 
                    serverStatus === 'offline' ? 'bg-red-500' : 
                    'bg-yellow-500 animate-pulse'
                  }`}></div>
                  <span>
                    {serverStatus === 'online' ? 'Server Online' : 
                     serverStatus === 'offline' ? 'Server Offline' : 
                     'Checking...'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${connectedToSocket ? 'bg-blue-500 animate-pulse' : 'bg-gray-500'}`}></div>
                  <span>Socket {connectedToSocket ? 'Connected' : 'Disconnected'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">visibility</span>
                  <span>{liveMatches.length} live matches</span>
                </div>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <button className="px-4 py-2 bg-[#1152d4] text-white rounded-lg font-medium text-sm">
                All Matches
              </button>
              

              <button className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium text-sm hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                Ranked Only
              </button>
              <button className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium text-sm hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                High Rating
              </button>
              <button className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium text-sm hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                Bullet
              </button>
              <button className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-medium text-sm hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                Blitz
              </button>
            </div>
          </div>

          {/* Active Screen Shares Section - Always show for testing */}
          {(screenShareActive || localStorage.getItem('screenShareActive') === 'true') && (
            <div className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Active Screen Share</h2>
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm font-medium rounded">
                    LIVE
                  </span>
                </div>
              </div>
              
              <div className="bg-white dark:bg-slate-800 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                    {localStorage.getItem('screenShareStreamerId')?.charAt(0)?.toUpperCase() || 'S'}
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-white">
                      {localStorage.getItem('screenShareStreamerId') || 'Unknown Streamer'}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Currently sharing screen</p>
                  </div>
                </div>
                
                <button 
                  onClick={() => {
                    // Create a mock match for screen share viewing
                    const mockMatch = {
                      id: `screen-share-${localStorage.getItem('screenShareStreamerId')}`,
                      whitePlayer: { name: localStorage.getItem('screenShareStreamerId') || 'Streamer' },
                      blackPlayer: { name: 'Screen Share' }
                    };
                    handleWatchMatch(mockMatch as any, 'screen');
                  }}
                  className="w-full px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[20px]">screen_share</span>
                  Watch Live Screen Share
                </button>
              </div>
              
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <span className="material-symbols-outlined text-[16px] mr-1">info</span>
                Someone is currently sharing their screen. Click above to watch their live gameplay!
              </p>
            </div>
          )}

          {/* Content */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-[#1152d4] border-t-transparent rounded-full animate-spin"></div>
                <span className="text-slate-500 dark:text-slate-400">Loading live matches...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-red-600 dark:text-red-400">error</span>
                <span className="text-red-800 dark:text-red-200 font-medium">Error loading matches</span>
              </div>
              <p className="text-red-600 dark:text-red-400 text-sm mt-1">{error}</p>
              <div className="mt-3 space-y-2">
                <button 
                  onClick={() => {
                    setError(null);
                    setLoading(true);
                    // Retry fetch
                    const fetchLiveMatches = async () => {
                      try {
                        const token = localStorage.getItem("authToken");
                        const response = await matchApi.getLiveMatches(token);
                        setLiveMatches(response.matches || []);
                      } catch (err: any) {
                        setError(err?.message || "Failed to load live matches");
                      } finally {
                        setLoading(false);
                      }
                    };
                    fetchLiveMatches();
                  }}
                  className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors"
                >
                  Retry
                </button>
                <div className="text-xs text-red-500 mt-2">
                  <p>Server: {import.meta.env.VITE_API_URL || "http://localhost:5000/api"}</p>
                </div>
              </div>
            </div>
          )}

          {serverStatus === 'offline' && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
              <div className="mb-4">
                <span className="material-symbols-outlined text-6xl text-red-600 dark:text-red-400">cloud_off</span>
              </div>
              <h3 className="text-xl font-bold text-red-800 dark:text-red-200 mb-2">Backend Server Not Running</h3>
              <p className="text-red-700 dark:text-red-300 mb-4">
                Cannot connect to the chess server. Please start the backend to view live matches.
              </p>
              <div className="bg-red-100 dark:bg-red-900/40 rounded-lg p-4 mb-4 text-left">
                <p className="text-sm font-medium text-red-800 dark:text-red-200 mb-2">How to start the server:</p>
                <ol className="text-sm text-red-700 dark:text-red-300 space-y-1 list-decimal list-inside">
                  <li>Open terminal in the project folder</li>
                  <li>Run: <code className="bg-red-200 dark:bg-red-800 px-2 py-0.5 rounded font-mono">cd be</code></li>
                  <li>Run: <code className="bg-red-200 dark:bg-red-800 px-2 py-0.5 rounded font-mono">npm start</code></li>
                  <li>Wait for "Server running on port 5000"</li>
                  <li>Click "Check Again" below</li>
                </ol>
              </div>
              <div className="text-xs text-red-600 dark:text-red-400 mb-4">
                <p><strong>Server URL:</strong> {import.meta.env.VITE_API_URL || "http://localhost:5000/api"}</p>
              </div>
              <button 
                onClick={async () => {
                  setServerStatus('checking');
                  const isOnline = await checkServerHealth();
                  if (isOnline) {
                    window.location.reload();
                  }
                }}
                className="px-6 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
              >
                Check Again
              </button>
            </div>
          )}

          {!loading && !error && liveMatches.length === 0 && (
            <div className="text-center py-12">
              <div className="mb-4">
                <span className="material-symbols-outlined text-6xl text-slate-400">tv_off</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Live Matches</h3>
              <p className="text-slate-500 dark:text-slate-400 mb-6">
                There are no live matches at the moment. Check back later or start your own game!
              </p>
              <button 
                onClick={() => onNavigate('new-match')}
                className="px-6 py-3 bg-[#1152d4] text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
              >
                Start a Match
              </button>
            </div>
          )}



          {!loading && !error && liveMatches.length > 0 && serverStatus === 'online' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {liveMatches.map((match) => (
                <div 
                  key={match.id}
                  className="bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
                >
                  {/* Match Header */}
                  <div className="p-4 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium text-slate-900 dark:text-white">LIVE</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-full">
                          {getMatchTypeLabel(match.type)}
                        </span>
                        <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-full">
                          {match.timeLimit}+0 {getTimeControlLabel(match.timeLimit)}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Started {formatTimeAgo(match.createdAt)}
                    </p>
                  </div>

                  {/* Players */}
                  <div className="p-4 space-y-3">
                    {/* White Player */}
                    <div className="flex items-center gap-3">
                      <Avatar 
                        src={null}
                        name={match.whitePlayer?.name || "White Player"}
                        size="sm"
                        className="size-10"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 bg-white border border-slate-300 rounded-sm"></span>
                          <h4 className="font-medium text-slate-900 dark:text-white truncate">
                            {match.whitePlayer?.name || "White Player"}
                          </h4>
                        </div>
                        {match.whitePlayer?.rating && (
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {match.whitePlayer.rating} • {match.whitePlayer.rank || 'Unranked'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* VS Divider */}
                    <div className="flex items-center justify-center">
                      <span className="text-xs font-bold text-slate-400 dark:text-slate-500 px-3 py-1 bg-slate-50 dark:bg-slate-800 rounded-full">
                        VS
                      </span>
                    </div>

                    {/* Black Player */}
                    <div className="flex items-center gap-3">
                      <Avatar 
                        src={null}
                        name={match.blackPlayer?.name || "Black Player"}
                        size="sm"
                        className="size-10"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 bg-slate-800 border border-slate-600 rounded-sm"></span>
                          <h4 className="font-medium text-slate-900 dark:text-white truncate">
                            {match.blackPlayer?.name || "Black Player"}
                          </h4>
                        </div>
                        {match.blackPlayer?.rating && (
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {match.blackPlayer.rating} • {match.blackPlayer.rank || 'Unranked'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-4 pt-0 space-y-2">
                    <button 
                      onClick={() => handleWatchMatch(match, 'board')}
                      className="w-full px-4 py-2 bg-[#1152d4] text-white rounded-lg font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">grid_view</span>
                      Watch Board
                    </button>
                    
                    <button 
                      onClick={() => handleWatchMatch(match, 'screen')}
                      className="w-full px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">screen_share</span>
                      Watch Screen (Demo)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Screen Share Viewer Modal */}
      {selectedMatch && watchMode === 'screen' && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-6"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setSelectedMatch(null);
              setWatchMode('board');
            } else if (e.key === 'f' || e.key === 'F') {
              const videoContainer = document.querySelector('.screen-share-video-container');
              if (videoContainer) {
                if (document.fullscreenElement) {
                  document.exitFullscreen();
                } else {
                  videoContainer.requestFullscreen();
                }
              }
            }
          }}
          tabIndex={0}
        >
          <div className="bg-white dark:bg-[#1e232e] rounded-xl max-w-4xl w-full max-h-[75vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {selectedMatch.whitePlayer?.name} vs {selectedMatch.blackPlayer?.name}
                </h3>
                <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm font-medium rounded">
                  LIVE SCREEN
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowChat(!showChat)}
                  className={`p-2 rounded-lg transition-colors ${showChat ? 'bg-[#1152d4] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                >
                  <span className="material-symbols-outlined">chat</span>
                </button>
                <button 
                  onClick={() => {
                    // Cleanup viewer socket
                    const viewerSocket = (window as any).viewerSocket;
                    if (viewerSocket) {
                      viewerSocket.disconnect();
                      (window as any).viewerSocket = null;
                    }
                    
                    // Cleanup peer connection
                    const peerConnection = (window as any).currentPeerConnection;
                    if (peerConnection) {
                      peerConnection.close();
                      (window as any).currentPeerConnection = null;
                    }
                    
                    // Don't cleanup the stream - keep it for next time
                    // (window as any).currentScreenStream = null;
                    
                    setSelectedMatch(null);
                    setWatchMode('board');
                    setChatMessages([]);
                    setNewChatMessage('');
                  }}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>

            {/* Main Content - Screen Share Video */}
            <div className="relative bg-slate-900 h-80 screen-share-video-container">
              {/* Check if real stream exists */}
              {(window as any).currentScreenStream ? (
                <video
                  ref={(video) => {
                    if (video && (window as any).currentScreenStream) {
                      video.srcObject = (window as any).currentScreenStream;
                      video.play().catch(console.error);
                      console.log('Video element connected to real stream');
                    }
                  }}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-contain"
                  onLoadedMetadata={() => console.log('Video metadata loaded')}
                  onError={(e) => console.error('Video error:', e)}
                />
              ) : localStorage.getItem('screenShareActive') === 'true' ? (
                /* Real screen share is active but not yet connected */
                <div className="w-full h-full bg-slate-900 flex items-center justify-center relative">
                  <div className="text-center text-white">
                    <div className="mb-4">
                      <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    </div>
                    <h3 className="text-xl font-bold mb-2">Connecting to Stream</h3>
                    <p className="text-sm opacity-75 mb-4">
                      Establishing WebRTC connection with {selectedMatch?.whitePlayer?.name || 'streamer'}...
                    </p>
                    <div className="bg-slate-800 rounded-lg p-3 text-xs">
                      <p>✅ WebRTC signaling: Connected</p>
                      <p>🔄 Peer connection: Establishing</p>
                      <p>📡 Stream data: Waiting</p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Demo screen share content */
                <div className="w-full h-full bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 flex items-center justify-center relative overflow-hidden">
                  {/* Animated background */}
                  <div className="absolute inset-0 opacity-20">
                    <div className="absolute top-10 left-10 w-32 h-32 bg-white rounded-full animate-pulse"></div>
                    <div className="absolute top-32 right-20 w-24 h-24 bg-yellow-400 rounded-full animate-bounce"></div>
                    <div className="absolute bottom-20 left-32 w-20 h-20 bg-green-400 rounded-full animate-ping"></div>
                  </div>
                  
                  {/* Demo chess board */}
                  <div className="relative z-10 text-center">
                    <div className="mb-6">
                      <div className="grid grid-cols-8 gap-1 w-64 h-64 mx-auto bg-amber-100 p-2 rounded-lg shadow-2xl">
                        {Array.from({ length: 64 }, (_, i) => {
                          const row = Math.floor(i / 8);
                          const col = i % 8;
                          const isLight = (row + col) % 2 === 0;
                          return (
                            <div
                              key={i}
                              className={`aspect-square flex items-center justify-center text-lg ${
                                isLight ? 'bg-amber-50' : 'bg-amber-800'
                              }`}
                            >
                              {/* Add some chess pieces */}
                              {i === 0 && '♜'}
                              {i === 7 && '♜'}
                              {i === 56 && '♖'}
                              {i === 63 && '♖'}
                              {i === 28 && '♔'}
                              {i === 35 && '♚'}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    
                    <div className="text-white space-y-2">
                      <h3 className="text-2xl font-bold">Demo Screen Share</h3>
                      <p className="text-lg opacity-90">
                        {selectedMatch?.whitePlayer?.name} vs {selectedMatch?.blackPlayer?.name}
                      </p>
                      <p className="text-sm opacity-75">
                        This is a demo of what screen sharing would look like
                      </p>
                      <div className="mt-4 flex items-center justify-center gap-2">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium">LIVE DEMO</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Live indicator */}
              <div className="absolute top-4 left-4 px-3 py-1 bg-red-600 text-white text-sm font-bold rounded-full flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                {(window as any).currentScreenStream ? 'LIVE STREAM' : 'DEMO MODE'}
              </div>
              
              {/* Controls overlay */}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">Live Screen Share</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      const videoContainer = document.querySelector('.screen-share-video-container');
                      if (videoContainer) {
                        if (document.fullscreenElement) {
                          document.exitFullscreen();
                        } else {
                          videoContainer.requestFullscreen();
                        }
                      }
                    }}
                    className="px-3 py-1 bg-slate-800 bg-opacity-75 text-white rounded text-sm hover:bg-opacity-90 transition-colors flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">fullscreen</span>
                    Fullscreen
                  </button>
                  
                  <button 
                    onClick={() => handleWatchMatch(selectedMatch, 'board')}
                    className="px-3 py-1 bg-[#1152d4] text-white rounded text-sm hover:bg-blue-600 transition-colors"
                  >
                    Board View
                  </button>
                </div>
              </div>
            </div>

            {/* Info & Stats */}
            <div className="p-2 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-slate-500">info</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    Watching {selectedMatch.whitePlayer?.name || 'Player'}'s live screen
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">visibility</span>
                    <span>Live View</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">signal_cellular_alt</span>
                    <span>HD Quality</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => handleWatchMatch(selectedMatch, 'board')}
                    className="text-sm text-[#1152d4] hover:text-blue-600 transition-colors flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">grid_view</span>
                    Switch to Interactive Board
                  </button>
                </div>
                
                <div className="text-xs text-slate-500">
                  Press F11 or click Fullscreen for better viewing experience
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default WatchPage;