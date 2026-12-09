import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, LogOut } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdminPage } from "@/server/services/admin-auth";
import { logoutAction } from "../actions";

// Every admin screen reads the session and live data on each request, so navigations block
// on the server by design (each page repeats this: a layout setting does not cover sibling navigations).
export const instant = false;

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Panel>{children}</Panel>
    </Suspense>
  );
}

async function Panel({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();

  const logout = (
    <form action={logoutAction}>
      <button type="submit" className="inline-flex min-h-10 items-center gap-2 px-3 text-[13px] font-semibold text-ivory hover:bg-ivory/10">
        <LogOut className="size-4" aria-hidden="true" />
        Déconnexion
      </button>
    </form>
  );

  return (
    <div className="lg:grid lg:min-h-svh lg:grid-cols-[256px_1fr]">
      {/* Mobile / tablet */}
      <header className="sticky top-0 z-20 bg-mocha lg:hidden">
        <div className="flex items-center justify-between px-4 py-2">
          <Link href="/admin" className="font-display text-[1.1rem] font-bold text-ivory">
            Admin Gala
          </Link>
          {logout}
        </div>
        <AdminNav layout="bar" />
      </header>

      {/* Desktop */}
      <aside className="sticky top-0 hidden h-svh flex-col bg-mocha py-7 lg:flex">
        <Link href="/admin" className="px-6 font-display text-[1.3rem] font-bold leading-tight text-ivory">
          Gala des Adolescents
        </Link>
        <p className="mt-1 px-6 text-[12px] font-semibold uppercase tracking-[0.14em] text-salmon">Administration</p>
        <div className="mt-8 flex-1 px-3">
          <AdminNav layout="side" />
        </div>
        <div className="space-y-1 border-t border-ivory/15 px-3 pt-4">
          <p className="px-3 pb-2 text-[13px] text-ivory/80">
            Connecté : <span className="font-semibold text-ivory">{admin.username}</span>
          </p>
          <Link href="/" target="_blank" className="inline-flex min-h-10 items-center gap-2 px-3 text-[13px] font-semibold text-ivory hover:bg-ivory/10">
            <ExternalLink className="size-4" aria-hidden="true" />
            Voir le site
          </Link>
          {logout}
        </div>
      </aside>

      <main className="min-w-0 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-[1100px]">{children}</div>
      </main>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="lg:grid lg:min-h-svh lg:grid-cols-[256px_1fr]" aria-busy="true">
      <div className="h-24 bg-mocha lg:h-svh" />
      <div className="space-y-6 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="h-10 w-64 bg-beige" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse bg-beige motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    </div>
  );
}
