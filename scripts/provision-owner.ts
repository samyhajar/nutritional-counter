/**
 * One-time owner provisioning.
 *
 *   pnpm owner:provision
 *
 * Reads DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET from .env.local,
 * prompts for the owner's email, name and password on the terminal (nothing is
 * read from files or arguments), creates the single user and prints its id so
 * it can be placed into OWNER_USER_ID. Refuses to run if a user already exists.
 */
import { config as loadEnv } from "dotenv";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

loadEnv({ path: ".env.local" });
loadEnv();

async function main() {
  const [{ createAuth }, { getDb }, schema, { count }] = await Promise.all([
    import("../src/lib/auth/create-auth"),
    import("../src/lib/db/client"),
    import("../src/lib/db/schema"),
    import("drizzle-orm"),
  ]);

  const db = getDb();
  const [{ users }] = await db.select({ users: count() }).from(schema.user);
  if (users > 0 && !process.argv.includes("--force")) {
    console.error(`A user already exists (${users}). Re-run with --force only if you really want another account.`);
    process.exit(1);
  }

  const rl = createInterface({ input: stdin, output: stdout });
  const email = (await rl.question("Owner email: ")).trim();
  const name = (await rl.question("Display name: ")).trim() || "Owner";
  const password = await askHidden(rl, "Password (min 12 chars): ");
  const confirm = await askHidden(rl, "Confirm password: ");
  rl.close();

  if (!email.includes("@")) throw new Error("Invalid email");
  if (password.length < 12) throw new Error("Password must be at least 12 characters");
  if (password !== confirm) throw new Error("Passwords do not match");

  const auth = createAuth({
    db,
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    secret: process.env.BETTER_AUTH_SECRET ?? "",
    allowSignUp: true,
  });

  const result = await auth.api.signUpEmail({ body: { email, name, password } });
  const userId = result.user.id;
  console.log("\nOwner created.");
  console.log(`OWNER_USER_ID=${userId}`);
  console.log("Add this to .env.local and to the Vercel project environment, then sign in and enrol a passkey.");
}

async function askHidden(rl: ReturnType<typeof createInterface>, prompt: string): Promise<string> {
  const mutable = rl as unknown as { _writeToOutput?: (s: string) => void };
  const original = mutable._writeToOutput;
  stdout.write(prompt);
  mutable._writeToOutput = () => undefined;
  try {
    const value = await rl.question("");
    stdout.write("\n");
    return value;
  } finally {
    mutable._writeToOutput = original;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
