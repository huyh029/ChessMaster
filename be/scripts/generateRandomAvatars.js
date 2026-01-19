import mongoose from "mongoose";
import Player from "../src/models/player.model.js";
import { generateRandomAvatar } from "../src/utils/avatarGenerator.js";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/chess-game";

async function generateRandomAvatars() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB");

    // Find all players with null avatar (using default)
    const playersWithDefaultAvatar = await Player.find({
      $or: [
        { avatar: null },
        { avatar: "" }
      ]
    });

    console.log(`Found ${playersWithDefaultAvatar.length} players using default avatar`);

    if (playersWithDefaultAvatar.length === 0) {
      console.log("No players found with default avatars.");
      return;
    }

    console.log("Do you want to generate random avatars for these players? (y/N)");
    
    // In a real scenario, you might want to use readline for user input
    // For now, we'll just generate for all
    console.log("Generating random avatars for all players with default avatars...");

    // Update each player with a random avatar
    for (const player of playersWithDefaultAvatar) {
      const avatar = generateRandomAvatar(player._id.toString(), player.name);
      await Player.updateOne(
        { _id: player._id },
        { $set: { avatar } }
      );
      console.log(`Generated random avatar for ${player.name}: ${avatar}`);
    }

    console.log("Random avatar generation completed!");
  } catch (error) {
    console.error("Error generating random avatars:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

// Run the script
generateRandomAvatars();