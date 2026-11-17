import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { getI18n } from "@/lib/i18n/server";

import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("auth.signIn") };
}

export default async function LoginPage() {
  const { t } = await getI18n();
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 pt-safe pb-safe">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft">
            <span className="block size-7 rounded-full border-[5px] border-accent" aria-hidden />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("app.name")}</h1>
          <p className="text-center text-[15px] text-fg-muted">{t("auth.signInToContinue")}</p>
        </div>
        {/* useSearchParams in the form requires a boundary */}
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
        <p className="mt-6 text-center text-[14px] text-fg-muted">
          {t("auth.newHere")}{" "}
          <Link href="/register" className="text-accent underline">
            {t("auth.createAccount")}
          </Link>
        </p>
        <p className="mt-2 text-center text-[13px] text-fg-muted">{t("auth.forgotPassword")}</p>
        <LanguageSwitcher className="mt-8" />
      </div>
    </main>
  );
}
