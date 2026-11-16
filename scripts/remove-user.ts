/**
 * Permanently removes a user and, through ON DELETE CASCADE, every row that
 * belongs to them (sessions, passkeys, profile, goals, measurements, …).
 *
 *   pnpm tsx scripts/remove-user.ts --email someone@example.com --yes
 *
 * Used to clean up temporary verification accounts. For the owner's own data
 * the in-app "Delete all my data" action is the supported path.
 */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });
loadEnv();

async function main() {
  const args = process.argv.slice(2);
  const emailIndex = args.indexOf("--email");
  const email = emailIndex >= 0 ? args[emailIndex + 1] : undefined;
  if (!email) throw new Error("Usage: remove-user.ts --email <email> --yes");
  if (!args.includes("--yes")) throw new Error("Refusing without --yes");

  const [{ getDb }, schema, { eq }] = await Promise.all([
    import("../src/lib/db/client"),
    import("../src/lib/db/schema"),
    import("drizzle-orm"),
  ]);

  const deleted = await getDb().delete(schema.user).where(eq(schema.user.email, email)).returning({ id: schema.user.id });
  if (deleted.length === 0) {
    console.log(`No user with email ${email}.`);
    return;
  }
  console.log(`Removed user ${deleted[0]?.id} (${email}) and all dependent rows.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
