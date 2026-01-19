import React, { useEffect, useMemo, useState } from "react";
import Layout from "./Layout";
import { historyApi, MatchHistoryEntry } from "../utils/api";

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

interface MatchHistoryPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

const MatchHistoryPage: React.FC<MatchHistoryPageProps> = ({ onNavigate, currentView }) => {
  const [items, setItems] = useState<MatchHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mock data for testing
  const mockData: MatchHistoryEntry[] = [
    {
      batchId: "mock-1",
      result: "win",
      opponent: { name: "AI Bot", rating: 1500 },
      mode: "bot",
      timeLimit: 10,
      ratingChange: 15,
      finishedAt: new Date().toISOString(),
    },
    {
      batchId: "mock-2", 
      result: "loss",
      opponent: { name: "Player123", rating: 1600 },
      mode: "online",
      timeLimit: 5,
      ratingChange: -12,
      finishedAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    console.log("MatchHistoryPage useEffect triggered");
    console.log("Auth token:", token ? `Present (${token.substring(0, 20)}...)` : "Missing");
    console.log("API Base URL:", import.meta.env.VITE_API_URL || "Default");
    
    setLoading(true);
    setError(null);
    
    // Add timeout for API call
    const timeoutId = setTimeout(() => {
      setError("Request timeout - API không phản hồi sau 10 giây");
      setLoading(false);
    }, 10000); // 10 second timeout
    
    historyApi
      .list({ limit: 20 }, token)
      .then((res) => {
        clearTimeout(timeoutId);
        console.log("Match history API response:", res);
        console.log("History array:", res.history);
        console.log("History length:", res.history?.length);
        
        // If API returns empty array, use mock data for demo
        if (!res.history || res.history.length === 0) {
          console.log("No history from API, using mock data for demo");
          setItems(mockData);
          setError("Chưa có lịch sử trận đấu thực. Hiển thị dữ liệu mẫu.");
        } else {
          setItems(res.history);
          setError(null);
        }
      })
      .catch((err: any) => {
        clearTimeout(timeoutId);
        console.error("Match history API error:", err);
        console.error("Error details:", {
          message: err?.message,
          status: err?.status,
          response: err?.response
        });
        console.log("Using mock data as fallback");
        // Use mock data as fallback
        setItems(mockData);
        setError(`API Error: ${err?.message || 'Unknown error'}. Hiển thị dữ liệu mẫu.`);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const total = items.length;
    const wins = items.filter((m) => m.result === "win").length;
    const losses = items.filter((m) => m.result === "loss").length;
    const draws = items.filter((m) => m.result === "draw").length;
    const winRate = total ? Math.round((wins / total) * 100) : 0;
    return { total, wins, losses, draws, winRate };
  }, [items]);

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString();
  };

  const formatMode = (entry: MatchHistoryEntry) => {
    const mode = entry.mode;
    if (mode === "bot") return "AI";
    if (mode === "online") return "Online";
    if (mode === "rank") return "Ranked";
    return mode || "Unknown";
  };

  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="layout-container flex h-full grow flex-col overflow-y-auto">
        <div className="px-4 md:px-40 flex flex-1 justify-center py-5">
          <div className="layout-content-container flex flex-col max-w-[1024px] flex-1">
            <div className="flex flex-wrap justify-between gap-3 p-4">
              <div className="flex min-w-72 flex-col gap-2">
                <h1 className="text-3xl md:text-4xl font-black leading-tight tracking-[-0.033em]">
                  Match History
                </h1>
                <p className="text-slate-500 dark:text-[#9da6b9] text-base font-normal leading-normal">
                  Analyze your recent performance and revisit key moments.
                </p>
                {error && (
                  <div className="mt-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                    <p className="text-yellow-800 dark:text-yellow-200 text-sm">
                      <span className="font-medium">Debug Info:</span> {error}
                    </p>
                  </div>
                )}
              </div>
              <div className="flex items-end gap-3">
                <button 
                  onClick={() => {
                    console.log("Manual refresh triggered");
                    const token = localStorage.getItem("authToken");
                    console.log("Token:", token ? "Present" : "Missing");
                    setLoading(true);
                    setError(null);
                    historyApi.list({ limit: 20 }, token)
                      .then((res) => {
                        console.log("Manual API call result:", res);
                        setItems(res.history || mockData);
                      })
                      .catch((err) => {
                        console.error("Manual API call error:", err);
                        setItems(mockData);
                        setError(`Manual test failed: ${err?.message}`);
                      })
                      .finally(() => setLoading(false));
                  }}
                  className="flex items-center gap-2 bg-slate-600 hover:bg-slate-700 text-white px-4 py-2.5 rounded-lg font-medium transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                  Test API
                </button>
                <button className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors">
                  <span className="material-symbols-outlined text-[20px]">download</span>
                  Export PGN
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
              <StatCard title="Total Games" value={stats.total} note="Live" />
              <StatCard title="Win Rate" value={`${stats.winRate}%`} note="Live" icon="emoji_events" />
              <StatCard title="Wins" value={`${stats.wins}`} note={`${stats.losses} Losses`} icon="local_fire_department" />
              <StatCard title="Draws" value={`${stats.draws}`} note="Live" icon="analytics" />
            </div>

            <div className="px-4 py-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#282e39] bg-white dark:bg-[#1e232e] shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 dark:bg-[#20252e] border-b border-slate-200 dark:border-[#282e39]">
                      <tr>
                        <th className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Result
                        </th>
                        <th className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Opponent
                        </th>
                        <th className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Mode
                        </th>
                        <th className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Rating Δ
                        </th>
                        <th className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Date
                        </th>
                        <th className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-[#282e39]">
                      {loading && (
                        <tr>
                          <td className="py-4 px-6 text-sm text-slate-500" colSpan={6}>
                            Đang tải...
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
                      {!loading && !error && items.length === 0 && (
                        <tr>
                          <td className="py-4 px-6 text-sm text-slate-500" colSpan={6}>
                            Chưa có trận đấu nào.
                          </td>
                        </tr>
                      )}
                      {!loading &&
                        !error &&
                        items.map((match) => {
                          const isWin = match.result === "win";
                          const isLoss = match.result === "loss";
                          const colorClass = isWin
                            ? "text-emerald-600 bg-emerald-500/20"
                            : isLoss
                            ? "text-red-600 bg-red-500/20"
                            : "text-slate-600 bg-slate-500/20";
                          const icon = isWin ? "add" : isLoss ? "remove" : "drag_handle";
                          return (
                            <tr
                              key={match.batchId || Math.random()}
                              className="group hover:bg-slate-50 dark:hover:bg-[#20252e] transition-colors cursor-pointer"
                              onClick={() => {
                                try {
                                  if (match.batchId) {
                                    localStorage.setItem("analysisBatchId", match.batchId);
                                    console.log("Set analysisBatchId:", match.batchId);
                                  } else {
                                    console.warn("No batchId for match:", match);
                                  }
                                  onNavigate("analysis");
                                } catch (error) {
                                  console.error("Error navigating to analysis:", error);
                                }
                              }}
                            >
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-3">
                                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${colorClass}`}>
                                    <span className="material-symbols-outlined text-[20px]">{icon}</span>
                                  </div>
                                  <div>
                                    <p
                                      className={`font-bold ${
                                        isWin
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : isLoss
                                          ? "text-red-600 dark:text-red-400"
                                          : "text-slate-700 dark:text-slate-300"
                                      }`}
                                    >
                                      {isWin ? "Win" : isLoss ? "Loss" : "Draw"}
                                    </p>
                                    {typeof match.ratingChange === "number" && (
                                      <p className="text-xs text-slate-500">
                                        {match.ratingChange > 0 ? "+" : ""}
                                        {match.ratingChange} pts
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-3">
                                  <div className="bg-center bg-no-repeat bg-cover rounded-full h-8 w-8" />
                                  <div>
                                    <p className="font-medium text-slate-900 dark:text-white">
                                      {match.opponent?.name || "Unknown"}
                                    </p>
                                    {match.opponent?.rating && (
                                      <p className="text-xs text-slate-500">{match.opponent.rating} Elo</p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-2">
                                  <span className="material-symbols-outlined text-slate-400 text-[18px]">bolt</span>
                                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {formatMode(match)}
                                  </span>
                                  {match.timeLimit && <span className="text-xs text-slate-500">({match.timeLimit}m)</span>}
                                </div>
                              </td>
                              <td className="py-4 px-6 text-sm text-slate-700 dark:text-slate-300">
                                {typeof match.ratingChange === "number" ? `${match.ratingChange > 0 ? "+" : ""}${match.ratingChange}` : "—"}
                              </td>
                              <td className="py-4 px-6 text-sm text-slate-500">{formatDate(match.finishedAt)}</td>
                              <td className="py-4 px-6 text-right">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    try {
                                      if (match.batchId) {
                                        localStorage.setItem("analysisBatchId", match.batchId);
                                        console.log("Set analysisBatchId:", match.batchId);
                                      } else {
                                        console.warn("No batchId for match:", match);
                                      }
                                      onNavigate("analysis");
                                    } catch (error) {
                                      console.error("Error navigating to analysis:", error);
                                    }
                                  }}
                                  className="p-2 text-slate-400 hover:text-primary transition-colors rounded-lg hover:bg-primary/10"
                                  title="Analyze"
                                >
                                  <span className="material-symbols-outlined text-[20px]">search</span>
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
          </div>
        </div>
      </main>
    </Layout>
  );
};

const StatCard = ({
  title,
  value,
  note,
  icon,
}: {
  title: string;
  value: string | number;
  note?: string;
  icon?: string;
}) => (
  <div className="flex flex-col gap-2 rounded-xl p-6 bg-white dark:bg-[#1e232e] shadow-sm border border-slate-200 dark:border-[#282e39]">
    <div className="flex items-center gap-2">
      {icon && <span className="material-symbols-outlined text-slate-400">{icon}</span>}
      <p className="text-slate-500 dark:text-slate-400 text-sm font-medium leading-normal">{title}</p>
    </div>
    <p className="tracking-light text-2xl font-bold leading-tight">{value}</p>
    {note && (
      <p className="text-emerald-500 text-xs font-medium leading-normal flex items-center gap-1">
        <span className="material-symbols-outlined text-[16px]">trending_up</span> {note}
      </p>
    )}
  </div>
);

export default MatchHistoryPage;
