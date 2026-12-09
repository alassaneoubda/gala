import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackLink() {
  return (
    <Link
      href="/"
      className="-ml-2 inline-flex min-h-11 items-center gap-2 self-start rounded-xl px-2 text-base font-bold text-mocha/80 hover:text-mocha"
    >
      <ArrowLeft className="size-5" strokeWidth={2.5} aria-hidden="true" />
      Accueil
    </Link>
  );
}
