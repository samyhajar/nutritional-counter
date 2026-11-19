import type { Metadata } from "next";
import Link from "next/link";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Mark } from "@/components/ui/mark";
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
    <main className="flex flex-1 flex-col items-center justify-center px-page pt-safe pb-safe">
      <div className="w-full max-w-sm py-8">
        <div className="mb-8 flex flex-col gap-4">
          <Mark size={28} />
          <div>
            <h1 className="text-[28px] leading-tight">{t("register.title")}</h1>
            <p className="mt-1 text-[16px]">{open ? t("register.needCode") : t("register.closed")}</p>
          </div>
        </div>
        {open ? <RegisterForm /> : null}
        <p className="mt-6 text-[16px]">
          {t("auth.haveAccount")}{" "}
          <Link href="/login" className="link">
            {t("auth.signIn")}
          </Link>
        </p>
        <LanguageSwitcher className="mt-8" />
      </div>
    </main>
  );
}
