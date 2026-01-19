import React, { useEffect, useMemo, useState } from "react";
import Layout from "./Layout";
import Avatar from "./Avatar";
import { leaderboardApi, LeaderboardEntry, TimeControlLeaderboard, AllPlayerRankingsResponse } from "../utils/api";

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

interface LeaderboardPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

type TimeControl = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'unlimited';

const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ onNavigate, currentView }) => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeControl, setSelectedTimeControl] = useState<TimeControl>('blitz');
  const [myRankings, setMyRankings] = useState<AllPlayerRankingsResponse | null>(null);
  const [showTimeControlInfo, setShowTimeControlInfo] = useState(false);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await leaderboardApi.getLeaderboardByTimeControl(selectedTimeControl, { limit: 50 });
        setEntries(response.leaderboard || []);
      } catch (err: any) {
        setError(err?.message || "Không thể tải bảng xếp hạng");
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [selectedTimeControl]);

  useEffect(() => {
    const fetchMyRankings = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) return;

      try {
        const response = await leaderboardApi.getMyAllRankings(token);
        setMyRankings(response);
      } catch (err) {
        console.error('Failed to fetch my rankings:', err);
      }
    };

    fetchMyRankings();
  }, []);

  const podium = useMemo(() => entries.slice(0, 3), [entries]);
  const tableRows = useMemo(() => {
    if (entries.length <= 3) return entries;
    return entries.slice(3);
  }, [entries]);

  const avatarStyle = (entry: LeaderboardEntry) => {
    if (entry.avatar) return { backgroundImage: `url("${entry.avatar}")` };
    return { backgroundColor: "#1152d4" };
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 w-full overflow-y-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Main Leaderboard */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Page Heading & Actions */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h1 className="text-3xl md:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
                  Global Leaderboards
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Compete with the best chess minds around the world.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Bảng xếp hạng toàn cầu theo từng loại thời gian
                </div>
                <button 
                  onClick={() => setShowTimeControlInfo(!showTimeControlInfo)}
                  className="text-xs text-primary hover:text-blue-600 transition-colors flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">help</span>
                  Phân loại như thế nào?
                </button>
              </div>
              
              {/* Time Control Info Modal */}
              {showTimeControlInfo && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white dark:bg-surface-dark rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                          📊 Cách Phân Loại Time Control
                        </h3>
                        <button 
                          onClick={() => setShowTimeControlInfo(false)}
                          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                        >
                          <span className="material-symbols-outlined">close</span>
                        </button>
                      </div>
                      
                      <div className="space-y-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Hệ thống tự động phân loại trận đấu dựa trên thời gian giới hạn:
                        </p>
                        
                        <div className="grid gap-3">
                          <div className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                            <span className="text-2xl">⚡</span>
                            <div>
                              <div className="font-semibold text-gray-900 dark:text-white">Bullet</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">≤ 1 phút - Cờ chớp tốc độ cao</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                            <span className="text-2xl">⚡</span>
                            <div>
                              <div className="font-semibold text-gray-900 dark:text-white">Blitz</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">≤ 3 phút - Cờ nhanh</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <span className="text-2xl">🎯</span>
                            <div>
                              <div className="font-semibold text-gray-900 dark:text-white">Rapid</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">5-10 phút - Cờ tốc</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                            <span className="text-2xl">♟️</span>
                            <div>
                              <div className="font-semibold text-gray-900 dark:text-white">Classical</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">≥ 15 phút - Cờ cổ điển</div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                            <span className="text-2xl">∞</span>
                            <div>
                              <div className="font-semibold text-gray-900 dark:text-white">Unlimited</div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">Không giới hạn thời gian</div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-2">📝 Lưu ý quan trọng:</h4>
                          <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                            <li>• Mỗi loại có bảng xếp hạng và rating riêng biệt</li>
                            <li>• Chỉ trận <strong>Ranked</strong> mới ảnh hưởng rating</li>
                            <li>• Trận Local/Bot/Online chỉ lưu lịch sử</li>
                            <li>• Cần ít nhất 1 trận để xuất hiện trên bảng xếp hạng</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Time Control Selector */}
            <div className="bg-white dark:bg-surface-dark p-4 rounded-xl border border-gray-200 dark:border-border-dark shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="material-symbols-outlined text-primary">schedule</span>
                <h3 className="font-semibold text-gray-900 dark:text-white">Chọn Loại Thời Gian</h3>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {(['bullet', 'blitz', 'rapid', 'classical', 'unlimited'] as TimeControl[]).map((tc) => (
                  <button
                    key={tc}
                    onClick={() => setSelectedTimeControl(tc)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      selectedTimeControl === tc
                        ? 'bg-primary text-white shadow-md'
                        : 'bg-gray-100 dark:bg-[#111318] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#1c1f27]'
                    }`}
                  >
                    {tc === 'bullet' && '⚡ Bullet (≤1p)'}
                    {tc === 'blitz' && '⚡ Blitz (≤3p)'}
                    {tc === 'rapid' && '🎯 Rapid (≤10p)'}
                    {tc === 'classical' && '♟️ Classical (≥15p)'}
                    {tc === 'unlimited' && '∞ Unlimited'}
                  </button>
                ))}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-[#111318] rounded-lg p-2">
                <span className="material-symbols-outlined text-[14px] mr-1">info</span>
                Mỗi loại thời gian có bảng xếp hạng riêng. Chỉ trận đấu Ranked mới ảnh hưởng rating.
              </div>
            </div>

            {/* My Ranking Card */}
            {myRankings && myRankings.rankings[selectedTimeControl] && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl border border-blue-200 dark:border-blue-800 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar 
                      src={myRankings.player.avatar} 
                      name={myRankings.player.name} 
                      size="md"
                      className="size-12"
                    />
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white">{myRankings.player.name}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Your Ranking</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {myRankings.rankings[selectedTimeControl].rank ? (
                      <>
                        <div className="text-2xl font-bold text-primary">
                          #{myRankings.rankings[selectedTimeControl].rank}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          Top {myRankings.rankings[selectedTimeControl].percentile}%
                        </div>
                      </>
                    ) : (
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {myRankings.rankings[selectedTimeControl].message || 'Chưa xếp hạng'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <div className="bg-white dark:bg-surface-dark rounded-lg p-2">
                    <div className="text-lg font-bold text-gray-900 dark:text-white">
                      {myRankings.rankings[selectedTimeControl].rating}
                    </div>
                    <div className="text-xs text-gray-500">Rating</div>
                  </div>
                  <div className="bg-white dark:bg-surface-dark rounded-lg p-2">
                    <div className="text-lg font-bold text-green-600">
                      {myRankings.rankings[selectedTimeControl].wins}
                    </div>
                    <div className="text-xs text-gray-500">Wins</div>
                  </div>
                  <div className="bg-white dark:bg-surface-dark rounded-lg p-2">
                    <div className="text-lg font-bold text-red-600">
                      {myRankings.rankings[selectedTimeControl].losses}
                    </div>
                    <div className="text-xs text-gray-500">Losses</div>
                  </div>
                  <div className="bg-white dark:bg-surface-dark rounded-lg p-2">
                    <div className="text-lg font-bold text-gray-600">
                      {myRankings.rankings[selectedTimeControl].draws}
                    </div>
                    <div className="text-xs text-gray-500">Draws</div>
                  </div>
                </div>
              </div>
            )}

            {/* Podium Section (Top 3) */}
            <div className="grid grid-cols-3 gap-3 md:gap-6 items-end mb-4 pt-8">
              {podium.length === 0 && (
                <div className="col-span-3 text-center text-sm text-gray-500 dark:text-gray-400">
                  {loading
                    ? "Đang tải bảng xếp hạng..."
                    : "Chưa có dữ liệu bảng xếp hạng"}
                </div>
              )}
              {podium.map((player, idx) => {
                const rank = idx + 1;
                const sizeClass = rank === 1 ? "size-24 md:size-32" : "size-20 md:size-24";
                const borderClass =
                  rank === 1 ? "border-yellow-500" : rank === 2 ? "border-slate-300" : "border-orange-700";
                const shadowClass =
                  rank === 1
                    ? "shadow-yellow-500/20 ring-4 ring-yellow-500/20"
                    : rank === 2
                    ? "shadow-slate-500/10"
                    : "shadow-orange-900/10";
                const badgeBg =
                  rank === 1
                    ? "bg-yellow-500 text-black"
                    : rank === 2
                    ? "bg-slate-700 text-slate-200"
                    : "bg-orange-900 text-orange-200";
                return (
                  <div
                    key={player._id || player.name}
                    className={`flex flex-col items-center gap-3 ${rank === 1 ? "order-first md:order-none relative -top-4" : ""}`}
                  >
                    {rank === 1 && (
                      <div className="absolute -top-10 text-yellow-500 animate-bounce">
                        <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                          crown
                        </span>
                      </div>
                    )}
                    <div className="relative">
                      <div
                        className={`${sizeClass} rounded-full border-4 overflow-hidden shadow-lg ${shadowClass} ${rank === 1 ? "shadow-xl" : ""} ${borderClass}`}
                        style={avatarStyle(player)}
                      >
                        <Avatar 
                          src={player.avatar} 
                          name={player.name || "User"} 
                          size="xl"
                          className="w-full h-full"
                        />
                      </div>
                      <div
                        className={`absolute -bottom-3 left-1/2 -translate-x-1/2 ${badgeBg} text-xs font-bold px-2 py-0.5 rounded-full border border-white/10 shadow-sm`}
                      >
                        #{rank}
                      </div>
                    </div>
                    <div className="text-center">
                      <h3
                        className={`font-bold ${
                          rank === 1 ? "text-white text-lg md:text-xl" : "text-white text-sm md:text-base"
                        } truncate max-w-[140px]`}
                      >
                        {player.name || "Unknown"}
                      </h3>
                      <p className={`text-xs font-semibold ${rank === 1 ? "text-yellow-500 text-sm" : "text-primary"}`}>
                        {player.rating ?? "--"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-border-dark overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-border-dark bg-gray-50/50 dark:bg-[#161a23]">
                      <th className="py-4 pl-6 pr-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-16 text-center">
                        Rank
                      </th>
                      <th className="py-4 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Player
                      </th>
                      <th className="py-4 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">
                        Rating
                      </th>
                      <th className="py-4 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center hidden sm:table-cell">
                        Games
                      </th>
                      <th className="py-4 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center hidden md:table-cell">
                        Win Rate
                      </th>
                      <th className="py-4 pl-3 pr-6 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right hidden lg:table-cell">
                        Last Played
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-border-dark">
                    {loading && (
                      <tr>
                        <td className="py-4 px-6 text-sm text-gray-500 dark:text-gray-400" colSpan={6}>
                          Đang tải bảng xếp hạng...
                        </td>
                      </tr>
                    )}
                    {error && !loading && (
                      <tr>
                        <td className="py-4 px-6 text-sm text-red-500" colSpan={6}>
                          {error}
                        </td>
                      </tr>
                    )}
                    {!loading && !error && tableRows.length === 0 && (
                      <tr>
                        <td className="py-4 px-6 text-sm text-gray-500 dark:text-gray-400" colSpan={6}>
                          Chưa có người chơi nào trong bảng xếp hạng {selectedTimeControl}. Hãy chơi ít nhất 1 trận để xuất hiện!
                        </td>
                      </tr>
                    )}
                    {!loading &&
                      !error &&
                      tableRows.map((player, idx) => {
                        const rank = entries.length <= 3 ? idx + 1 : idx + 4;
                        return (
                          <tr key={player._id || player.name} className="group hover:bg-gray-50 dark:hover:bg-[#252b38] transition-colors">
                            <td className="py-3 pl-6 pr-3 text-center font-medium text-gray-500 dark:text-gray-400">
                              {rank}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-3">
                                <div
                                  className="size-8 rounded-full bg-cover bg-center ring-2 ring-transparent group-hover:ring-primary/50 transition-all"
                                  style={avatarStyle(player)}
                                >
                                  <Avatar 
                                    src={player.avatar} 
                                    name={player.name || "User"} 
                                    size="sm"
                                    className="w-full h-full"
                                  />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1">
                                    {player.name || "Unknown"}
                                    {player.country && <span className="text-[10px] text-gray-500">{player.country}</span>}
                                  </span>
                                  {player.rank && <span className="text-[11px] text-primary font-semibold">{player.rank}</span>}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right text-sm font-bold text-gray-900 dark:text-white">
                              {player.rating ?? "--"}
                              {player.ratingDeviation && (
                                <div className="text-xs text-gray-500">±{Math.round(player.ratingDeviation)}</div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-center text-xs text-gray-500 hidden sm:table-cell">
                              {player.gamesPlayed || 0}
                            </td>
                            <td className="py-3 px-3 text-center text-xs text-gray-500 hidden md:table-cell">
                              {player.winRate !== undefined ? `${player.winRate}%` : '--'}
                            </td>
                            <td className="py-3 pl-3 pr-6 text-right text-xs text-gray-500 hidden lg:table-cell">
                              {player.lastPlayed ? new Date(player.lastPlayed).toLocaleDateString('vi-VN') : 'Chưa chơi'}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Badges & Progress */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-border-dark p-5 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Your Progress</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>Weekly rating</span>
                  <span className="text-primary font-semibold">+24</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-[#1c1f27] rounded-full h-2 overflow-hidden">
                  <div className="bg-primary h-full w-1/2"></div>
                </div>
                <button
                  onClick={() => onNavigate("game")}
                  className="w-full mt-4 py-2.5 rounded-lg bg-primary hover:bg-blue-700 text-white font-bold transition-colors"
                >
                  Play & climb
                </button>
              </div>
            </div>
            <div className="bg-gradient-to-br from-[#111827] via-[#0b1220] to-[#0f172a] rounded-2xl p-5 border border-white/5 shadow-lg text-white">
              <div className="flex items-center gap-3 mb-3">
                <span className="material-symbols-outlined text-yellow-400">military_tech</span>
                <h3 className="text-lg font-black">Season Rewards</h3>
              </div>
              <p className="text-sm text-white/70 mb-4">
                Reach the top spots to unlock exclusive boards, pieces, and animated effects.
              </p>
              <button
                onClick={() => onNavigate("settings")}
                className="inline-flex items-center gap-2 text-sm font-bold text-primary bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition-colors"
              >
                View rewards
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
};

export default LeaderboardPage;
