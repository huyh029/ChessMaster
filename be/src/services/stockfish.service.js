import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import readline from "readline";

const DEFAULT_ENGINE_PATH =
  process.env.STOCKFISH_PATH ||
  path.resolve(process.cwd(), "..", "stockfish.exe");

const ensureEnginePath = () => {
  const enginePath = DEFAULT_ENGINE_PATH;
  if (!enginePath) throw new Error("Thiếu STOCKFISH_PATH");
  if (!fs.existsSync(enginePath)) {
    throw new Error(`Không tìm thấy engine Stockfish tại: ${enginePath}`);
  }
  return enginePath;
};

const off = (reader, event, handler) => {
  if (typeof reader.off === "function") reader.off(event, handler);
  else reader.removeListener(event, handler);
};

const waitForLine = (reader, matcher, timeoutMs = 4000) =>
  new Promise((resolve, reject) => {
    let timer;
    const onLine = (line) => {
      if (matcher(line)) {
        cleanup();
        resolve(line);
      }
    };
    const onTimeout = () => {
      cleanup();
      reject(new Error("Hết thời gian chờ engine phản hồi"));
    };
    const cleanup = () => {
      off(reader, "line", onLine);
      off(reader, "close", onTimeout);
      clearTimeout(timer);
    };
    reader.on("line", onLine);
    reader.on("close", onTimeout);
    timer = setTimeout(onTimeout, timeoutMs);
  });

/**
 * WAIT BESTMOVE — KHÔNG đóng reader
 */
const waitForBestmove = (reader, timeoutMs = 3000) =>
  new Promise((resolve, reject) => {
    let timer;
    const onLine = (line) => {
      if (line.startsWith("bestmove")) {
        cleanup();
        resolve(line);
      }
    };
    const onTimeout = () => {
      cleanup();
      reject(new Error("Timeout đợi bestmove"));
    };
    const cleanup = () => {
      off(reader, "line", onLine);
      clearTimeout(timer);
    };
    reader.on("line", onLine);
    timer = setTimeout(onTimeout, timeoutMs);
  });

export class StockfishService {
  /**
   * LẤY BESTMOVE
   */
  static async getBestMove({ fen, skillLevel = 10, depth = 14, movetime, multiPv = 1 }) {
    if (!fen || typeof fen !== "string")
      throw new Error("Thiếu FEN hiện tại");

    const trimmedFen = fen.trim();
    if (trimmedFen.split(/\s+/).length < 4)
      throw new Error("FEN không hợp lệ");

    const enginePath = ensureEnginePath();
    const engine = spawn(enginePath, [], { stdio: ["pipe", "pipe", "inherit"] });
    const reader = readline.createInterface({ input: engine.stdout });
    const send = (cmd) => engine.stdin.write(`${cmd}\n`);

    try {
      send("uci");
      await waitForLine(reader, (line) => line.trim() === "uciok", 2000);

      const normalizedSkill = Number.isInteger(skillLevel)
        ? Math.max(0, Math.min(20, skillLevel))
        : 10;

      send(`setoption name Skill Level value ${normalizedSkill}`);
      send(`setoption name MultiPV value ${Math.max(1, multiPv || 1)}`);

      send("isready");
      await waitForLine(reader, (line) => line.trim() === "readyok", 2000);

      send(`position fen ${trimmedFen}`);

      const goArgs = movetime
        ? `movetime ${Math.max(100, parseInt(movetime, 10) || 1000)}`
        : `depth ${Math.max(6, parseInt(depth, 10) || 14)}`;

      send(`go ${goArgs}`);

      // DÙNG BESTMOVE KHÔNG CLOSE READER
      const bestLine = await waitForBestmove(reader, 8000);
      const parts = bestLine.split(/\s+/);
      const bestmove = parts[1] || null;
      const ponder = parts[3] || null;

      return { bestmove, ponder, enginePath };
    } finally {
      reader.close();
      engine.kill();
    }
  }

  /**
   * ĐÁNH GIÁ SCORE VÀ BESTMOVE
   */
  static async evaluateFEN({ fen, depth = 12, movetime }) {
    if (!fen || typeof fen !== "string")
      throw new Error("Thiếu FEN hiện tại");

    const enginePath = ensureEnginePath();
    const engine = spawn(enginePath, [], { stdio: ["pipe", "pipe", "inherit"] });
    const reader = readline.createInterface({ input: engine.stdout });
    const send = (cmd) => engine.stdin.write(`${cmd}\n`);

    let latestScore = { type: "cp", value: 0, bound: null };
    let bestmove = null;

    try {
      send("uci");
      await waitForLine(reader, (line) => line.trim() === "uciok", 2000);

      send("isready");
      await waitForLine(reader, (line) => line.trim() === "readyok", 2000);

      send(`position fen ${fen.trim()}`);

      const goArgs = movetime
        ? `movetime ${Math.max(100, parseInt(movetime, 10) || 1000)}`
        : `depth ${Math.max(8, parseInt(depth, 10) || 12)}`;

      // Lắng nghe INFO SCORE + BESTMOVE
      reader.on("line", (line) => {
        if (line.startsWith("info ")) {
          const match = /score\s+(cp|mate)\s+(-?\d+)(?:\s+(lowerbound|upperbound))?/i.exec(line);
          if (match) {
            latestScore = {
              type: match[1].toLowerCase(),
              value: parseInt(match[2], 10),
              bound: match[3] || null,
            };
          }
        }
        if (line.startsWith("bestmove")) {
          const parts = line.split(/\s+/);
          bestmove = parts[1] || null;
        }
      });

      send(`go ${goArgs}`);

      // Đợi bestmove mà KHÔNG làm close reader
      await waitForBestmove(reader, 8000);

      // Cho engine đẩy nốt score
      await new Promise((res) => setTimeout(res, 100));

      return { enginePath, bestmove, score: latestScore };
    } finally {
      reader.close();
      engine.kill();
    }
  }
}

export default StockfishService;
