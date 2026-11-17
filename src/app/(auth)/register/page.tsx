import type { Metadata } from "next";
import Link from "next/link";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { isRegistrationOpen } from "@/lib/auth/sign-up";
import { getI18n } from "@/lib/i18n/server";

import { RegisterForm } from "./register-form";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("register.title") };
}

export default async function RegisterPage() {
  const { t } = await getI18n();
  const open = isRegistrationOpen();
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 pt-safe pb-safe">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft">
            <span className="block size-7 rounded-full border-[5px] border-accent" aria-hidden />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("register.title")}</h1>
          <p className="text-center text-[15px] text-fg-muted">{open ? t("register.needCode") : t("register.closed")}</p>
        </div>
        {open ? <RegisterForm /> : null}
        <p className="mt-6 text-center text-[14px] text-fg-muted">
          {t("auth.haveAccount")}{" "}
          <Link href="/login" className="text-accent underline">
            {t("auth.signIn")}
          </Link>
        </p>
        <LanguageSwitcher className="mt-8" />
      </div>
    </main>
  );
}
