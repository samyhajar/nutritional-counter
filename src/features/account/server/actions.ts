"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import * as z from "zod";

import type { ActionState } from "@/features/profile/action-state";
import { firstIssueMap } from "@/features/profile/validation";
import { seedUserProgram } from "@/features/training/server/seed-user";
import { getSignUpAuth, inviteCodeMatches, isRegistrationOpen } from "@/lib/auth/sign-up";
import { todayLocal } from "@/lib/dates/local-date";
import { getDb } from "@/lib/db/client";

const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200),
  password: z.string().min(12, "Use at least 12 characters").max(256),
  inviteCode: z.string().trim().min(1, "Enter the invite code").max(200),
});

/**
 * Creates an account from the registration form. The invite code is checked
 * first, in constant time; only then is the sign-up-enabled auth instance
 * used. The new account gets its own copy of the training program and lands
 * in onboarding.
 */
export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isRegistrationOpen()) return { ok: false, message: "Registration is closed right now." };
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, errors: firstIssueMap(parsed.error) };
  const input = parsed.data;
  if (!inviteCodeMatches(input.inviteCode)) return { ok: false, errors: { inviteCode: "That invite code is not valid." } };

  let userId: string;
  try {
    const result = await getSignUpAuth().api.signUpEmail({
      body: { name: input.name, email: input.email, password: input.password },
      headers: await headers(),
    });
    userId = result.user.id;
  } catch (error) {
    if (error instanceof APIError) {
      const message = error.message.toLowerCase().includes("exist") ? "An account with this email already exists. Sign in instead." : error.message;
      return { ok: false, message };
    }
    return { ok: false, message: "Could not create the account. Please try again." };
  }

  // The program copy is best-effort: a missing exercise library must not block the account.
  try {
    await seedUserProgram(getDb(), userId, { today: todayLocal("Europe/Vienna") });
  } catch (error) {
    console.error("seedUserProgram failed", error instanceof Error ? error.message : error);
  }
  redirect("/onboarding");
}
