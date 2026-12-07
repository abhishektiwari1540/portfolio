import { readFileSync } from "node:fs";
import path from "node:path";
import { closePool, getDbPool } from "../src/lib/db.js";
import { loadLocalEnvFiles } from "./_env.mjs";

async function main() {
  loadLocalEnvFiles();
  const sqlPath = path.resolve(process.cwd(), "sql/001_analytics_schema.sql");
  const sql = readFileSync(sqlPath, "utf-8");

  const pool = getDbPool({ preferDirect: Boolean(process.env.DIRECT_URL) });
  try {
    await pool.query(sql);
    console.log("Migration applied successfully: sql/001_analytics_schema.sql");
  } finally {
    await pool.end();
    await closePool();
  }
}

main().catch((err) => {
  console.error("Database migration failed:", err.message);
  process.exit(1);
});
