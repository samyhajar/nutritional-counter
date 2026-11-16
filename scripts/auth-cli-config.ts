// Config consumed by the Better Auth CLI (`pnpm auth:schema`) to generate the
// Drizzle schema for the auth tables. It never connects to a database.
import "./_placeholder-env";

import { createAuth } from "../src/lib/auth/create-auth";
import { getDb } from "../src/lib/db/client";

export const auth = createAuth({
  db: getDb(),
  baseURL: process.env.BETTER_AUTH_URL!,
  secret: process.env.BETTER_AUTH_SECRET!,
});
