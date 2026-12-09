import { NextResponse, type NextRequest } from "next/server";

const COOKIE = process.env.NODE_ENV === "production" ? "__Host-gala_admin" : "gala_admin";

/**
 * Optimistic check only: without an admin cookie, /admin pages redirect at once instead of
 * rendering the panel skeleton. The real check (session in the database) runs in every
 * admin page, Server Action and Route Handler.
 */
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") return NextResponse.next();
  if (request.cookies.has(COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = {
  matcher: ["/admin", "/admin/((?!login).*)"],
};
