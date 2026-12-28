// Makes a user an admin (or a normal user) from the command line.
// Useful for the very first admin, or if no admin can log in any more.
//
// Run from the project folder:   npm run set-role -- <username or email> admin
//                                npm run set-role -- <username or email> user
import "dotenv/config";
import mongoose from "mongoose";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]); // same as the app: avoids mongodb+srv lookup failures on some networks

const [who, role] = process.argv.slice(2);
if (!who || !["admin", "user"].includes(role)) {
  console.error("Usage: npm run set-role -- <username or email> <admin|user>");
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set in .env");
  process.exit(1);
}

await mongoose.connect(uri);
const users = mongoose.connection.db.collection("users");
const key = who.trim().toLowerCase();
const user = await users.findOne({ $or: [{ username: key }, { email: key }] });

if (!user) {
  console.error(`No user with username or email "${who}"`);
} else {
  await users.updateOne({ _id: user._id }, { $set: { role } });
  console.log(`${user.username} is now ${role === "admin" ? "an admin" : "a user"}`);
}

const admins = await users.find({ role: "admin" }, { projection: { username: 1 } }).toArray();
console.log(`Admins: ${admins.map((u) => u.username).join(", ") || "none"}`);

await mongoose.disconnect();
process.exitCode = user ? 0 : 1;
