import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Mark } from "@/components/ui/mark";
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
    <main className="flex flex-1 flex-col items-center justify-center px-page pt-safe pb-safe">
      <div className="w-full max-w-sm py-8">
        <div className="mb-8 flex flex-col gap-4">
          <Mark size={28} />
          <div>
            <h1 className="text-[28px] leading-tight">{t("app.name")}</h1>
            <p className="mt-1 text-[16px]">{t("auth.signInToContinue")}</p>
          </div>
        </div>
        {/* useSearchParams in the form requires a boundary */}
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
        <p className="mt-6 text-[16px]">
          {t("auth.newHere")}{" "}
          <Link href="/register" className="link">
            {t("auth.createAccount")}
          </Link>
        </p>
        <p className="mt-3 text-[16px]">{t("auth.forgotPassword")}</p>
        <LanguageSwitcher className="mt-8" />
      </div>
    </main>
  );
}
