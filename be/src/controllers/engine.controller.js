import StockfishService from "../services/stockfish.service.js";

export class EngineController {
  static async getBestMove(req, res) {
    try {
      const playerId = req.user?.id;
      if (!playerId) {
        return res
          .status(401)
          .json({ success: false, message: "Yêu cầu đăng nhập" });
      }

      const { fen, skillLevel, depth, movetime, multiPv } = req.body || {};
      const result = await StockfishService.getBestMove({
        fen,
        skillLevel,
        depth,
        movetime,
        multiPv,
      });

      return res.json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
  }

  // Public method for puzzles (no auth required)
  static async getPuzzleMove(req, res) {
    try {
      const { fen, skillLevel, depth, movetime, multiPv } = req.body || {};
      
      if (!fen) {
        return res.status(400).json({ 
          success: false, 
          message: "FEN position is required" 
        });
      }

      const result = await StockfishService.getBestMove({
        fen,
        skillLevel: skillLevel || 10, // Default medium difficulty
        depth: depth || 10,
        movetime: movetime || 1000,
        multiPv: multiPv || 1,
      });

      return res.json({ success: true, ...result });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
  }
}

export default EngineController;
