import { NextResponse } from "next/server";
import { withAuth } from "next-auth/middleware";
import { SESSION_COOKIE_NAME } from "@/lib/authCookie";

/** Set DISABLE_ROUTE_GUARD=true to browse the admin screens without signing in. */
export default withAuth(() => NextResponse.next(), {
  pages: { signIn: "/signin" },
  // Must match the cookie name in lib/auth.ts, otherwise the guard never sees the session.
  cookies: { sessionToken: { name: SESSION_COOKIE_NAME } },
  callbacks: {
    authorized: ({ token }) => process.env.DISABLE_ROUTE_GUARD === "true" || !!token && token.error !== "RefreshFailed",
  },
});

export const config = {
  // Everything except sign-in, auth API, Next internals and static files requires a session
  matcher: ["/((?!signin|api/auth|_next|favicon.ico|.*\\..*).*)"],
};
