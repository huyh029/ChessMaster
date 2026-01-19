const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(
  /\/$/,
  ""
);

export interface Player {
  _id: string;
  name: string;
  email: string;
  rank?: string;
  coin?: number;
  rating?: number;
  ratingDeviation?: number;
  ratingVolatility?: number;
  win?: number;
  loss?: number;
  draw?: number;
  avatar?: string;
  country?: string;
  createdAt?: string;
}

export interface AuthResult {
  player: Player;
  token: string;
}

export interface LeaderboardEntry {
  _id?: string;
  id?: string;
  name: string;
  rating: number;
  ratingDeviation?: number;
  gamesPlayed?: number;
  wins?: number;
  losses?: number;
  draws?: number;
  winRate?: number;
  rank?: number;
  percentile?: number;
  lastPlayed?: string;
  memberSince?: string;
  avatar?: string;
  country?: string;
}

export interface TimeControlLeaderboard {
  timeControl: string;
  displayName: string;
  players?: LeaderboardEntry[];
  leaderboard?: LeaderboardEntry[];
  pagination?: {
    page: number;
    limit: number;
    total?: number;
    totalPages?: number;
    hasMore: boolean;
  };
}

export interface AllLeaderboardsResponse {
  success: boolean;
  leaderboards: {
    bullet: TimeControlLeaderboard;
    blitz: TimeControlLeaderboard;
    rapid: TimeControlLeaderboard;
    classical: TimeControlLeaderboard;
    unlimited: TimeControlLeaderboard;
  };
  pagination: {
    page: number;
    limit: number;
    hasMore: boolean;
  };
}

export interface PlayerRanking {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  ratingDeviation: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  lastPlayed?: string;
  rank: number | null;
  percentile: number | null;
  totalPlayers: number | null;
}

export interface PlayerRankingResponse {
  success: boolean;
  timeControl: string;
  displayName: string;
  player: PlayerRanking;
}

export interface AllPlayerRankingsResponse {
  success: boolean;
  player: {
    id: string;
    name: string;
    avatar: string;
  };
  rankings: {
    bullet: PlayerRanking & { message?: string };
    blitz: PlayerRanking & { message?: string };
    rapid: PlayerRanking & { message?: string };
    classical: PlayerRanking & { message?: string };
    unlimited: PlayerRanking & { message?: string };
  };
}

// Legacy interfaces for backward compatibility
export interface LeaderboardResponse {
  players?: LeaderboardEntry[];
  leaderboard?: LeaderboardEntry[];
  topPlayers?: LeaderboardEntry[];
  me?: {
    player: LeaderboardEntry;
    position: number;
  } | null;
  friends?: LeaderboardEntry[];
}

export interface LeaderboardPosition {
  player: LeaderboardEntry;
  position: number;
}

export interface BotMatch {
  _id: string;
  type: string;
  timeLimit: number;
}

export interface QueueEntry {
  _id: string;
  playerId: string;
  type: "online" | "rank";
  timeLimit: number;
  status: "waiting" | "matched" | "cancelled";
  matchedBatchId?: string;
}

export interface MatchHistoryEntry {
  batchId: string | null;
  opponent: {
    id?: string;
    name?: string;
    rating?: number;
    rank?: string;
  } | null;
  result: "win" | "loss" | "draw" | null;
  mode: string;
  timeLimit?: number;
  reward?: number;
  ratingChange?: number;
  rating?: number | null;
  ratingDeviation?: number | null;
  ratingVolatility?: number | null;
  finishedAt?: string;
  status?: string | null;
  finishedReason?: string | null;
  winnerId?: string | null;
  color?: "white" | "black" | null;
}

export interface MatchHistoryResponse {
  total: number;
  page: number;
  limit: number;
  history: MatchHistoryEntry[];
}

export interface MatchDetail {
  _id: string;
  type: string;
  status: string;
  timeLimit?: number;
  whitePlayerId?: string;
  blackPlayerId?: string;
}

export interface MatchAnalysis {
  id?: string;
  summary?: {
    winnerId?: string | null;
    status?: string;
    finishedReason?: string | null;
    totalMoves?: number;
    timeLimit?: number;
  };
  pgn?: string;
  fen?: string;
  engine?: any;
  moveAnalyses?: any[];
  moves?: Array<{
    moveNumber: number;
    color: string;
    piece: string;
    captured?: string | null;
    promotion?: string | null;
    from?: { row: number; col: number };
    to?: { row: number; col: number };
    notation?: string;
    timestamp?: string;
  }>;
}

export interface FriendRecord {
  _id: string;
  name: string;
  email?: string;
  rank?: string;
  rating?: number;
}

export interface FriendRequestRecord {
  _id: string;
  status: "pending" | "accepted" | "declined";
  sender: FriendRecord | null;
  receiver: FriendRecord | null;
  createdAt?: string;
  respondedAt?: string;
  message?: string;
}

export interface PrepRoom {
  roomId: string;
  hostPlayerId: string;
  guestPlayerId?: string | null;
  pendingGuestId?: string | null;
  matchType: "online" | "rank";
  timeLimit: number;
  status: "waiting" | "pending" | "full" | "cancelled" | "queue";
}

const authHeaders = (token?: string | null) =>
  token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};

async function request<T>(path: string, options: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(options.headers ?? {}),
    },
  });

  let body: any;
  try {
    body = await response.json();
  } catch (err) {
    throw new Error("Server response is not valid JSON");
  }

  if (!response.ok || body?.success === false) {
    throw new Error(body?.message || "Request failed");
  }

  return (body?.data ?? body) as T;
}

export const authApi = {
  login: (payload: { email: string; password: string }) =>
    request<AuthResult>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResult>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export interface LiveMatch {
  id: string;
  type: string;
  status: string;
  timeLimit: number;
  createdAt: string;
  lastMoveAt?: string;
  roomId?: string;
  whitePlayer: {
    id?: string;
    name?: string;
    rating?: number;
    rank?: string;
  } | null;
  blackPlayer: {
    id?: string;
    name?: string;
    rating?: number;
    rank?: string;
  } | null;
}

export const matchApi = {
  createBotMatch: (
    payload: { timeLimit?: number; botLevel?: number },
    token?: string | null
  ) =>
    request<{ batch: BotMatch }>("/matches/bot", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
  addMove: (
    payload: {
      batchId: string;
      from: { row: number; col: number };
      to: { row: number; col: number };
      piece: string;
      color: "white" | "black";
      promotion?: string;
    },
    token?: string | null
  ) =>
    request("/batch/add-move", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
  getMatch: (batchId: string, token?: string | null) =>
    request<{ batch: MatchDetail }>(`/matches/${batchId}`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  getMatchDetail: (batchId: string, token?: string | null) =>
    request<{ match: any }>(`/matches/${batchId}/detail`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  analyzeMatch: (batchId: string, token?: string | null) =>
    request<{ analysis: MatchAnalysis }>(`/matches/${batchId}/analysis`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  finishMatch: (
    batchId: string,
    payload: { winnerId?: string | null; reason?: string | null },
    token?: string | null
  ) =>
    request<{ batch: MatchDetail }>(`/matches/${batchId}/finish`, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
  getLiveMatches: (token?: string | null) =>
    request<{ matches: LiveMatch[] }>("/matches/live", {
      method: "GET",
      headers: authHeaders(token),
    }),
};

export const notificationApi = {
  getNotifications: (params?: { page?: number; limit?: number; unreadOnly?: boolean }, token?: string | null) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append("page", params.page.toString());
    if (params?.limit) searchParams.append("limit", params.limit.toString());
    if (params?.unreadOnly) searchParams.append("unreadOnly", params.unreadOnly.toString());
    
    return request<{
      notifications: any[];
      pagination: { page: number; limit: number; total: number; pages: number };
      unreadCount: number;
    }>(`/notifications?${searchParams.toString()}`, {
      method: "GET",
      headers: authHeaders(token),
    });
  },
  
  getUnreadCount: (token?: string | null) =>
    request<{ unreadCount: number }>("/notifications/unread-count", {
      method: "GET",
      headers: authHeaders(token),
    }),
    
  markAsRead: (notificationId: string, token?: string | null) =>
    request<{ notification: any }>(`/notifications/${notificationId}/read`, {
      method: "PUT",
      headers: authHeaders(token),
    }),
    
  markAllAsRead: (token?: string | null) =>
    request<{ modifiedCount: number }>("/notifications/mark-all-read", {
      method: "PUT",
      headers: authHeaders(token),
    }),
    
  deleteNotification: (notificationId: string, token?: string | null) =>
    request<{ notification: any }>(`/notifications/${notificationId}`, {
      method: "DELETE",
      headers: authHeaders(token),
    }),
    
  sendFriendRequest: (payload: { recipientId: string; message?: string }, token?: string | null) =>
    request<{ friendship: any }>("/notifications/friend-request", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
    
  respondToFriendRequest: (friendshipId: string, action: "accept" | "decline", token?: string | null) =>
    request<{ friendship: any }>(`/notifications/friend-request/${friendshipId}`, {
      method: "PUT",
      body: JSON.stringify({ action }),
      headers: authHeaders(token),
    }),
    
  getFriends: (token?: string | null) =>
    request<{ friends: any[] }>("/notifications/friends", {
      method: "GET",
      headers: authHeaders(token),
    }),
    
  getPendingRequests: (token?: string | null) =>
    request<{ requests: any[] }>("/notifications/pending-requests", {
      method: "GET",
      headers: authHeaders(token),
    }),
};

export const chatbotApi = {
  sendMessage: (payload: { message: string; sessionId?: string }, token?: string | null) =>
    request<{ 
      sessionId: string;
      botMessage: any;
      suggestions: string[];
    }>("/chatbot/message", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
    
  getChatHistory: (sessionId: string, limit?: number, token?: string | null) => {
    const params = new URLSearchParams({ sessionId });
    if (limit) params.append("limit", limit.toString());
    
    return request<{ messages: any[]; sessionId: string }>(`/chatbot/history?${params.toString()}`, {
      method: "GET",
      headers: authHeaders(token),
    });
  },
  
  startSession: (token?: string | null) =>
    request<{ 
      sessionId: string;
      welcomeMessage: any;
      suggestions: string[];
    }>("/chatbot/start-session", {
      method: "POST",
      headers: authHeaders(token),
    }),
    
  getQuickHelp: () =>
    request<{ quickHelp: any[] }>("/chatbot/quick-help", {
      method: "GET",
    }),
};

export const engineApi = {
  bestMove: (
    payload: { fen: string; skillLevel?: number; depth?: number; movetime?: number; multiPv?: number },
    token?: string | null
  ) =>
    request<{ bestmove: string }>("/engine/best-move", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
};

export const leaderboardApi = {
  // New time control based APIs
  getAllLeaderboards: (params?: { limit?: number; page?: number }) =>
    request<AllLeaderboardsResponse>(`/leaderboard?${new URLSearchParams(params as any).toString()}`, {
      method: "GET",
    }),
  
  getLeaderboardByTimeControl: (timeControl: string, params?: { limit?: number; page?: number }) =>
    request<TimeControlLeaderboard>(`/leaderboard/${timeControl}?${new URLSearchParams(params as any).toString()}`, {
      method: "GET",
    }),
  
  getMyRankingByTimeControl: (timeControl: string, token?: string | null) =>
    request<PlayerRankingResponse>(`/leaderboard/${timeControl}/my-ranking`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  
  getMyAllRankings: (token?: string | null) =>
    request<AllPlayerRankingsResponse>("/leaderboard/me/all-rankings", {
      method: "GET",
      headers: authHeaders(token),
    }),

  // Legacy APIs for backward compatibility
  getGlobal: (token?: string | null) =>
    request<LeaderboardResponse>("/leaderboard", {
      method: "GET",
      headers: authHeaders(token),
    }),
  getPlayerRank: (playerId: string, token?: string | null) =>
    request<LeaderboardPosition>(`/leaderboard/player/${playerId}`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  getFriends: (token?: string | null) =>
    request<LeaderboardResponse>("/leaderboard/friends", {
      method: "GET",
      headers: authHeaders(token),
    }),
};

export const queueApi = {
  enqueue: (payload: { type: "online" | "rank"; timeLimit?: number }, token?: string | null) =>
    request<{ entry: QueueEntry }>("/queue", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
  status: (entryId: string, token?: string | null) =>
    request<{ entry: QueueEntry }>(`/queue/${entryId}`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  cancel: (entryId: string, token?: string | null) =>
    request<{ entry: QueueEntry }>(`/queue/${entryId}`, {
      method: "DELETE",
      headers: authHeaders(token),
    }),
};

export interface AvatarOption {
  id: number;
  url: string;
  service: string;
}

export interface AvatarOptionsResponse {
  avatars: AvatarOption[];
  currentAvatar?: string;
}

export const playerApi = {
  me: (token?: string | null) =>
    request<{ player: Player }>("/players/me", {
      method: "GET",
      headers: authHeaders(token),
    }),
  getAvatarOptions: (token?: string | null) =>
    request<AvatarOptionsResponse>("/players/avatar/options", {
      method: "GET",
      headers: authHeaders(token),
    }),
  updateAvatar: (avatarUrl: string, token?: string | null) =>
    request<{ avatar: string }>("/players/avatar", {
      method: "PUT",
      body: JSON.stringify({ avatarUrl }),
      headers: authHeaders(token),
    }),
  generateNewAvatar: (token?: string | null) =>
    request<{ avatar: string }>("/players/avatar/generate", {
      method: "POST",
      headers: authHeaders(token),
    }),
  resetToDefaultAvatar: (token?: string | null) =>
    request<{ avatar: string }>("/players/avatar", {
      method: "DELETE",
      headers: authHeaders(token),
    }),
};

export const historyApi = {
  list: (params: { page?: number; limit?: number } = {}, token?: string | null) => {
    const query = new URLSearchParams();
    if (params.page) query.set("page", params.page.toString());
    if (params.limit) query.set("limit", params.limit.toString());
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request<MatchHistoryResponse>(`/matches/history${suffix}`, {
      method: "GET",
      headers: authHeaders(token),
    });
  },
};

export const friendApi = {
  list: (token?: string | null) =>
    request<{ friends: FriendRecord[] }>("/friends", {
      method: "GET",
      headers: authHeaders(token),
    }),
  listRequests: (box: "inbox" | "outbox" = "inbox", token?: string | null) =>
    request<{ requests: FriendRequestRecord[] }>(`/friends/requests?box=${box}`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  sendRequest: (payload: { receiverId?: string; receiverEmail?: string; message?: string }, token?: string | null) =>
    request<{ request: FriendRequestRecord }>("/friends/requests", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
  respond: (requestId: string, action: "accept" | "decline", token?: string | null) =>
    request<{ request: FriendRequestRecord }>(`/friends/requests/${requestId}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
      headers: authHeaders(token),
    }),
};

export const roomApi = {
  create: (payload: { timeLimit?: number; matchType?: "online" | "rank" }, token?: string | null) =>
    request<{ room: PrepRoom }>("/rooms/prep", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: authHeaders(token),
    }),
  join: (roomId: string, token?: string | null) =>
    request<{ room: PrepRoom }>(`/rooms/prep/${roomId}/join`, {
      method: "POST",
      headers: authHeaders(token),
    }),
  detail: (roomId: string, token?: string | null) =>
    request<{ room: PrepRoom }>(`/rooms/prep/${roomId}`, {
      method: "GET",
      headers: authHeaders(token),
    }),
  confirm: (roomId: string, token?: string | null) =>
    request<{ room: PrepRoom; batch: MatchDetail }>(`/rooms/prep/${roomId}/confirm`, {
      method: "POST",
      headers: authHeaders(token),
    }),
  leave: (roomId: string, token?: string | null) =>
    request<{ room: PrepRoom }>(`/rooms/prep/${roomId}/leave`, {
      method: "POST",
      headers: authHeaders(token),
    }),
  cancel: (roomId: string, token?: string | null) =>
    request<{ room: PrepRoom }>(`/rooms/prep/${roomId}/cancel`, {
      method: "POST",
      headers: authHeaders(token),
    }),
};
