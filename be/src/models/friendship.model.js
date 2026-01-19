import mongoose from "mongoose";

const friendshipSchema = new mongoose.Schema({
  requesterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Player",
    required: true
  },
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Player", 
    required: true
  },
  status: {
    type: String,
    required: true,
    enum: ["pending", "accepted", "declined", "blocked"],
    default: "pending"
  },
  requestMessage: {
    type: String,
    maxlength: 500,
    default: ""
  }
}, {
  timestamps: true
});

// Ensure unique friendship pairs (prevent duplicate requests)
friendshipSchema.index({ requesterId: 1, recipientId: 1 }, { unique: true });

// Index for efficient queries
friendshipSchema.index({ recipientId: 1, status: 1 });
friendshipSchema.index({ requesterId: 1, status: 1 });

const Friendship = mongoose.model("Friendship", friendshipSchema);

export default Friendship;