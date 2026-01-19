
import React, { useState, useEffect, useRef, useContext } from 'react';
import Layout from './Layout';
import Avatar from './Avatar';
import { matchApi, queueApi, roomApi, friendApi, type FriendRecord } from '../utils/api';
import { io, Socket } from 'socket.io-client';
import { useUser } from '../contexts/UserContext';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface NewMatchPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

const NewMatchPage: React.FC<NewMatchPageProps> = ({ onNavigate, currentView }) => {
  const { user } = useUser();
  const [opponent, setOpponent] = useState<'computer' | 'local' | 'online'>('computer');
  const [timeControl, setTimeControl] = useState<'bullet' | 'blitz' | 'rapid' | 'classical' | 'unlimited'>('blitz');
  const [side, setSide] = useState<'white' | 'random' | 'black'>('random');
  const [computerDifficulty, setComputerDifficulty] = useState(5);
  const [invitedFriend, setInvitedFriend] = useState<any | null>(null);
  const [pendingInvitations, setPendingInvitations] = useState<{[friendId: string]: 'pending' | 'accepted' | 'declined'}>({});
  const [receivedInvitations, setReceivedInvitations] = useState<Array<{
    id: string;
    from: any;
    roomCode: string;
    timeLimit: number;
    timestamp: Date;
  }>>([]);
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomStatus, setRoomStatus] = useState<string | null>(null);
  const [currentRoom, setCurrentRoom] = useState<{ roomId: string; isHost: boolean } | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const roomPollRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const autoRoomRequestedRef = useRef(false);
  const [guestJoined, setGuestJoined] = useState(false);
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [isWaitingForHost, setIsWaitingForHost] = useState(false);

  // Generate Room Code when switching to Online mode
  useEffect(() => {
    if (opponent === 'online') {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let code = '';
      for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
      code += '-';
      for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
      setRoomCode(code);
    }
  }, [opponent]);

  // Reset guest joined status and invited friend when not online
  useEffect(() => {
    if (opponent !== 'online') {
      setGuestJoined(false);
      setInvitedFriend(null); // Clear invited friend when switching away from online mode
      setCurrentRoom(null); // Clear current room
      setRoomStatus(null); // Clear room status
      setIsWaitingForHost(false); // Clear waiting status
    }
  }, [opponent]);

  // Connect socket to listen for match:created (rooms)
  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) return;
    const baseApi =
      (import.meta.env.VITE_SOCKET_URL ??
        import.meta.env.VITE_API_URL ??
        "http://localhost:5000/api")
        .replace(/\/+$/, "");
    const socketBase = baseApi.replace(/\/api$/, "");
    const socket = io(socketBase, { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("registerPlayer", token);
    });

    socket.on("match:created", (payload: any) => {
      if (!payload?.batchId) return;
      localStorage.setItem(
        "currentMatch",
        JSON.stringify({
          batchId: payload.batchId,
          type: payload.type || "online",
          timeLimit: payload.timeLimit || mapTimeToMinutes(),
        })
      );
      onNavigate("active-game");
    });

    // Listen for friend invitations
    socket.on("friend:invitation-received", (payload: any) => {
      console.log("Received friend invitation:", payload);
      const invitation = {
        id: `inv-${Date.now()}-${Math.random()}`,
        from: payload.from,
        roomCode: payload.roomCode,
        timeLimit: payload.timeLimit,
        timeControl: payload.timeControl,
        timestamp: new Date()
      };
      
      setReceivedInvitations(prev => [...prev, invitation]);
    });

    // Listen for invitation responses
    socket.on("friend:invitation-accepted", (payload: any) => {
      console.log("Friend accepted invitation:", payload);
      console.log("Current friends list:", friends);
      setPendingInvitations(prev => ({
        ...prev,
        [payload.friendId]: 'accepted'
      }));
      
      // Set the friend as invited
      const friend = friends.find(f => f._id === payload.friendId);
      console.log("Found friend:", friend);
      if (friend) {
        setInvitedFriend(friend);
        setGuestJoined(true); // Mark that guest has joined
        console.log("Set invited friend and guest joined status");
        
        // Update room status to show friend has joined
        setRoomStatus("pending"); // Ready to start
      }
    });

    socket.on("friend:invitation-declined", (payload: any) => {
      console.log("Friend declined invitation:", payload);
      setPendingInvitations(prev => ({
        ...prev,
        [payload.friendId]: 'declined'
      }));
      
      // Reset after 3 seconds
      setTimeout(() => {
        setPendingInvitations(prev => ({
          ...prev,
          [payload.friendId]: undefined
        }));
      }, 3000);
    });

    // Listen for friend joining room
    socket.on("friend:joined-room", (payload: any) => {
      console.log("Friend joined room:", payload);
      const { friend } = payload;
      if (friend) {
        // Find the friend in our friends list and set as invited
        const friendRecord = friends.find(f => f._id === friend.id);
        if (friendRecord) {
          setInvitedFriend(friendRecord);
          setGuestJoined(true);
          setRoomStatus("pending"); // Ready for host to start
          console.log("Updated UI for friend joining room:", friendRecord);
        } else {
          // If not in friends list, create a temporary friend record
          const tempFriend = {
            _id: friend.id,
            name: friend.name,
            avatar: friend.avatar,
            rating: friend.rating || 1500
          };
          setInvitedFriend(tempFriend);
          setGuestJoined(true);
          setRoomStatus("pending"); // Ready for host to start
          console.log("Created temp friend record:", tempFriend);
        }
      }
    });

    // Listen for match starting (for guests)
    socket.on("match:starting", (payload: any) => {
      console.log("Match starting:", payload);
      const { batchId, type, timeLimit } = payload;
      if (batchId) {
        localStorage.setItem(
          "currentMatch",
          JSON.stringify({
            batchId,
            type: type || "online",
            timeLimit: timeLimit || mapTimeToMinutes(),
          })
        );
        onNavigate("active-game");
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [friends]); // Add friends dependency so socket handlers have access to current friends list

  // Load friends from API
  useEffect(() => {
    const loadFriends = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) {
        setFriends([]);
        setFriendsError("Bạn cần đăng nhập để xem bạn bè.");
        return;
      }
      setFriendsLoading(true);
      setFriendsError(null);
      try {
        const res = await friendApi.list(token);
        setFriends(res.friends || []);
      } catch (err: any) {
        setFriendsError(err?.message || "Không thể tải danh sách bạn bè.");
        setFriends([]);
      } finally {
        setFriendsLoading(false);
      }
    };
    loadFriends();
  }, []);

  // --- Render Helpers ---

  const renderRoomCodeDisplay = () => (
    <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-[#1c1f27] border border-dashed border-primary/30 rounded-xl relative overflow-hidden group shadow-sm">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
        <p className="text-xs font-bold text-primary mb-2 uppercase tracking-wider flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">vpn_key</span> Room Code
        </p>
        <div className="flex items-center gap-4 relative z-10">
            <span className="text-4xl font-black text-slate-900 dark:text-white tracking-widest font-mono">{roomCode}</span>
            <button 
                className="p-2 hover:bg-slate-100 dark:hover:bg-[#282e39] rounded-lg text-slate-500 hover:text-primary transition-all active:scale-95" 
                onClick={() => navigator.clipboard.writeText(roomCode)}
                title="Copy Code"
            >
                <span className="material-symbols-outlined text-xl">content_copy</span>
            </button>
        </div>
        <p className="text-xs text-slate-400 mt-2 font-medium">Share this code with your friend to join</p>
    </div>
  );

  const renderTimeControls = () => (
    <section className="flex flex-col gap-4">
      <h3 className="text-xl font-bold tracking-tight px-1">Time Control</h3>
      {opponent === 'local' && (
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 px-1">
          <span className="material-symbols-outlined text-base text-blue-500">info</span>
          Local games support all time controls. Choose your preferred time limit.
        </div>
      )}
      {opponent === 'online' && !invitedFriend && (
        <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 px-1 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3">
          <span className="material-symbols-outlined text-base text-amber-600 dark:text-amber-400">trophy</span>
          <div>
            <div className="font-semibold">Trận đấu xếp hạng</div>
            <div className="text-xs">Ghép ngẫu nhiên - Kết quả sẽ ảnh hưởng đến rating của bạn</div>
          </div>
        </div>
      )}
      {opponent === 'online' && invitedFriend && (
        <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 px-1 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
          <span className="material-symbols-outlined text-base text-blue-600 dark:text-blue-400">group</span>
          <div>
            <div className="font-semibold">Trận đấu bạn bè</div>
            <div className="text-xs">Chơi với bạn bè - Không ảnh hưởng rating</div>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <button 
          onClick={() => setTimeControl('bullet')}
          className={`flex flex-col items-center justify-center gap-1 p-4 rounded-xl border-2 transition-all text-center ${timeControl === 'bullet' ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/10' : 'border-gray-200 dark:border-[#282e39] bg-white dark:bg-[#181b21] hover:border-primary/50'}`}
        >
          {timeControl === 'bullet' && <div className="absolute top-2 right-2 size-2 bg-primary rounded-full"></div>}
          <span className="material-symbols-outlined text-orange-500">bolt</span>
          <span className={`font-bold ${timeControl === 'bullet' ? 'text-primary dark:text-white' : ''}`}>Bullet</span>
          <span className="text-xs text-slate-500 dark:text-[#9da6b9]">1 min</span>
        </button>
        <button 
          onClick={() => setTimeControl('blitz')}
          className={`relative flex flex-col items-center justify-center gap-1 p-4 rounded-xl border-2 transition-all text-center ${timeControl === 'blitz' ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/10' : 'border-gray-200 dark:border-[#282e39] bg-white dark:bg-[#181b21] hover:border-primary/50'}`}
        >
          {timeControl === 'blitz' && <div className="absolute top-2 right-2 size-2 bg-primary rounded-full"></div>}
          <span className="material-symbols-outlined text-yellow-500">flash_on</span>
          <span className={`font-bold ${timeControl === 'blitz' ? 'text-primary dark:text-white' : ''}`}>Blitz</span>
          <span className="text-xs text-slate-500 dark:text-[#9da6b9]">3 | 2</span>
        </button>
        <button 
          onClick={() => setTimeControl('rapid')}
          className={`relative flex flex-col items-center justify-center gap-1 p-4 rounded-xl border-2 transition-all text-center ${timeControl === 'rapid' ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/10' : 'border-gray-200 dark:border-[#282e39] bg-white dark:bg-[#181b21] hover:border-primary/50'}`}
        >
          {timeControl === 'rapid' && <div className="absolute top-2 right-2 size-2 bg-primary rounded-full"></div>}
          <span className="material-symbols-outlined text-green-500">timer</span>
          <span className={`font-bold ${timeControl === 'rapid' ? 'text-primary dark:text-white' : ''}`}>Rapid</span>
          <span className="text-xs text-slate-600 dark:text-slate-300">10 min</span>
        </button>
        <button 
          onClick={() => setTimeControl('classical')}
          className={`relative flex flex-col items-center justify-center gap-1 p-4 rounded-xl border-2 transition-all text-center ${timeControl === 'classical' ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/10' : 'border-gray-200 dark:border-[#282e39] bg-white dark:bg-[#181b21] hover:border-primary/50'}`}
        >
          {timeControl === 'classical' && <div className="absolute top-2 right-2 size-2 bg-primary rounded-full"></div>}
          <span className="material-symbols-outlined text-blue-500">schedule</span>
          <span className={`font-bold ${timeControl === 'classical' ? 'text-primary dark:text-white' : ''}`}>Classical</span>
          <span className="text-xs text-slate-500 dark:text-[#9da6b9]">30 min</span>
        </button>
        <button 
          onClick={() => setTimeControl('unlimited')}
          className={`relative flex flex-col items-center justify-center gap-1 p-4 rounded-xl border-2 transition-all text-center ${timeControl === 'unlimited' ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/10' : 'border-gray-200 dark:border-[#282e39] bg-white dark:bg-[#181b21] hover:border-primary/50'}`}
        >
          {timeControl === 'unlimited' && <div className="absolute top-2 right-2 size-2 bg-primary rounded-full"></div>}
          <span className="material-symbols-outlined text-purple-500">all_inclusive</span>
          <span className={`font-bold ${timeControl === 'unlimited' ? 'text-primary dark:text-white' : ''}`}>Unlimited</span>
          <span className="text-xs text-slate-500 dark:text-[#9da6b9]">No limit</span>
        </button>
      </div>
    </section>
  );

  const renderPlayAs = () => (
    <section className="flex flex-col gap-4">
      <h3 className="text-xl font-bold tracking-tight px-1">Play As</h3>
      <div className="flex p-1 bg-gray-200 dark:bg-[#1e2229] rounded-xl h-16 w-full gap-1">
        {/* White */}
        <button 
          onClick={() => setSide('white')}
          className={`flex-1 rounded-lg transition-all flex items-center justify-center group ${
            side === 'white' 
              ? 'bg-white dark:bg-primary shadow-sm ring-1 ring-black/5 dark:ring-white/10' 
              : 'hover:bg-white/50 dark:hover:bg-[#282e39]'
          }`}
          aria-label="Play as White"
        >
          <span 
            className={`material-symbols-outlined text-4xl transition-colors ${
              side === 'white' 
                ? 'text-slate-900 dark:text-white' 
                : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
            }`}
            style={{ fontVariationSettings: "'FILL' 0" }} // Outline for White
          >
            chess_king
          </span>
        </button>

        {/* Random */}
        <button 
          onClick={() => setSide('random')}
          className={`flex-1 rounded-lg transition-all flex items-center justify-center group ${
            side === 'random' 
              ? 'bg-white dark:bg-primary shadow-sm ring-1 ring-black/5 dark:ring-white/10' 
              : 'hover:bg-white/50 dark:hover:bg-[#282e39]'
          }`}
          aria-label="Random Side"
        >
          <span 
            className={`material-symbols-outlined text-3xl transition-colors ${
              side === 'random' 
                ? 'text-primary dark:text-white' 
                : 'text-slate-400 group-hover:text-primary dark:group-hover:text-white'
            }`}
          >
            shuffle
          </span>
        </button>

        {/* Black */}
        <button 
          onClick={() => setSide('black')}
          className={`flex-1 rounded-lg transition-all flex items-center justify-center group ${
            side === 'black' 
              ? 'bg-white dark:bg-primary shadow-sm ring-1 ring-black/5 dark:ring-white/10' 
              : 'hover:bg-white/50 dark:hover:bg-[#282e39]'
          }`}
          aria-label="Play as Black"
        >
          <span 
            className={`material-symbols-outlined text-4xl transition-colors ${
              side === 'black' 
                ? 'text-slate-900 dark:text-white' 
                : 'text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-300'
            }`}
            style={{ fontVariationSettings: "'FILL' 1" }} // Filled for Black
          >
            chess_king
          </span>
        </button>
      </div>
    </section>
  );

  const renderLobbyArea = () => (
    <div className="flex items-center justify-between gap-4 p-4 sm:p-6 rounded-xl bg-slate-50 dark:bg-[#1c1f27] border border-slate-200 dark:border-[#282e39] overflow-hidden">
        {/* User Slot */}
        <div className="flex-1 flex flex-col items-center gap-3 p-4 rounded-xl bg-white dark:bg-[#181b21] border border-slate-200 dark:border-[#282e39] shadow-sm">
            <div className="relative">
                <Avatar 
                  src={user?.avatar} 
                  name={user?.name || "User"} 
                  size="xl"
                  className="size-16 sm:size-20 border-2 border-[#1152d4]"
                />
                <div className="absolute bottom-0 right-0 size-5 bg-[#1152d4] rounded-full border-2 border-white dark:border-[#181b21] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[12px] text-white">check</span>
                </div>
            </div>
            <div className="text-center">
                <h4 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate max-w-[120px] sm:max-w-full">{user?.name || "User"}</h4>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">Rating: {user?.rating || 1500}</p>
            </div>
        </div>

        {/* VS Badge */}
        <div className="flex flex-col items-center justify-center shrink-0">
            <span className="text-xl sm:text-2xl font-black text-slate-300 dark:text-slate-600 italic">VS</span>
        </div>

        {/* Opponent Slot */}
        <div className={`flex-1 flex flex-col items-center justify-center gap-3 p-4 rounded-xl border transition-all h-full min-h-[156px] ${invitedFriend ? 'bg-white dark:bg-[#181b21] border-slate-200 dark:border-[#282e39] shadow-sm' : 'bg-transparent border-dashed border-slate-300 dark:border-slate-600'}`}>
            {invitedFriend ? (
                <>
                    <div className="relative group cursor-pointer" onClick={() => setInvitedFriend(null)}>
                        <Avatar 
                          src={(invitedFriend as any).avatar} 
                          name={invitedFriend.name || "User"} 
                          size="xl"
                          className="size-16 sm:size-20 border-2 border-green-500"
                        />
                        <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="material-symbols-outlined text-white">close</span>
                        </div>
                    </div>
                    <div className="text-center">
                        <h4 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate max-w-[120px] sm:max-w-full">{invitedFriend.name}</h4>
                        <p className="text-xs sm:text-sm text-slate-500 font-medium">Rating: {invitedFriend.rating}</p> 
                    </div>
                </>
            ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                    <div className={`size-14 sm:size-16 rounded-full flex items-center justify-center ${guestJoined ? 'bg-green-500/20 text-green-600 dark:text-green-300' : 'bg-slate-200 dark:bg-slate-700/50'}`}>
                        <span className="material-symbols-outlined text-3xl">{guestJoined ? 'how_to_reg' : 'person_add'}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-center">
                      {guestJoined ? 'Friend joined!' : 'Invite Friend'}
                      <br/>
                      <span className="text-[10px] opacity-70">{guestJoined ? 'Chờ chủ phòng bấm Bắt đầu' : '(or Random Match)'}</span>
                    </p>
                </div>
            )}
        </div>
    </div>
  );

  const mapTimeToMinutes = () => {
    switch (timeControl) {
      case "bullet":
        return 1;
      case "blitz":
        return 3;
      case "rapid":
        return 10;
      case "classical":
        return 30;
      case "unlimited":
        return -1;
      default:
        return 5;
    }
  };

  const sendFriendInvitation = async (friend: any) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Bạn cần đăng nhập để mời bạn bè.");
      return;
    }

    try {
      // Set pending status
      setPendingInvitations(prev => ({
        ...prev,
        [friend._id]: 'pending'
      }));

      // Send invitation via socket if connected
      if (socketRef.current?.connected && user) {
        socketRef.current.emit("friend:invite", {
          friendId: friend._id,
          roomCode: roomCode,
          timeLimit: mapTimeToMinutes(),
          timeControl: timeControl,
          inviterName: user.name || "Unknown"
        });
      }

      console.log(`Sent invitation to ${friend.name}`);
    } catch (err: any) {
      console.error("Failed to send invitation:", err);
      setError("Không thể gửi lời mời. Vui lòng thử lại.");
      
      // Reset pending status on error
      setPendingInvitations(prev => ({
        ...prev,
        [friend._id]: undefined
      }));
    }
  };

  const acceptInvitation = (invitation: any) => {
    console.log("Accepting invitation:", invitation);
    
    // Send acceptance notification via socket
    if (socketRef.current?.connected) {
      socketRef.current.emit("friend:invite-accept", {
        invitationId: invitation.id,
        friendId: invitation.from.id,
        inviterSocketId: invitation.from.socketId
      });
      console.log("Sent friend:invite-accept via socket");
    }

    // Switch to online mode
    setOpponent('online');
    console.log("Set opponent to online");
    
    // Set time control from invitation
    setTimeControl(invitation.timeControl);
    console.log("Set time control to:", invitation.timeControl);
    
    // Set the inviter as invited friend
    const inviterFriend = {
      _id: invitation.from.id,
      name: invitation.from.name,
      avatar: invitation.from.avatar,
      rating: invitation.from.rating || 1500
    };
    setInvitedFriend(inviterFriend);
    console.log("Set invited friend:", inviterFriend);

    // Join the friend's room
    setJoinCode(invitation.roomCode);
    console.log("Set join code:", invitation.roomCode);
    
    // Remove from received invitations
    setReceivedInvitations(prev => 
      prev.filter(inv => inv.id !== invitation.id)
    );
    console.log("Removed invitation from received list");

    // Set guest joined status to true since we're joining as guest
    setGuestJoined(true);
    setIsWaitingForHost(true); // Mark as waiting for host to start
    console.log("Set guest joined to true and waiting for host");

    // Auto-join the room
    console.log("Auto-joining room:", invitation.roomCode);
    handleJoinRoom(invitation.roomCode);
  };

  const declineInvitation = (invitation: any) => {
    // Send decline notification via socket
    if (socketRef.current?.connected) {
      socketRef.current.emit("friend:invite-decline", {
        invitationId: invitation.id,
        friendId: invitation.from.id,
        inviterSocketId: invitation.from.socketId
      });
    }

    // Remove from received invitations
    setReceivedInvitations(prev => 
      prev.filter(inv => inv.id !== invitation.id)
    );
  };

  const handleJoinRoom = async (code: string) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Bạn cần đăng nhập để tham gia phòng.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      console.log("Joining room with code:", code);
      const res = await roomApi.join(code.trim(), token);
      console.log("Room join response:", res);
      
      setCurrentRoom({ roomId: res.room.roomId, isHost: false });
      setRoomCode(res.room.roomId);
      setRoomStatus(res.room.status || "joined");
      setGuestJoined(true); // Set guest joined status
      
      console.log("Updated room state:", {
        roomId: res.room.roomId,
        status: res.room.status || "joined",
        guestJoined: true
      });
      
      // Notify room host that friend has joined
      if (socketRef.current?.connected && user) {
        socketRef.current.emit("friend:joined-room", {
          roomCode: code.trim(),
          friend: {
            id: user._id,
            name: user.name,
            avatar: user.avatar,
            rating: user.rating || 1500
          }
        });
        console.log("Notified room host about joining");
      }
      
      pollRoom(res.room.roomId, token); // Use existing pollRoom function
    } catch (err: any) {
      console.error("Failed to join room:", err);
      setError(err?.message || "Không thể tham gia phòng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearTimeout(pollingRef.current);
      }
      if (roomPollRef.current) {
        clearTimeout(roomPollRef.current);
      }
    };
  }, []);

  const startComputerMatch = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Bạn cần đăng nhập trước khi chơi với máy.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await matchApi.createBotMatch(
        { timeLimit: mapTimeToMinutes(), botLevel: computerDifficulty },
        token
      );
      const payload = {
        batchId: response.batch?._id,
        botLevel: computerDifficulty,
        side,
        timeLimit: mapTimeToMinutes(),
        type: "bot",
      };
      localStorage.setItem("currentMatch", JSON.stringify(payload));
      onNavigate("active-game");
    } catch (err: any) {
      setError(err?.message || "Không thể tạo trận đấu với máy.");
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    if (opponent === "computer") {
      void startComputerMatch();
      return;
    }
    if (opponent === "online") {
      // If we have an invited friend and current room, use confirmRoom
      if (invitedFriend && currentRoom) {
        void confirmRoom();
      } else {
        // Otherwise use normal online matchmaking
        void startOnlineMatch();
      }
      return;
    }
    
    // Local pass-and-play - create batch record for move tracking
    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Bạn cần đăng nhập để chơi local match.");
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      // Create a local match batch record in the database
      const response = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/matches/local`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          timeLimit: mapTimeToMinutes(),
        }),
      });
      
      const result = await response.json();
      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || "Không thể tạo trận đấu local");
      }
      
      // Local pass-and-play with time control and batchId
      const matchData = {
        batchId: result.batch?._id,
        type: "local",
        timeLimit: mapTimeToMinutes(),
        side: side,
      };
      
      console.log("Local match created:", {
        response: result,
        matchData,
        batchId: result.batch?._id
      });
      
      localStorage.setItem("currentMatch", JSON.stringify(matchData));
      onNavigate("active-game");
    } catch (err: any) {
      setError(err?.message || "Không thể tạo trận đấu local.");
    } finally {
      setLoading(false);
    }
  };

  const startCreateRoom = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Bạn cần đăng nhập để tạo phòng.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await roomApi.create(
        { timeLimit: mapTimeToMinutes(), matchType: "online" },
        token
      );
      setRoomCode(res.room.roomId);
      setCurrentRoom({ roomId: res.room.roomId, isHost: true });
      setRoomStatus("waiting");
      setGuestJoined(false);
      
      // Join socket room to receive friend events
      if (socketRef.current?.connected) {
        socketRef.current.emit("join-room", res.room.roomId);
        console.log("Host joined socket room:", res.room.roomId);
      }
      
      pollRoom(res.room.roomId, token);
    } catch (err: any) {
      setError(err?.message || "Không thể tạo phòng.");
    } finally {
      setLoading(false);
    }
  };

  const startJoinRoom = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Bạn cần đăng nhập để tham gia phòng.");
      return;
    }
    if (!joinCode.trim()) {
      setError("Nhập mã phòng trước khi tham gia.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await roomApi.join(joinCode.trim(), token);
      
      // Switch to online mode when joining room
      setOpponent('online');
      
      setCurrentRoom({ roomId: res.room.roomId, isHost: false });
      setRoomCode(res.room.roomId);
      setRoomStatus(res.room.status);
      setGuestJoined(true);
      setIsWaitingForHost(true); // Mark as waiting for host to start
      
      // If room has host info, set as invited friend
      if (res.room.hostPlayerId) {
        // Try to find host in friends list
        const hostFriend = friends.find(f => f._id === res.room.hostPlayerId);
        if (hostFriend) {
          setInvitedFriend(hostFriend);
        } else {
          // Create temporary friend record for host
          const roomData = res.room as any; // Type assertion for additional properties
          setInvitedFriend({
            _id: res.room.hostPlayerId,
            name: roomData.hostName || "Host Player",
            avatar: roomData.hostAvatar || null,
            rating: roomData.hostRating || 1500
          });
        }
      }
      
      // Notify room host that someone joined
      if (socketRef.current?.connected && user) {
        socketRef.current.emit("friend:joined-room", {
          roomCode: joinCode.trim(),
          friend: {
            id: user._id,
            name: user.name,
            avatar: user.avatar,
            rating: user.rating || 1500
          }
        });
        console.log("Notified room host about joining via code");
      }
      
      pollRoom(res.room.roomId, token);
    } catch (err: any) {
      setError(err?.message || "Không thể tham gia phòng.");
    } finally {
      setLoading(false);
    }
  };

  const confirmRoom = async () => {
    const token = localStorage.getItem("authToken");
    if (!token || !currentRoom?.roomId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await roomApi.confirm(currentRoom.roomId, token);
      const batch = res.batch;
      
      // Notify guest that match is starting
      if (socketRef.current?.connected) {
        socketRef.current.emit("match:starting", {
          roomCode: currentRoom.roomId,
          batchId: batch._id,
          type: batch.type || "online",
          timeLimit: batch.timeLimit || mapTimeToMinutes()
        });
      }
      
      localStorage.setItem(
        "currentMatch",
        JSON.stringify({
          batchId: batch._id,
          type: batch.type || "online",
          timeLimit: batch.timeLimit || mapTimeToMinutes(),
        })
      );
      onNavigate("active-game");
    } catch (err: any) {
      setError(err?.message || "Không thể bắt đầu trận từ phòng.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-create a waiting room when switching to Online play (but not when accepting friend invitations)
  useEffect(() => {
    if (opponent !== "online") {
      autoRoomRequestedRef.current = false;
      return;
    }
    // Don't auto-create room if we have an invited friend (friend invitation flow)
    if (currentRoom || autoRoomRequestedRef.current || invitedFriend) return;
    autoRoomRequestedRef.current = true;
    void startCreateRoom();
  }, [opponent, currentRoom, invitedFriend]);

  const pollRoom = (roomId: string, token: string) => {
    if (roomPollRef.current) clearTimeout(roomPollRef.current);
    const tick = async () => {
      try {
        const res = await roomApi.detail(roomId, token);
        setRoomStatus(res.room.status);
        setGuestJoined(Boolean(res.room.pendingGuestId || res.room.guestPlayerId));
      } catch {
        // ignore polling errors
      } finally {
        roomPollRef.current = setTimeout(tick, 4000);
      }
    };
    roomPollRef.current = setTimeout(tick, 1000);
  };

  const startOnlineMatch = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setError("Bạn cần đăng nhập trước khi chơi online.");
      return;
    }
    
    // Determine match type: rank for random matchmaking, online for friend matches
    const matchType = !invitedFriend ? "rank" : "online";
    
    // Mark intent as online to avoid reusing any bot context
    localStorage.setItem(
      "currentMatch",
      JSON.stringify({
        type: matchType,
      })
    );
    setLoading(true);
    setError(null);
    try {
      const enqueueRes = await queueApi.enqueue(
        { type: matchType, timeLimit: mapTimeToMinutes() },
        token
      );
      const entryId = enqueueRes.entry?._id;
      if (!entryId) throw new Error("Không nhận được mã hàng chờ");

      // Poll trạng thái match
      const poll = async () => {
        try {
          const status = await queueApi.status(entryId, token);
          const entry = status.entry;
          if (entry?.status === "matched" && entry.matchedBatchId) {
            clearPoll();
            localStorage.setItem(
              "currentMatch",
              JSON.stringify({
                batchId: entry.matchedBatchId,
                type: "online",
                timeLimit: entry.timeLimit,
              })
            );
            onNavigate("active-game");
            return;
          }
          // continue polling
          pollingRef.current = setTimeout(poll, 1500);
        } catch (err: any) {
          setError(err?.message || "Không thể kiểm tra trạng thái hàng chờ");
        }
      };

      const clearPoll = () => {
        if (pollingRef.current) {
          clearTimeout(pollingRef.current);
          pollingRef.current = null;
        }
      };

      pollingRef.current = setTimeout(poll, 1000);
    } catch (err: any) {
      setError(err?.message || "Không thể vào hàng chờ online.");
    } finally {
      setLoading(false);
    }
  };

  const renderFriendsList = () => (
    <div className="h-full p-6 rounded-xl bg-slate-50 dark:bg-[#1c1f27] border border-slate-200 dark:border-[#282e39] flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-green-500">group</span>
          <h4 className="text-lg font-bold text-slate-900 dark:text-white">Friends Online</h4>
        </div>
        <button className="text-sm text-primary font-medium hover:underline" onClick={() => window.location.reload()}>
          Refresh
        </button>
      </div>
      <div className="flex flex-col gap-3 overflow-y-auto max-h-[400px] lg:max-h-none pr-1 custom-scrollbar">
        {friendsLoading && <p className="text-sm text-slate-500">Đang tải...</p>}
        {friendsError && <p className="text-sm text-red-500">{friendsError}</p>}
        {!friendsLoading && !friendsError && friends.length === 0 && (
          <p className="text-sm text-slate-500">Chưa có bạn bè.</p>
        )}
        {friends.map((friend) => {
          const status = (friend as any).status || 'online';
          const friendId = friend._id || (friend as any).id;
          return (
            <div key={friendId} className="flex items-center justify-between p-3 bg-white dark:bg-[#181b21] rounded-lg border border-slate-200 dark:border-[#282e39] hover:border-primary/30 transition-colors group">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar 
                    src={(friend as any).avatar} 
                    name={friend.name || "User"} 
                    size="md"
                  />
                  <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-[#181b21] ${
                    status === 'online' ? 'bg-green-500' : 
                    status === 'ingame' ? 'bg-orange-500' : 'bg-slate-500'
                  }`}></div>
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors text-sm">{friend.name}</p>
                  <p className="text-xs text-slate-500">
                    {status === 'online' ? 'Online' : status === 'ingame' ? 'Playing' : 'Offline'}
                  </p>
                </div>
              </div>
              <div>
                <button 
                  onClick={() => sendFriendInvitation(friend)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors shadow-sm active:scale-95 ${
                    pendingInvitations[friendId] === 'pending' ? 'bg-amber-500 text-white cursor-default' :
                    pendingInvitations[friendId] === 'accepted' ? 'bg-green-500 text-white cursor-default' :
                    pendingInvitations[friendId] === 'declined' ? 'bg-red-500 text-white cursor-default' :
                    invitedFriend?._id === friendId ? 'bg-green-500 text-white cursor-default' : 
                    'bg-primary hover:bg-blue-600 text-white'
                  }`}
                  disabled={pendingInvitations[friendId] === 'pending' || pendingInvitations[friendId] === 'accepted' || invitedFriend?._id === friendId}
                >
                  {pendingInvitations[friendId] === 'pending' ? 'Pending...' :
                   pendingInvitations[friendId] === 'accepted' ? 'Accepted' :
                   pendingInvitations[friendId] === 'declined' ? 'Declined' :
                   invitedFriend?._id === friendId ? 'Invited' : 'Invite'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      {/* Friend Invitations Notifications */}
      {receivedInvitations.length > 0 && (
        <div className="fixed top-4 right-4 z-50 space-y-2">
          {receivedInvitations.map((invitation) => (
            <div key={invitation.id} className="bg-blue-600 text-white p-4 rounded-lg shadow-lg max-w-sm animate-bounce">
              <div className="flex items-center gap-3 mb-3">
                <Avatar 
                  src={invitation.from.avatar} 
                  name={invitation.from.name} 
                  size="sm"
                  className="size-10"
                />
                <div className="flex-1">
                  <h4 className="font-bold text-sm">{invitation.from.name}</h4>
                  <p className="text-xs opacity-90">invites you to play chess</p>
                </div>
              </div>
              <div className="text-xs opacity-75 mb-3">
                {invitation.timeControl} • {invitation.timeLimit === -1 ? 'Unlimited' : `${invitation.timeLimit} min`}
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => acceptInvitation(invitation)}
                  className="flex-1 px-3 py-1.5 bg-green-500 hover:bg-green-600 rounded text-xs font-bold transition-colors"
                >
                  Accept
                </button>
                <button 
                  onClick={() => declineInvitation(invitation)}
                  className="flex-1 px-3 py-1.5 bg-red-500 hover:bg-red-600 rounded text-xs font-bold transition-colors"
                >
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <main className="flex-1 flex justify-center py-8 px-4 sm:px-6 overflow-y-auto">
        <div className="flex flex-col max-w-[960px] w-full gap-8">
          {/* Page Heading & Room Controls */}
          <div className="flex flex-col gap-4 border-b border-gray-200 dark:border-[#282e39] pb-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h1 className="text-3xl md:text-4xl font-black leading-tight tracking-tight">Create New Match</h1>
                <p className="text-slate-500 dark:text-[#9da6b9] text-base font-normal">Configure your game settings below and start playing.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={startCreateRoom}
                  disabled={loading}
                  className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-blue-600 disabled:opacity-50 shadow-sm"
                >
                  Tạo phòng
                </button>
                <div className="flex items-center gap-2 bg-white dark:bg-[#1c1f27] p-1.5 pl-3 rounded-full border border-slate-200 dark:border-[#282e39] shadow-sm focus-within:ring-2 focus-within:ring-primary/50 focus-within:border-primary transition-all">
                  <span className="material-symbols-outlined text-slate-400 text-[20px]">vpn_key</span>
                  <input 
                    type="text" 
                    placeholder="Enter Room Code" 
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    className="bg-transparent border-none text-sm w-32 sm:w-40 focus:ring-0 text-slate-900 dark:text-white placeholder:text-slate-400 p-0"
                  />
                  <button
                    onClick={startJoinRoom}
                    disabled={loading}
                    className="px-4 py-1.5 bg-primary hover:bg-blue-600 text-white text-xs sm:text-sm font-bold rounded-full transition-colors shadow-sm disabled:opacity-50"
                  >
                    Join
                  </button>
                </div>
              </div>
            </div>

            {roomCode && (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Room</span>
                  <span className="text-lg font-black tracking-widest font-mono">{roomCode}</span>
                  <button
                    className="p-2 bg-slate-100 dark:bg-[#202734] rounded-lg hover:bg-slate-200 dark:hover:bg-[#2a3040]"
                    onClick={() => navigator.clipboard.writeText(roomCode)}
                    title="Copy"
                  >
                    <span className="material-symbols-outlined text-slate-600 dark:text-slate-200 text-base">content_copy</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-1 rounded-full bg-slate-100 dark:bg-[#202734] text-slate-600 dark:text-slate-200">
                    Trạng thái: {roomStatus || "..."}
                  </span>
                  {currentRoom?.isHost && roomStatus === "pending" && (
                    <button
                      onClick={confirmRoom}
                      disabled={loading}
                      className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      Bắt đầu
                    </button>
                  )}
                </div>
                {!currentRoom?.isHost && roomCode && roomStatus === "pending" && (
                  <span className="text-xs text-slate-500">Đang chờ chủ phòng xác nhận...</span>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3">
              {error}
            </div>
          )}

          {/* Opponent Selection */}
          <section className="flex flex-col gap-4">
            <h3 className="text-xl font-bold tracking-tight px-1">Select Opponent</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Card 1: Computer */}
              <div 
                onClick={() => setOpponent('computer')}
                className={`group relative flex flex-col gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all active:scale-[0.98] ${opponent === 'computer' ? 'bg-white dark:bg-[#181b21] border-primary shadow-lg shadow-primary/10' : 'bg-white dark:bg-[#181b21] border-gray-200 dark:border-[#282e39] hover:border-primary/50'}`}
              >
                {opponent === 'computer' && (
                  <div className="absolute top-3 right-3 text-primary">
                    <span className="material-symbols-outlined fill-1">check_circle</span>
                  </div>
                )}
                <div 
                  className="w-full aspect-[4/3] bg-center bg-no-repeat bg-cover rounded-lg overflow-hidden relative" 
                  data-alt="Abstract digital circuit board pattern representing AI" 
                  style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuBgih3XPp0-QqhQZwS6W1CWaGZgn0ea2DZf2xi4VpFFCTA_6TlR32rhVnd6XjvyVZswPJeEBrYcsccjRTyu1pwq0vBl2jrKrSBe_OjSkKqHaLMLIC-qcTgy_k3undP2CjpO4xvDP4ZA1Eb3HJnHejRSoqLA2gQanrREQA6o6G5R-bBbApBljlsKai9YH0B53JfM8dFHnfOWDfNw5htejNe8OU9RnImu8VA2zYqmTZB3v7grfZQqrPaJR12pf3M-uVMlBngQHcRWOuSA")' }}
                >
                  <div className={`absolute inset-0 transition-colors ${opponent === 'computer' ? 'bg-transparent' : 'bg-black/20 group-hover:bg-transparent'}`}></div>
                </div>
                <div>
                  <p className="text-base font-bold leading-normal">Computer</p>
                  <p className="text-slate-500 dark:text-[#9da6b9] text-sm">Challenge the Stockfish AI engine</p>
                </div>
              </div>

              {/* Card 2: Local Player */}
              <div 
                onClick={() => setOpponent('local')}
                className={`group relative flex flex-col gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all active:scale-[0.98] ${opponent === 'local' ? 'bg-white dark:bg-[#181b21] border-primary shadow-lg shadow-primary/10' : 'bg-white dark:bg-[#181b21] border-gray-200 dark:border-[#282e39] hover:border-primary/50'}`}
              >
                {opponent === 'local' && (
                  <div className="absolute top-3 right-3 text-primary">
                    <span className="material-symbols-outlined fill-1">check_circle</span>
                  </div>
                )}
                <div 
                  className="w-full aspect-[4/3] bg-center bg-no-repeat bg-cover rounded-lg overflow-hidden relative" 
                  data-alt="Two chess pieces facing each other silhouette" 
                  style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuCYTFqsCzd_4TtM-p6pZn14rFHe2CDjmSgTusnX63Agu8NpHc8LHJ8GgzBEuThbGwoyIX-R5WrAbDuOde5odBnL0OQValQNAryEt7NOcF1pg_kIfgR1jJBjEvVIEeP9LjhfRAKyaCtTgU-4hOIusxs3Z8M0UyQIQbA5gLnz6p1AWujDPNWv5pWNLc6grhHmfZMJgoygpVkMkb1A4fZAMEV8KzUZ85rCKK9XP6SGcbaMd-ed12-VRg-ukJ_AmCSuAbePVTIqtVppKxUV")' }}
                >
                  <div className={`absolute inset-0 transition-colors ${opponent === 'local' ? 'bg-transparent' : 'bg-black/20 group-hover:bg-transparent'}`}></div>
                </div>
                <div>
                  <p className="text-base font-bold leading-normal">Local (Pass & Play)</p>
                  <p className="text-slate-500 dark:text-[#9da6b9] text-sm">2 players on the same device</p>
                </div>
              </div>

              {/* Card 3: Online Player */}
              <div 
                onClick={() => setOpponent('online')}
                className={`group relative flex flex-col gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all active:scale-[0.98] ${opponent === 'online' ? 'bg-white dark:bg-[#181b21] border-primary shadow-lg shadow-primary/10' : 'bg-white dark:bg-[#181b21] border-gray-200 dark:border-[#282e39] hover:border-primary/50'}`}
              >
                {opponent === 'online' && (
                  <div className="absolute top-3 right-3 text-primary">
                    <span className="material-symbols-outlined fill-1">check_circle</span>
                  </div>
                )}
                <div 
                  className="w-full aspect-[4/3] bg-center bg-no-repeat bg-cover rounded-lg overflow-hidden relative" 
                  data-alt="Global map network connections graphic" 
                  style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuAPVcLLwUipvSIhOpZQIL35oCAGHLuZhtXGDOhG8NPXdD6UQjBhv0pElPMkSyny6Vk33x1-kdCIgmdWkfaCrPskr5d8eWTzwm0vdImJOiWP140lFJBGUir8GLdZQJlfZs9FzLtnblK4JOzBgEkOuEg5Dyi4c0jLTlFMgduzphJ1UEw5jQIGWXPrcGfkckoCUQUzUjd5yZvv0srfJigwcXg5hEEII4TUhPv0LCGURAFWuYF5OCi2m8rdvXhBaPkSIs8Gc5Gn1EJtdUZE")' }}
                >
                  <div className={`absolute inset-0 transition-colors ${opponent === 'online' ? 'bg-transparent' : 'bg-black/20 group-hover:bg-transparent'}`}></div>
                </div>
                <div>
                  <p className="text-base font-bold leading-normal">Online Player</p>
                  <p className="text-slate-500 dark:text-[#9da6b9] text-sm">🎲 Random: Ranked | 👥 Friends: Casual</p>
                </div>
              </div>
            </div>
          </section>

          {/* Conditional Layouts based on Opponent Type */}
          
          {/* ONLINE LAYOUT: 2 Columns (Lobby+Settings | Friends) */}
          {opponent === 'online' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in-up">
               {/* Left Column (2/3): Lobby Slots & Game Settings */}
               <div className="lg:col-span-2 flex flex-col gap-8">
                  {renderRoomCodeDisplay()}
                  {renderLobbyArea()}
                  {renderTimeControls()}
                  {renderPlayAs()} 
               </div>
               {/* Right Column (1/3): Friends List */}
               <div className="lg:col-span-1 min-h-[500px]">
                  {renderFriendsList()}
               </div>
            </div>
          ) : (
            /* STANDARD LAYOUT: Vertical Flow for Computer/Local */
            <div className="animate-fade-in-up">
               {opponent === 'computer' && (
                  <div className="mb-8 p-6 rounded-xl bg-slate-50 dark:bg-[#1c1f27] border border-slate-200 dark:border-[#282e39]">
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">psychology</span>
                        <h4 className="text-lg font-bold text-slate-900 dark:text-white">Bot Difficulty</h4>
                      </div>
                      <span className="text-primary font-bold text-xl bg-primary/10 px-3 py-1 rounded-lg">Level {computerDifficulty}</span>
                    </div>
                    <div className="relative w-full h-12 flex items-center">
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={computerDifficulty}
                        onChange={(e) => setComputerDifficulty(parseInt(e.target.value))}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700 accent-primary z-10 relative"
                      />
                      <div className="absolute top-8 w-full flex justify-between text-xs text-slate-500 font-medium px-1">
                        <span>Beginner</span>
                        <span>Intermediate</span>
                        <span>Grandmaster</span>
                      </div>
                    </div>
                  </div>
               )}
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {renderTimeControls()}
                  {renderPlayAs()}
               </div>
            </div>
          )}

          {/* Footer Action */}
          <div className="mt-4 pt-6 border-t border-gray-200 dark:border-[#282e39] flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-slate-500 dark:text-[#9da6b9] text-sm hidden md:block">
              Estimated wait time: <span className="text-slate-900 dark:text-white font-medium">&lt; 10s</span>
            </div>
            {error && (
              <div className="w-full text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            )}
            <div className="flex w-full md:w-auto gap-4">
              <button 
                onClick={() => onNavigate('game')}
                className="flex-1 md:flex-none px-6 py-3 rounded-lg border border-gray-200 dark:border-[#282e39] text-slate-700 dark:text-white font-bold hover:bg-gray-100 dark:hover:bg-[#282e39] transition-colors"
              >
                Cancel
              </button>
              {/* Show different buttons based on role */}
              {isWaitingForHost ? (
                // Guest: Show waiting message instead of button
                <div className="flex-1 md:flex-none flex items-center justify-center gap-2 px-8 py-3 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                  <span className="material-symbols-outlined animate-pulse">hourglass_empty</span>
                  Đang chờ chủ phòng bắt đầu...
                </div>
              ) : (
                // Host or other modes: Show start button
                <button 
                  onClick={handleStart}
                  disabled={loading}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-8 py-3 rounded-lg bg-primary hover:bg-blue-700 text-white font-bold shadow-lg shadow-primary/25 transition-all active:scale-95 disabled:opacity-70"
                >
                  <span className="material-symbols-outlined">
                      {opponent === 'online' && !invitedFriend ? 'public' : 'play_arrow'}
                  </span>
                  {loading ? "Starting..." : 
                   opponent === 'online' && !invitedFriend ? 'Find Ranked Match' : 
                   opponent === 'online' && invitedFriend ? 'Start Friend Match' : 
                   'Start Game'}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
};

export default NewMatchPage;
