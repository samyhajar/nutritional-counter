/**
 * Sets a new temporary password for an account and signs it out everywhere.
 * This app sends no email, so a forgotten password is reset by the person who
 * runs it, from the terminal:
 *
 *   pnpm user:reset-password --email someone@example.com
 *
 * Prints a generated passphrase once; pass it on through a channel you trust
 * and ask the person to change it under Settings › Security. To choose the
 * temporary password yourself, set NEW_PASSWORD for this one command only
 * (never put a real password in a file).
 */
import { config as loadEnv } from "dotenv";
import { randomInt } from "node:crypto";

loadEnv({ path: ".env.local" });
loadEnv();

const WORDS = [
  "apple", "basil", "beach", "bread", "cabin", "candle", "cedar", "cherry", "cloud", "coral",
  "crane", "daisy", "delta", "ember", "fable", "falcon", "ferry", "flute", "forest", "garden",
  "ginger", "glacier", "harbor", "hazel", "honey", "island", "jasper", "juniper", "kettle", "lantern",
  "lemon", "linen", "lotus", "maple", "marble", "meadow", "mint", "mosaic", "nectar", "north",
  "oak", "olive", "orbit", "otter", "pearl", "pebble", "pine", "plum", "poppy", "quartz",
  "quill", "raven", "river", "rosemary", "saffron", "sail", "sand", "silver", "spruce", "summit",
  "tide", "timber", "topaz", "tulip", "valley", "velvet", "violet", "walnut", "willow", "zephyr",
] as const;

/** Four random words and two digits: easy to read out loud, well above the 12-character minimum. */
function generatePassphrase(): string {
  const words = Array.from({ length: 4 }, () => WORDS[randomInt(WORDS.length)]);
  return `${words.join("-")}-${randomInt(10, 100)}`;
}

async function main() {
  const args = process.argv.slice(2);
  const emailIndex = args.indexOf("--email");
  const email = emailIndex >= 0 ? args[emailIndex + 1] : undefined;
  if (!email) throw new Error("Usage: reset-password.ts --email <email>");

  const password = process.env.NEW_PASSWORD ?? generatePassphrase();
  if (password.length < 12) throw new Error("NEW_PASSWORD must be at least 12 characters");

  const [{ createAuth }, { getDb }] = await Promise.all([
    import("../src/lib/auth/create-auth"),
    import("../src/lib/db/client"),
  ]);

  const auth = createAuth({
    db: getDb(),
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    secret: process.env.BETTER_AUTH_SECRET ?? "",
  });
  const ctx = await auth.$context;

  const found = await ctx.internalAdapter.findUserByEmail(email, { includeAccounts: true });
  if (!found) throw new Error(`No user with email ${email}.`);
  if (!found.accounts.some((a) => a.providerId === "credential")) {
    throw new Error(`${email} has no password account to reset.`);
  }

  const hash = await ctx.password.hash(password);
  await ctx.internalAdapter.updatePassword(found.user.id, hash);
  await ctx.internalAdapter.deleteUserSessions(found.user.id);

  console.log(`Password reset for ${email} (${found.user.id}); every session was signed out.`);
  console.log(`Temporary password: ${password}`);
  console.log("Ask them to change it under Settings › Security after signing in.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
