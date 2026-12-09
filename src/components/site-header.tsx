import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="bg-mocha text-ivory">
      <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-4">
        <Link href="/" className="font-display text-lg font-semibold tracking-wide">
          Gala des Adolescents
        </Link>
        <span className="text-sm font-medium text-ivory/80">24–25 déc.</span>
      </div>
    </header>
  );
}
