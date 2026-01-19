import { generateRandomAvatar, generateAvatarOptions } from "../src/utils/avatarGenerator.js";

console.log("Testing Avatar Generator...\n");

// Test single avatar generation
console.log("1. Single Avatar Generation:");
const testUserId = "507f1f77bcf86cd799439011";
const testUserName = "TestUser";

const avatar1 = generateRandomAvatar(testUserId, testUserName);
console.log(`Avatar for ${testUserName}: ${avatar1}\n`);

// Test multiple avatar options
console.log("2. Multiple Avatar Options:");
const avatarOptions = generateAvatarOptions(testUserId, testUserName, 6);
avatarOptions.forEach((option, index) => {
  console.log(`Option ${index + 1} (${option.service}): ${option.url}`);
});

console.log("\n3. Different users get different avatars:");
const users = [
  { id: "507f1f77bcf86cd799439012", name: "Alice" },
  { id: "507f1f77bcf86cd799439013", name: "Bob" },
  { id: "507f1f77bcf86cd799439014", name: "Charlie" }
];

users.forEach(user => {
  const avatar = generateRandomAvatar(user.id, user.name);
  console.log(`${user.name}: ${avatar}`);
});

console.log("\nAvatar generation test completed!");