// Database backup: copies every collection to JSON files on this computer.
// Read-only: it never changes or deletes anything in the database.
//
// Run from the project folder:   npm run backup
// Output:                        backups/2026-12-26_14-30/<collection>.json
//
// Restore (if ever needed):      npm run restore -- backups/2026-12-26_14-30
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]); // same as the app: avoids mongodb+srv lookup failures on some networks

const KEEP = 30; // keep the 30 most recent backups, delete older ones

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set in .env");
  process.exit(1);
}

const stamp = new Date()
  .toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }) // "2026-12-26 14:30:05"
  .slice(0, 16)
  .replace(" ", "_")
  .replace(":", "-");
const root = path.resolve("backups");
const dir = path.join(root, stamp);

await mongoose.connect(uri);
const db = mongoose.connection.db;
fs.mkdirSync(dir, { recursive: true });

const collections = await db.listCollections({}, { nameOnly: true }).toArray();
let total = 0;
for (const { name } of collections) {
  if (name.startsWith("system.")) continue;
  const docs = await db.collection(name).find({}).toArray();
  // EJSON keeps ObjectIds and Dates exact, so a restore gives back the same data
  const text = mongoose.mongo.BSON.EJSON.stringify(docs, null, 2, { relaxed: false });
  fs.writeFileSync(path.join(dir, `${name}.json`), text);
  console.log(`  ${name.padEnd(14)} ${docs.length} records`);
  total += docs.length;
}
await mongoose.disconnect();
console.log(`Backup done: ${total} records -> ${dir}`);

// remove old backups beyond KEEP
const old = fs
  .readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}$/.test(d.name))
  .map((d) => d.name)
  .sort()
  .reverse()
  .slice(KEEP);
for (const name of old) {
  fs.rmSync(path.join(root, name), { recursive: true, force: true });
  console.log(`  removed old backup ${name}`);
}
