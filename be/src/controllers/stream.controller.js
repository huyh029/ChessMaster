import mongoose from "mongoose";
import { getIO } from "../socket/index.js";

// In-memory stream store (demo). Replace with DB model when ready.
const streams = new Map(); // id -> stream

const buildPublicStream = (s) => ({
  id: s.id,
  title: s.title,
  hostId: s.hostId,
  hostName: s.hostName,
  createdAt: s.createdAt,
  status: s.status,
});

export class StreamController {
  static list(req, res) {
    const list = Array.from(streams.values()).map(buildPublicStream);
    return res.json({ success: true, streams: list });
  }

  static start(req, res) {
    const user = req.user;
    if (!user?.id) {
      return res.status(401).json({ success: false, message: "Cần đăng nhập để phát stream" });
    }
    const title = (req.body?.title || "").trim() || "Chess Stream";
    // One stream per host: stop previous
    for (const [id, stream] of streams.entries()) {
      if (stream.hostId === user.id) {
        streams.delete(id);
      }
    }
    const id = new mongoose.Types.ObjectId().toString();
    const stream = {
      id,
      title,
      hostId: user.id,
      hostName: user.name || user.email || "Unknown",
      createdAt: new Date().toISOString(),
      status: "live",
    };
    streams.set(id, stream);
    try {
      const io = getIO();
      io.emit("stream:upsert", buildPublicStream(stream));
    } catch (err) {
      console.warn("stream upsert emit failed", err?.message);
    }
    return res.status(201).json({ success: true, stream: buildPublicStream(stream) });
  }

  static stop(req, res) {
    const user = req.user;
    if (!user?.id) {
      return res.status(401).json({ success: false, message: "Cần đăng nhập để dừng stream" });
    }
    const idsToRemove = [];
    for (const [id, stream] of streams.entries()) {
      if (stream.hostId === user.id) idsToRemove.push(id);
    }
    idsToRemove.forEach((id) => streams.delete(id));
    try {
      const io = getIO();
      idsToRemove.forEach((id) => io.emit("stream:remove", { id }));
    } catch (err) {
      console.warn("stream remove emit failed", err?.message);
    }
    return res.json({ success: true, removed: idsToRemove });
  }
}

export default StreamController;
