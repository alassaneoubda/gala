import type { Metadata } from "next";
import { Suspense } from "react";
import { isAdmin } from "@/lib/session";
import { Dashboard } from "./dashboard";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Admin — Gala des Adolescents",
  robots: { index: false, follow: false },
};

async function AdminGate() {
  if (!(await isAdmin())) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-4xl font-extrabold uppercase leading-[1.08]">Espace admin</h1>
        <LoginForm />
      </div>
    );
  }
  return <Dashboard />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-64 animate-pulse rounded-3xl bg-beige" />}>
      <AdminGate />
    </Suspense>
  );
}
