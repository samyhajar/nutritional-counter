import type { Metadata } from "next";
import Link from "next/link";

import { isRegistrationOpen } from "@/lib/auth/sign-up";

import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default function RegisterPage() {
  const open = isRegistrationOpen();
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 pt-safe pb-safe">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft">
            <span className="block size-7 rounded-full border-[5px] border-accent" aria-hidden />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
          <p className="text-center text-[15px] text-fg-muted">
            {open ? "You need the invite code from the person who runs this app." : "Registration is closed. Ask the person who runs this app for an invite."}
          </p>
        </div>
        {open ? <RegisterForm /> : null}
        <p className="mt-6 text-center text-[14px] text-fg-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-accent underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
