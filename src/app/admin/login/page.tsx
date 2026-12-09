import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center px-5 py-16">
      <div className="w-full max-w-[420px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG */}
        <img src="/logo.svg" alt="" width={56} height={56} className="mx-auto size-14" />
        <p className="mt-3 text-center font-display text-[1.4rem] font-bold">Gala des Adolescents</p>
        <div className="mt-6 bg-beige p-7 shadow-[var(--shadow-header)] sm:p-10">
          <h1 className="font-display text-[1.9rem] leading-tight">Administration</h1>
          <span className="divider" aria-hidden="true" />
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-[14px]">
          <Link href="/" className="underline decoration-salmon decoration-2 underline-offset-4">
            Retour au site
          </Link>
        </p>
      </div>
    </main>
  );
}
