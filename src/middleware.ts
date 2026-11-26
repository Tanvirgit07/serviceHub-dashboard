import { NextResponse } from "next/server";
import { withAuth } from "next-auth/middleware";

/** Set DISABLE_ROUTE_GUARD=true to browse the admin screens without signing in. */
export default withAuth(() => NextResponse.next(), {
  pages: { signIn: "/signin" },
  callbacks: {
    authorized: ({ token }) => process.env.DISABLE_ROUTE_GUARD === "true" || !!token,
  },
});

export const config = {
  // Everything except sign-in, auth API, Next internals and static files requires a session
  matcher: ["/((?!signin|api/auth|_next|favicon.ico|.*\\..*).*)"],
};
