import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** Load key=value entries from .env.local and .env without overriding existing process.env vars. */
export function loadLocalEnvFiles(rootDir = process.cwd()) {
  for (const filename of [".env.local", ".env"]) {
    const abs = path.resolve(rootDir, filename);
    if (!existsSync(abs)) continue;
    const content = readFileSync(abs, "utf-8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}
