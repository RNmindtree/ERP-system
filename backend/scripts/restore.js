// Restore a backup made by backup.js.
// Records that are missing in the database are put back; records that still
// exist are replaced with the backed-up version. Nothing else is deleted.
//
// Usage:  npm run restore -- backups/2026-12-26_14-30 --yes
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const folder = process.argv[2];
const confirmed = process.argv.includes("--yes");
if (!folder || !fs.existsSync(folder)) {
  console.error("Usage: npm run restore -- backups/<folder> --yes");
  process.exit(1);
}
const files = fs.readdirSync(folder).filter((f) => f.endsWith(".json"));
if (!confirmed) {
  console.log(`This will restore ${files.length} collections from ${folder} into the LIVE database.`);
  console.log("Records in the backup will overwrite the current versions.");
  console.log("Run again with --yes to continue.");
  process.exit(0);
}

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
for (const file of files) {
  const name = path.basename(file, ".json");
  const docs = mongoose.mongo.BSON.EJSON.parse(fs.readFileSync(path.join(folder, file), "utf8"), { relaxed: false });
  if (!docs.length) continue;
  const result = await db.collection(name).bulkWrite(
    docs.map((doc) => ({ replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true } }))
  );
  console.log(`  ${name.padEnd(14)} ${docs.length} records (added ${result.upsertedCount}, updated ${result.modifiedCount})`);
}
await mongoose.disconnect();
console.log("Restore done.");
