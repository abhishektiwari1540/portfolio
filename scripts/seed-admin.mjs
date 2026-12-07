import { randomBytes } from "node:crypto";
import { hashPassword } from "../src/lib/adminAuth.js";
import { closePool, getDbPool } from "../src/lib/db.js";
import { loadLocalEnvFiles } from "./_env.mjs";

async function main() {
  loadLocalEnvFiles();

  const username = (process.env.ADMIN_SEED_USERNAME || "abhishek").trim();
  const forceReset = process.argv.includes("--force");
  let initialPassword = process.env.ADMIN_SEED_PASSWORD || "";
  let generated = false;

  if (!initialPassword) {
    initialPassword = `Abhi#${randomBytes(9).toString("base64url")}9`;
    generated = true;
  }

  const passwordHash = hashPassword(initialPassword);
  const pool = getDbPool({ preferDirect: Boolean(process.env.DIRECT_URL) });

  try {
    const existing = await pool.query(
      "SELECT id, username, must_change_password FROM admin_users WHERE username = $1",
      [username],
    );

    if (existing.rows.length > 0 && !forceReset) {
      console.log(
        `Admin user "${username}" already exists (must_change_password=${existing.rows[0].must_change_password}). Pass --force to rotate back to a new forced initial password.`,
      );
      return;
    }

    await pool.query(
      `INSERT INTO admin_users (username, password_hash, must_change_password, updated_at)
       VALUES ($1, $2, TRUE, NOW())
       ON CONFLICT (username) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         must_change_password = TRUE,
         updated_at = NOW()`,
      [username, passwordHash],
    );

    console.log(
      `Seeded admin user "${username}" with must_change_password=TRUE.`,
    );
    if (generated) {
      console.log(
        `Generated one-time initial password (save securely — will not be shown again): ${initialPassword}`,
      );
    } else {
      console.log(
        "Used ADMIN_SEED_PASSWORD from environment. Mandatory rotation will trigger on first /admin login.",
      );
    }
  } finally {
    await pool.end();
    await closePool();
  }
}

main().catch((err) => {
  console.error("Admin seeder failed:", err.message);
  process.exit(1);
});
