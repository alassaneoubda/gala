import Link from "next/link";
import type { ReactNode } from "react";

/** Outlined button whose face rolls over like a cube on hover (reference: "VOIR LE SITE"). */
export function CubeLink({ href, children, icon }: { href: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <Link href={href} className="cube min-w-[189px] outline-offset-4">
      <span className="cube-inner">
        <span className="cube-face cube-front">
          {children}
          {icon}
        </span>
        <span className="cube-face cube-back" aria-hidden="true">
          {children}
          {icon}
        </span>
      </span>
    </Link>
  );
}
