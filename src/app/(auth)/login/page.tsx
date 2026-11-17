import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 pt-safe pb-safe">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft">
            <span className="block size-7 rounded-full border-[5px] border-accent" aria-hidden />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Nutritional Counter</h1>
          <p className="text-center text-[15px] text-fg-muted">Sign in to continue.</p>
        </div>
        {/* useSearchParams in the form requires a boundary for static prerendering */}
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
        <p className="mt-6 text-center text-[14px] text-fg-muted">
          New here?{" "}
          <Link href="/register" className="text-accent underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
