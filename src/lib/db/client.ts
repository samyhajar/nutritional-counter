import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

import { requireEnv } from "@/lib/env";
import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;

let instance: Db | undefined;

/**
 * Neon HTTP driver: one stateless request per query, lowest latency on Vercel.
 * It has no interactive transactions; use `db.batch([...])` for atomic
 * multi-statement writes (executed as a single Neon transaction).
 */
export function getDb(): Db {
  if (!instance) {
    const sql = neon(requireEnv("DATABASE_URL"));
    instance = drizzle(sql, { schema });
  }
  return instance;
}
