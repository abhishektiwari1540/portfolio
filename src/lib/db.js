import pg from "pg";

const { Pool } = pg;

function resolveConnectionString(preferDirect = false) {
  if (preferDirect) {
    return (
      process.env.DIRECT_URL ||
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      ""
    );
  }
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DIRECT_URL ||
    ""
  );
}

/** Check whether a Supabase/PostgreSQL connection string is configured. */
export function isDatabaseConfigured() {
  return Boolean(resolveConnectionString());
}

/** Return a cached serverless-safe PostgreSQL connection pool. */
export function getDbPool({ preferDirect = false } = {}) {
  const connectionString = resolveConnectionString(preferDirect);
  if (!connectionString) {
    throw new Error(
      "Missing DATABASE_URL (Supabase Connection Pooler URI) environment variable.",
    );
  }

  if (globalThis.__abhishekPgPool && !preferDirect) {
    return globalThis.__abhishekPgPool;
  }

  const isLocalHost =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

  const pool = new Pool({
    connectionString,
    max: preferDirect ? 2 : 3,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocalHost ? false : { rejectUnauthorized: false },
  });

  if (!preferDirect) {
    globalThis.__abhishekPgPool = pool;
  }

  return pool;
}

/** Execute a parameterized SQL query against PostgreSQL. */
export async function query(sql, params = [], options = {}) {
  const pool = getDbPool(options);
  return pool.query(sql, params);
}

/** Close shared pool (primarily used by CLI migration/seed scripts). */
export async function closePool() {
  if (globalThis.__abhishekPgPool) {
    const pool = globalThis.__abhishekPgPool;
    globalThis.__abhishekPgPool = undefined;
    await pool.end();
  }
}
