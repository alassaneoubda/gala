"use client";

import { usePathname } from "next/navigation";
import { WhatsAppButton } from "./whatsapp-button";

export function WhatsAppBar() {
  const pathname = usePathname();
  if (pathname === "/" || pathname.startsWith("/admin")) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-mocha/15 bg-ivory/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
      <div className="mx-auto max-w-xl">
        <WhatsAppButton compact />
      </div>
    </div>
  );
}
