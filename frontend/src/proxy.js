import { NextResponse } from "next/server";

// Optimistic check only: the real check happens on the backend, which verifies the token.
export function proxy(request) {
  const hasToken = request.cookies.has("token");
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    return NextResponse.redirect(new URL(hasToken ? "/dashboard" : "/login", request.url));
  }

  const isProtected = ["/dashboard", "/leads", "/users", "/customers", "/kanban", "/payments", "/payroll", "/messages"].some((p) =>
    pathname.startsWith(p)
  );
  if (isProtected && !hasToken) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/leads/:path*", "/users/:path*", "/customers/:path*", "/kanban/:path*", "/payments/:path*", "/payroll/:path*", "/messages/:path*"],
};
