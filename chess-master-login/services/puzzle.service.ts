const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000/api").replace(
  /\/$/,
  ""
);

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  console.log('🔍 Making request to:', `${API_BASE_URL}${path}`);
  
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(options.headers ?? {}),
    },
  });

  console.log('📡 Response status:', response.status);
  console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));

  let body: any;
  try {
    body = await response.json();
    console.log('📦 Response body:', body);
  } catch (err) {
    console.error('❌ Failed to parse JSON:', err);
    throw new Error("Server response is not valid JSON");
  }

  if (!response.ok || body?.success === false) {
    console.error('❌ Request failed:', body?.message || "Request failed");
    throw new Error(body?.message || "Request failed");
  }

  return body as T;
}

export interface Puzzle {
  _id: string;
  puzzleId: string;
  fen: string;
  moves: string;
  rating: number;
  ratingDeviation: number;
  popularity: number;
  nbPlays: number;
  themes: string;
  gameUrl: string;
  openingTags: string | null;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  userProgress?: UserPuzzleProgress | null;
}

export interface UserPuzzleProgress {
  _id: string;
  userId: string;
  puzzleId: string;
  status: 'unsolved' | 'solved' | 'failed';
  attempts: number;
  bestTime: number | null;
  lastAttempt: string;
  hintsUsed: number;
}

export interface PuzzleResponse {
  success: boolean;
  data: {
    puzzles: Puzzle[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export interface UserStats {
  totalAttempts: number;
  totalSolved: number;
  totalFailed: number;
  averageTime: number;
  totalHintsUsed: number;
  successRate: string;
}

export interface LeaderboardEntry {
  rank: number;
  user: {
    _id: string;
    username: string;
    avatar: string;
  };
  time: number;
  attempts: number;
  hintsUsed: number;
}

class PuzzleService {
  // Get puzzles with filtering and pagination
  async getPuzzles(options: {
    limit?: number;
    page?: number;
    difficulty?: string;
    minRating?: number;
    maxRating?: number;
    themes?: string;
  } = {}): Promise<PuzzleResponse> {
    const params = new URLSearchParams();
    
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.page) params.append('page', options.page.toString());
    if (options.difficulty) params.append('difficulty', options.difficulty);
    if (options.minRating) params.append('minRating', options.minRating.toString());
    if (options.maxRating) params.append('maxRating', options.maxRating.toString());
    if (options.themes) params.append('themes', options.themes);

    console.log('🧩 Getting puzzles with options:', options);
    const result = await request<any>(`/puzzles/puzzles?${params}`, {
      method: "GET",
    });
    
    console.log('🧩 Puzzle service result:', result);
    return result;
  }

  // Get specific puzzle by ID
  async getPuzzleById(puzzleId: string): Promise<{ success: boolean; data: Puzzle }> {
    console.log('🧩 Getting puzzle by ID:', puzzleId);
    const result = await request<any>(`/puzzles/puzzle/${puzzleId}`, {
      method: "GET",
    });
    console.log('🧩 Puzzle by ID result:', result);
    return result;
  }

  // Get daily puzzle
  async getDailyPuzzle(): Promise<{ success: boolean; data: Puzzle }> {
    console.log('🧩 Getting daily puzzle...');
    const result = await request<any>('/puzzles/daily', {
      method: "GET",
    });
    console.log('🧩 Daily puzzle result:', result);
    return result;
  }

  // Update user puzzle progress (requires auth)
  async updateProgress(puzzleId: string, progressData: {
    status: 'solved' | 'failed';
    timeSpent?: number;
    hintsUsed?: number;
  }, token?: string | null): Promise<{ success: boolean; data: UserPuzzleProgress }> {
    return request<{ success: boolean; data: UserPuzzleProgress }>(`/puzzles/puzzle/${puzzleId}/progress`, {
      method: "POST",
      body: JSON.stringify(progressData),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  // Get user puzzle statistics (requires auth)
  async getUserStats(token?: string | null): Promise<{ success: boolean; data: UserStats }> {
    return request<{ success: boolean; data: UserStats }>('/puzzles/stats', {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  }

  // Get puzzle leaderboard
  async getLeaderboard(puzzleId: string, limit: number = 10): Promise<{ success: boolean; data: LeaderboardEntry[] }> {
    return request<{ success: boolean; data: LeaderboardEntry[] }>(`/puzzles/leaderboard/${puzzleId}?limit=${limit}`, {
      method: "GET",
    });
  }

  // Get engine move for puzzle (public endpoint)
  async getEngineMove(fen: string, skillLevel: number = 10): Promise<{ bestmove: string }> {
    console.log('🤖 Getting engine move for puzzle...');
    const result = await request<{ bestmove: string }>('/engine/puzzle-move', {
      method: "POST",
      body: JSON.stringify({
        fen,
        skillLevel,
        depth: Math.min(8 + Math.floor(skillLevel / 3), 15),
        movetime: 1000
      }),
    });
    console.log('🤖 Engine move result:', result);
    return result;
  }

  // Helper method to convert API puzzle to frontend format
  convertToFrontendPuzzle(apiPuzzle: Puzzle) {
    return {
      id: apiPuzzle._id,
      puzzleId: apiPuzzle.puzzleId,
      title: this.generateTitle(apiPuzzle.themes, apiPuzzle.difficulty),
      difficulty: apiPuzzle.difficulty,
      description: this.generateDescription(apiPuzzle.themes, apiPuzzle.moves),
      startFen: apiPuzzle.fen,
      solution: apiPuzzle.moves,
      hintSquare: this.getHintSquare(apiPuzzle.moves),
      rating: apiPuzzle.rating,
      themes: apiPuzzle.themes,
      userProgress: apiPuzzle.userProgress,
      image: this.generatePuzzleImage(apiPuzzle.puzzleId) // Generate placeholder image
    };
  }

  // Generate puzzle title based on themes
  private generateTitle(themes: string, difficulty: string): string {
    const themeList = themes.toLowerCase().split(' ');
    
    if (themeList.includes('mate')) {
      if (themeList.includes('matein1')) return 'Mate in One';
      if (themeList.includes('matein2')) return 'Mate in Two';
      if (themeList.includes('matein3')) return 'Mate in Three';
      return 'Checkmate Puzzle';
    }
    
    if (themeList.includes('fork')) return 'Fork Attack';
    if (themeList.includes('pin')) return 'Pin Tactic';
    if (themeList.includes('skewer')) return 'Skewer Move';
    if (themeList.includes('sacrifice')) return 'Sacrifice Play';
    if (themeList.includes('endgame')) return 'Endgame Study';
    if (themeList.includes('opening')) return 'Opening Trap';
    if (themeList.includes('middlegame')) return 'Middlegame Tactic';
    
    return `${difficulty} Puzzle`;
  }

  // Generate puzzle description
  private generateDescription(themes: string, moves: string): string {
    const themeList = themes.toLowerCase().split(' ');
    const moveCount = moves.split(' ').length;
    
    if (themeList.includes('mate')) {
      return `Find the checkmate sequence. White to move and mate.`;
    }
    
    if (themeList.includes('fork')) {
      return `Use a fork to win material. Look for a move that attacks multiple pieces.`;
    }
    
    if (themeList.includes('pin')) {
      return `Pin the opponent's piece to win material or gain advantage.`;
    }
    
    if (themeList.includes('sacrifice')) {
      return `Make a sacrifice to gain a winning advantage.`;
    }
    
    return `Find the best move for White. Solution in ${Math.ceil(moveCount / 2)} moves.`;
  }

  // Get hint square from first move
  private getHintSquare(moves: string): string {
    const moveList = moves.split(' ');
    if (moveList.length > 0) {
      const firstMove = moveList[0];
      // Extract 'from' square from move notation (e.g., "e2e4" -> "e2")
      if (firstMove.length >= 4) {
        return firstMove.substring(0, 2);
      }
    }
    return 'e2'; // Default hint square
  }

  // Generate placeholder image URL
  private generatePuzzleImage(puzzleId: string): string {
    // Use a chess board generator or placeholder service
    const seed = puzzleId.charCodeAt(0) % 5; // Simple seed based on puzzle ID
    const images = [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCLlRaCaKhPf_MvWYYiHzyTyLRv2l9sRCw8yTbeIIeWHH5oVhu5KuRcWBqmGQ4O5y6MMQPi3S_uZUCpheiabffWVgnw4uhVIN0VOFczlagGGW3_LxyXFbGN_IWzGkyuPJ6Ps6hHWmlRlLskVs_2jsRJo83doa2NmfdFXNZQqBxvE2orTfRp7jWODfUkQjxZ6AtNO9xYyLANjJ9b9cgG96nA6uKv2rkbnMiRF8lmSRwshDnP_t7e5sTpe3h_VmXaxs76x7mkD0Ua4y3N",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDTr9Fbhe_dvJyayrR9DGn5ovLblrAJ-3aWtfzMLgLJgzVcJsIDRQLrG1ObeVw0iPIB144xym1usUJL0DSYgScjPFZi_TuZUVexq98j-61R2tw9AVsTWd1uqMpyeWPnczRFjoZKmMDf40rUUE98SRPUJQH0a3GbM5JbuysAwZLFicCDqjrasVmOhdy-kPb3Zz8pI8dQuU8OQ9qtC_emquJ2E7hgQcmuwpy3Gs8UjhvyFEhNlUN8fxyh2Df6GAoKoj_u-ExNVM-aAltk",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAFhyFBlIBnxd04G6ye_YEAQOuKgUm09zatFrcxdiv5QaDpyag8vrGAXGJcKG5nDYzkd3TK7TCZdsnlGIfgjzj3D5zmcENbrZZQ1U3hpNpWbD1RAu4mJWFmGFLGxvg3iC6t9T9CemUBMTLsPS06gJ_l8X1z-N4_aZZ_L4U7UA3OGxM3tg8WgfjQaTKIC4RaZemranf4IlLxavksOiAITG4U4CXcd246h9w8Ke1LzoP7ge3efTDJ3HIA88U5BOu-B2wJn3fQyT-nh5gJ",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCYTFqsCzd_4TtM-p6pZn14rFHe2CDjmSgTusnX63Agu8NpHc8LHJ8GgzBEuThbGwoyIX-R5WrAbDuOde5odBnL0OQValQNAryEt7NOcF1pg_kIfgR1jJBjEvVIEeP9LjhfRAKyaCtTgU-4hOIusxs3Z8M0UyQIQbA5gLnz6p1AWujDPNWv5pWNLc6grhHmfZMJgoygpVkMkb1A4fZAMEV8KzUZ85rCKK9XP6SGcbaMd-ed12-VRg-ukJ_AmCSuAbePVTIqtVppKxUV",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDIQMRNZkbfp8K9oPrcatc-e49nHJtbTUULbR7a3vTaa5pL2frVN6qzR4lXeoKqTm7tA2jDDQhWCR2QnFI0_1JXfQbPDBM72rL02WQtEq3u_ho2vpjqynNMsXxgt9Xe2UnWCPZPLe3lp-UBuP66rP7bSWPvp4GVIfDvbHn5NeVFXwpxfduHCCYjepSVXmG7XocKZWd3LOfg4M33G40vC2AIcQseuATrh8z3UyKTZFcJebIpruF00aLKHvjiS_gMcSKcxy3t_QjXPRg9"
    ];
    return images[seed];
  }
}

export default new PuzzleService();