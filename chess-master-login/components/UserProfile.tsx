import React, { useEffect, useMemo, useState } from "react";
import Layout from "./Layout";
import AvatarSelector from "./AvatarSelector";
import Avatar from "./Avatar";
import { useUser } from "../contexts/UserContext";
import { historyApi, MatchHistoryEntry, friendApi, FriendRecord, FriendRequestRecord, leaderboardApi, LeaderboardPosition } from "../utils/api";

type ViewState =
  | "login"
  | "game"
  | "active-game"
  | "profile"
  | "settings"
  | "leaderboard"
  | "match-history"
  | "notifications"
  | "new-match"
  | "analysis"
  | "learn"
  | "puzzles"
  | "broadcast"
  | "watch";

interface UserProfileProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

const UserProfile: React.FC<UserProfileProps> = ({ onNavigate, currentView }) => {
  const { user: profile, loading: loadingProfile, error: profileError, updateUser } = useUser();
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);

  const [historyItems, setHistoryItems] = useState<MatchHistoryEntry[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [inboxRequests, setInboxRequests] = useState<FriendRequestRecord[]>([]);
  const [outboxRequests, setOutboxRequests] = useState<FriendRequestRecord[]>([]);
  const [friendsError, setFriendsError] = useState<string | null>(null);
  const [sendEmail, setSendEmail] = useState("");
  const [sendMessage, setSendMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [rankByFriend, setRankByFriend] = useState<Record<string, LeaderboardPosition>>({});
  const [rankLoadingId, setRankLoadingId] = useState<string | null>(null);
  const [rankError, setRankError] = useState<string | null>(null);

  // User profile is now managed by UserContext

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    setHistoryError(null);
    historyApi
      .list({ limit: 8 }, token)
      .then((res) => setHistoryItems(res.history || []))
      .catch((err: any) => setHistoryError(err?.message || "Không thể tải lịch sử trận gần đây"));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    setFriendsError(null);
    Promise.all([
      friendApi.list(token),
      friendApi.listRequests("inbox", token),
      friendApi.listRequests("outbox", token),
    ])
      .then(([friendsRes, inboxRes, outboxRes]) => {
        setFriends(friendsRes.friends || []);
        setInboxRequests(inboxRes.requests || []);
        setOutboxRequests(outboxRes.requests || []);
      })
      .catch((err: any) => setFriendsError(err?.message || "Không thể tải danh sách bạn bè"));
  }, []);

  const handleSendRequest = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setSendError("Bạn cần đăng nhập.");
      return;
    }
    if (!sendEmail.trim()) {
      setSendError("Nhập email người nhận.");
      return;
    }
    setSending(true);
    setSendError(null);
    setSendSuccess(null);
    try {
      await friendApi.sendRequest({ receiverEmail: sendEmail.trim(), message: sendMessage.trim() || undefined }, token);
      setSendSuccess("Đã gửi lời mời.");
      setSendEmail("");
      setSendMessage("");
      const outbox = await friendApi.listRequests("outbox", token);
      setOutboxRequests(outbox.requests || []);
    } catch (err: any) {
      setSendError(err?.message || "Không thể gửi lời mời");
    } finally {
      setSending(false);
    }
  };

  const totalGames = (profile?.win || 0) + (profile?.loss || 0) + (profile?.draw || 0);
  const wins = profile?.win || 0;
  const losses = profile?.loss || 0;
  const draws = profile?.draw || 0;
  const winPct = totalGames ? Math.round((wins / totalGames) * 100) : 0;
  const lossPct = totalGames ? Math.round((losses / totalGames) * 100) : 0;
  const drawPct = totalGames ? Math.round((draws / totalGames) * 100) : 0;
  const rating = profile?.rating ?? 0;
  const joined = profile?.createdAt ? new Date(profile.createdAt).getFullYear() : null;
  // Tạo avatar mặc định nếu chưa có avatar
  const getDefaultAvatar = (name: string) => {
    const initials = name.substring(0, 2).toUpperCase();
    const colors = ['3B82F6', '10B981', 'F59E0B', 'EF4444', '8B5CF6', 'F97316', '06B6D4', 'EC4899'];
    const color = colors[name.length % colors.length];
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=${color}&color=fff&size=200&font-size=0.6`;
  };
  
  const avatarUrl = profile?.avatar || getDefaultAvatar(profile?.name || 'User');

  const ratingSeries = useMemo(() => {
    const points = historyItems
      .map((h) => (typeof h.rating === "number" ? h.rating : null))
      .filter((v): v is number => v !== null);
    if (points.length === 0) return rating ? [rating] : [];
    return points;
  }, [historyItems, rating]);

  const spark = useMemo(() => {
    if (ratingSeries.length < 2) return null;
    const w = 800;
    const h = 250;
    const min = Math.min(...ratingSeries);
    const max = Math.max(...ratingSeries);
    const span = max - min || 1;
    const step = w / Math.max(ratingSeries.length - 1, 1);
    const coords = ratingSeries.map((val, idx) => {
      const x = idx * step;
      const y = h - ((val - min) / span) * h;
      return { x, y };
    });
    const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
    const area = `${line} L ${coords[coords.length - 1].x},${h} L 0,${h} Z`;
    return { line, area };
  }, [ratingSeries]);

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString();
  };

  const formatMode = (mode?: string) => {
    if (!mode) return "Unknown";
    if (mode === "bot") return "AI";
    if (mode === "online") return "Online";
    if (mode === "rank") return "Ranked";
    return mode;
  };

  const handleFriendRank = async (friendId: string) => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      setRankError("Cần đăng nhập để xem xếp hạng bạn bè.");
      return;
    }
    setRankLoadingId(friendId);
    setRankError(null);
    try {
      const res = await leaderboardApi.getPlayerRank(friendId, token);
      setRankByFriend((prev) => ({ ...prev, [friendId]: res }));
    } catch (err: any) {
      setRankError(err?.message || "Không lấy được xếp hạng bạn bè");
    } finally {
      setRankLoadingId(null);
    }
  };

  const handleAvatarUpdate = (newAvatar: string) => {
    updateUser({ avatar: newAvatar });
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
        {/* Profile Header */}
        <div className="relative overflow-hidden rounded-xl bg-[#181b21] border border-[#282e39] mb-6">
          <div
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{ backgroundImage: "radial-gradient(#3b4354 1px, transparent 1px)", backgroundSize: "24px 24px" }}
          ></div>
          <div className="relative z-10 flex flex-col md:flex-row gap-6 p-6 md:p-8 items-start md:items-center">
            <div className="relative group">
              <div
                className="bg-center bg-no-repeat aspect-square bg-cover rounded-xl size-32 md:size-40 shadow-xl ring-4 ring-[#101622]"
                style={{ backgroundImage: `url("${avatarUrl}")` }}
              ></div>
              <button 
                onClick={() => setShowAvatarSelector(true)}
                className="absolute bottom-2 right-2 bg-black/70 hover:bg-[#1152d4] text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
              >
                <span className="material-symbols-outlined text-[18px]">photo_camera</span>
              </button>
            </div>
            <div className="flex-1 flex flex-col gap-2 w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
                <div>
                  <h1 className="text-3xl font-bold text-white tracking-tight">
                    {profile?.name || (loadingProfile ? "Loading..." : "Unknown")}
                  </h1>
                  <div className="flex items-center gap-3 mt-1 text-slate-400">
                    {profile?.rank && (
                      <span className="inline-flex items-center rounded-md bg-yellow-400/10 px-2 py-1 text-xs font-medium text-yellow-400 ring-1 ring-inset ring-yellow-400/20">
                        {profile.rank}
                      </span>
                    )}
                    {profile?.country && <span className="text-sm">{profile.country}</span>}
                    <span className="text-sm">•</span>
                    <span className="text-sm">Member {joined ? `since ${joined}` : "date unknown"}</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button className="flex items-center gap-2 px-4 py-2 bg-[#181b21] hover:bg-[#282e39] border border-[#282e39] text-white text-sm font-semibold rounded-lg transition-colors">
                    <span className="material-symbols-outlined text-[20px]">share</span>
                    Share
                  </button>
                  <button className="flex items-center gap-2 px-4 py-2 bg-[#1152d4] hover:bg-[#1152d4]/90 text-white text-sm font-semibold rounded-lg shadow-lg shadow-[#1152d4]/20 transition-all">
                    <span className="material-symbols-outlined text-[20px]">edit</span>
                    Edit Profile
                  </button>
                </div>
              </div>
              <p className="text-slate-400 text-sm max-w-2xl mt-2 leading-relaxed">
                Strategic player specializing in Sicilian Defense. Usually active on weekends for blitz tournaments. Always up for a friendly rapid game!
              </p>
            </div>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {profileError && (
              <div className="bg-red-500/10 border border-red-500/40 text-red-200 text-sm px-4 py-2 rounded-lg">
                {profileError}
              </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatCard label="Total Games" value={totalGames} sub="" />
              <StatCard label="Wins" value={wins} sub={`${winPct}%`} tone="positive" />
              <StatCard label="Losses" value={losses} sub={`${lossPct}%`} tone="negative" />
              <StatCard label="Draws" value={draws} sub={`${drawPct}%`} />
            </div>

            {/* Rating Chart */}
            <div className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-white text-lg font-bold">Rating History</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-3xl font-bold text-white">{rating || "--"}</span>
                    <span className="text-green-500 bg-green-500/10 px-2 py-0.5 rounded text-xs font-medium">
                      {loadingProfile ? "Đang tải..." : "Live rating"}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="px-3 py-1 text-xs font-medium text-white bg-[#282e39] rounded-md hover:bg-slate-600 transition-colors">
                    Rapid
                  </button>
                  <button className="px-3 py-1 text-xs font-medium text-slate-400 hover:text-white hover:bg-[#282e39] rounded-md transition-colors">
                    Blitz
                  </button>
                  <button className="px-3 py-1 text-xs font-medium text-slate-400 hover:text-white hover:bg-[#282e39] rounded-md transition-colors">
                    Bullet
                  </button>
                </div>
              </div>

              <div className="w-full h-64 relative">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 800 300">
                  <defs>
                    <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#1152d4" stopOpacity="0.3"></stop>
                      <stop offset="100%" stopColor="#1152d4" stopOpacity="0"></stop>
                    </linearGradient>
                  </defs>
                  <line stroke="#282e39" strokeWidth="1" x1="0" x2="800" y1="250" y2="250"></line>
                  <line stroke="#282e39" strokeDasharray="4 4" strokeWidth="1" x1="0" x2="800" y1="175" y2="175"></line>
                  <line stroke="#282e39" strokeDasharray="4 4" strokeWidth="1" x1="0" x2="800" y1="100" y2="100"></line>
                  <line stroke="#282e39" strokeDasharray="4 4" strokeWidth="1" x1="0" x2="800" y1="25" y2="25"></line>
                  {spark ? (
                    <>
                      <path d={spark.area} fill="url(#chartGradient)"></path>
                      <path d={spark.line} fill="none" stroke="#1152d4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3"></path>
                    </>
                  ) : (
                    <text
                      x="50%"
                      y="50%"
                      dominantBaseline="middle"
                      textAnchor="middle"
                      className="fill-slate-500 text-sm"
                    >
                      {loadingProfile ? "Đang tải..." : "Chưa có dữ liệu rating"}
                    </text>
                  )}
                </svg>
              </div>
            </div>

            {/* Recent Games Table */}
            <div className="bg-[#181b21] rounded-xl border border-[#282e39] overflow-hidden">
              <div className="p-6 border-b border-[#282e39] flex justify-between items-center">
                <h3 className="text-white text-lg font-bold">Recent Activity</h3>
                <button
                  onClick={() => onNavigate("match-history")}
                  className="text-[#1152d4] text-sm font-medium hover:text-[#1152d4]/80"
                >
                  View all games
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-400">
                  <thead className="bg-[#1e232b] text-xs uppercase font-medium text-slate-500">
                    <tr>
                      <th className="px-6 py-4" scope="col">
                        Status
                      </th>
                      <th className="px-6 py-4" scope="col">
                        Opponent
                      </th>
                      <th className="px-6 py-4" scope="col">
                        Mode
                      </th>
                      <th className="px-6 py-4" scope="col">
                        Rating Δ
                      </th>
                      <th className="px-6 py-4" scope="col">
                        Date
                      </th>
                      <th className="px-6 py-4 text-right" scope="col">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#282e39]">
                    {historyError && (
                      <tr>
                        <td className="px-6 py-4 text-red-400" colSpan={6}>
                          {historyError}
                        </td>
                      </tr>
                    )}
                    {!historyError && historyItems.length === 0 && (
                      <tr>
                        <td className="px-6 py-4 text-slate-500" colSpan={6}>
                          Chưa có trận đấu nào.
                        </td>
                      </tr>
                    )}
                    {!historyError &&
                      historyItems.map((match) => {
                        const isWin = match.result === "win";
                        const isLoss = match.result === "loss";
                        const colorClass = isWin ? "text-green-500" : isLoss ? "text-red-400" : "text-slate-300";
                        return (
                          <tr
                            key={match.batchId || Math.random()}
                            className="hover:bg-[#101622]/50 transition-colors cursor-pointer"
                            onClick={() => {
                              try {
                                if (match.batchId) {
                                  localStorage.setItem("analysisBatchId", match.batchId);
                                  console.log("UserProfile: Set analysisBatchId:", match.batchId);
                                } else {
                                  console.warn("UserProfile: No batchId for match:", match);
                                }
                                onNavigate("analysis");
                              } catch (error) {
                                console.error("UserProfile: Error navigating to analysis:", error);
                              }
                            }}
                          >
                            <td className="px-6 py-4">
                              <span className={`text-sm font-medium ${colorClass}`}>
                                {isWin ? "Win" : isLoss ? "Loss" : "Draw"}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-white">{match.opponent?.name || "Unknown"}</td>
                            <td className="px-6 py-4 capitalize">{formatMode(match.mode)}</td>
                            <td className="px-6 py-4">
                              {typeof match.ratingChange === "number"
                                ? `${match.ratingChange > 0 ? "+" : ""}${match.ratingChange}`
                                : "—"}
                            </td>
                            <td className="px-6 py-4">{formatDate(match.finishedAt)}</td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  try {
                                    if (match.batchId) {
                                      localStorage.setItem("analysisBatchId", match.batchId);
                                      console.log("UserProfile button: Set analysisBatchId:", match.batchId);
                                    } else {
                                      console.warn("UserProfile button: No batchId for match:", match);
                                    }
                                    onNavigate("analysis");
                                  } catch (error) {
                                    console.error("UserProfile button: Error navigating to analysis:", error);
                                  }
                                }}
                                className="text-slate-400 hover:text-[#1152d4] transition-colors"
                              >
                                <span className="material-symbols-outlined text-[20px]">visibility</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Friends */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
              <h3 className="text-white text-lg font-bold mb-3">Gửi lời mời</h3>
              <div className="space-y-3">
                <input
                  value={sendEmail}
                  onChange={(e) => setSendEmail(e.target.value)}
                  placeholder="Email bạn bè"
                  className="w-full bg-[#131720] border border-[#1f2530] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary"
                />
                <textarea
                  value={sendMessage}
                  onChange={(e) => setSendMessage(e.target.value)}
                  placeholder="Lời nhắn (tuỳ chọn)"
                  className="w-full bg-[#131720] border border-[#1f2530] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary"
                  rows={2}
                />
                {sendError && <p className="text-red-400 text-sm">{sendError}</p>}
                {sendSuccess && <p className="text-green-400 text-sm">{sendSuccess}</p>}
                <button
                  onClick={handleSendRequest}
                  disabled={sending}
                  className="w-full py-2 rounded-lg bg-primary hover:bg-primary/90 text-white font-semibold transition-colors disabled:opacity-70"
                >
                  {sending ? "Đang gửi..." : "Gửi lời mời"}
                </button>
              </div>
            </div>

            <div className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-white text-lg font-bold">Friends</h3>
                <span className="text-xs text-slate-500">{friends.length}</span>
              </div>
              {friendsError && <p className="text-red-400 text-sm mb-3">{friendsError}</p>}
              {!friendsError && friends.length === 0 && (
                <p className="text-slate-400 text-sm">Chưa có bạn bè.</p>
              )}
              <div className="space-y-3">
                {friends.map((f) => (
                  <div
                    key={f._id}
                    className="flex items-center justify-between bg-[#131720] px-3 py-2 rounded-lg border border-[#1f2530]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar 
                        src={(f as any).avatar} 
                        name={f.name || "User"} 
                        size="sm"
                      />
                      <div className="flex flex-col">
                        <span className="text-white font-semibold text-sm">{f.name}</span>
                        <span className="text-xs text-slate-500">{f.rank || "—"}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="text-xs text-slate-400">{f.rating ?? "--"}</div>
                      <button
                        type="button"
                        onClick={() => {
                          const friendId = (f as any)._id || (f as any).id;
                          if (friendId) {
                            handleFriendRank(friendId);
                          } else {
                            setRankError("Không tìm thấy ID bạn bè");
                          }
                        }}
                        className="text-[11px] text-primary hover:text-primary/80 disabled:opacity-60"
                        disabled={rankLoadingId === ((f as any)._id || (f as any).id)}
                      >
                        {rankLoadingId === ((f as any)._id || (f as any).id)
                          ? "Đang xem..."
                          : rankByFriend[(f as any)._id || (f as any).id]
                          ? `Top ${rankByFriend[(f as any)._id || (f as any).id].position}`
                          : "Xem xếp hạng"}
                      </button>
                    </div>
                  </div>
                ))}
                {rankError && <p className="text-red-400 text-sm mt-2">{rankError}</p>}
              </div>
            </div>

            <div className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-white text-lg font-bold">Friend Requests</h3>
                <span className="text-xs text-slate-500">{inboxRequests.length}</span>
              </div>
              {inboxRequests.length === 0 && (
                <p className="text-slate-400 text-sm">Không có lời mời mới.</p>
              )}
              <div className="space-y-3">
                {inboxRequests.map((req) => (
                  <div
                    key={req._id}
                    className="flex items-center justify-between bg-[#131720] px-3 py-2 rounded-lg border border-[#1f2530]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar 
                        src={(req.sender as any)?.avatar} 
                        name={req.sender?.name || "User"} 
                        size="sm"
                      />
                      <div className="flex flex-col">
                        <span className="text-white font-semibold text-sm">{req.sender?.name || "Unknown"}</span>
                        <span className="text-xs text-slate-500">{req.sender?.rank || "—"}</span>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">{req.createdAt ? formatDate(req.createdAt) : ""}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#181b21] rounded-xl border border-[#282e39] p-6">
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-white text-lg font-bold">Sent Requests</h3>
                <span className="text-xs text-slate-500">{outboxRequests.length}</span>
              </div>
              {outboxRequests.length === 0 && (
                <p className="text-slate-400 text-sm">Không có lời mời đã gửi.</p>
              )}
              <div className="space-y-3">
                {outboxRequests.map((req) => (
                  <div
                    key={req._id}
                    className="flex items-center justify-between bg-[#131720] px-3 py-2 rounded-lg border border-[#1f2530]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar 
                        src={(req.receiver as any)?.avatar} 
                        name={req.receiver?.name || "User"} 
                        size="sm"
                      />
                      <div className="flex flex-col">
                        <span className="text-white font-semibold text-sm">{req.receiver?.name || "Unknown"}</span>
                        <span className="text-xs text-slate-500">{req.receiver?.rank || "—"}</span>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">{req.createdAt ? formatDate(req.createdAt) : ""}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Avatar Selector Modal */}
      <AvatarSelector
        isOpen={showAvatarSelector}
        onClose={() => setShowAvatarSelector(false)}
        currentAvatar={profile?.avatar}
        onAvatarUpdate={handleAvatarUpdate}
      />
    </Layout>
  );
};

const StatCard = ({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: number | string;
  sub?: string;
  tone?: "positive" | "negative";
}) => {
  const color =
    tone === "positive" ? "text-green-500" : tone === "negative" ? "text-red-500" : "text-slate-500";
  return (
    <div className="bg-[#181b21] p-5 rounded-xl border border-[#282e39] flex flex-col items-center justify-center gap-1 hover:border-slate-600 transition-colors">
      <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">{label}</span>
      <span className="text-white text-2xl font-bold">{value}</span>
      {sub && <span className={`text-xs ${color}`}>{sub}</span>}
    </div>
  );
};

export default UserProfile;
