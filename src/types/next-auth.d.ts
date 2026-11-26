import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
      /** Permission matrix (module → action → boolean) — present when signed in against the backend. */
      permissions?: unknown;
      /** Backend access token (only with NEXT_PUBLIC_ADMIN_BACKEND_AUTH=true). */
      accessToken?: string;
      error?: string;
    };
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
    permissions?: unknown;
    accessToken?: string;
    refreshToken?: string;
    accessTokenExpires?: number;
    error?: string;
  }
}
