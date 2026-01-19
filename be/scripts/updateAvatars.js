import mongoose from "mongoose";
import Player from "../src/models/player.model.js";
import { generateRandomAvatar } from "../src/utils/avatarGenerator.js";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/chess-game";

async function updateAvatars() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB");

    // Find all players without avatar field (set to null for default avatar)
    const playersWithoutAvatarField = await Player.find({
      avatar: { $exists: false }
    });

    console.log(`Found ${playersWithoutAvatarField.length} players without avatar field`);

    // Set avatar to null for default avatar behavior
    for (const player of playersWithoutAvatarField) {
      await Player.updateOne(
        { _id: player._id },
        { $set: { avatar: null } }
      );
      console.log(`Set default avatar for ${player.name}`);
    }

    console.log("Avatar field update completed!");
    console.log("Players will now use default avatars based on their names.");
  } catch (error) {
    console.error("Error updating avatars:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

// Run the script
updateAvatars();