import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { BACKEND_URL, USE_BACKEND_AUTH } from "./backend";
import { SESSION_COOKIE_NAME } from "./authCookie";

/**
 * Admin authentication.
 *  - NEXT_PUBLIC_ADMIN_BACKEND_AUTH=true  → real sign-in against `POST /auth/admin/signin`
 *    (access + refresh tokens are kept in the encrypted session cookie and refreshed automatically).
 *  - otherwise                            → demo accounts below (no backend needed).
 */
export const DEMO_ADMINS = [
  { id: "adm-1", name: "Tanvir Ahmed", email: "admin@servicehub.com", password: "admin123", role: "SUPER_ADMIN" },
  { id: "adm-2", name: "Nusrat Jahan", email: "support@servicehub.com", password: "support123", role: "SUPPORT" },
];

interface BackendSignin {
  success: boolean;
  message?: string;
  data?: {
    accessToken: string;
    refreshToken: string;
    account: { id: string; name: string; email: string; role: string; avatarUrl?: string | null; adminRole?: { key: string; name: string } | null; permissions?: unknown };
  };
}

const tokenExpiry = (jwt: string): number => {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")) as { exp?: number };
    return (payload.exp ?? 0) * 1000;
  } catch {
    return 0;
  }
};

async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; expiresAt: number } | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken }) });
    const json = (await res.json()) as { data?: { accessToken?: string } };
    if (!res.ok || !json.data?.accessToken) return null;
    return { accessToken: json.data.accessToken, expiresAt: tokenExpiry(json.data.accessToken) };
  } catch {
    return null;
  }
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || "servicehub-admin-demo-secret",
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/signin" },
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE_NAME,
      options: { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" },
    },
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: { email: { label: "Email", type: "text" }, password: { label: "Password", type: "password" } },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) throw new Error("Please enter your email and password");

        if (!USE_BACKEND_AUTH) {
          const u = DEMO_ADMINS.find((a) => a.email === credentials.email.trim().toLowerCase() && a.password === credentials.password);
          if (!u) throw new Error("Invalid email or password");
          return { id: u.id, name: u.name, email: u.email, role: u.role } as never;
        }

        let res: Response;
        try {
          res = await fetch(`${BACKEND_URL}/auth/admin/signin`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: credentials.email.trim(), password: credentials.password }),
          });
        } catch {
          throw new Error("Cannot reach the server. Please try again.");
        }
        const json = (await res.json().catch(() => null)) as BackendSignin | null;
        if (!res.ok || !json?.data) throw new Error(json?.message || "Invalid email or password");

        const { accessToken, refreshToken, account } = json.data;
        return {
          id: account.id,
          name: account.name,
          email: account.email,
          image: account.avatarUrl ?? null,
          role: (account.adminRole?.key ?? "admin").toUpperCase(), // SUPER_ADMIN / SUPPORT / … keeps the existing UI labels working
          permissions: account.permissions,
          accessToken,
          refreshToken,
        } as never;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as { id: string; role?: string; permissions?: unknown; accessToken?: string; refreshToken?: string };
        token.id = u.id;
        token.role = u.role;
        token.permissions = u.permissions;
        if (u.accessToken && u.refreshToken) {
          token.accessToken = u.accessToken;
          token.refreshToken = u.refreshToken;
          token.accessTokenExpires = tokenExpiry(u.accessToken);
        }
        return token;
      }
      // Backend sessions: silently renew the access token a minute before it expires.
      if (USE_BACKEND_AUTH && token.refreshToken && token.accessTokenExpires && Date.now() > token.accessTokenExpires - 60_000) {
        const fresh = await refreshAccessToken(token.refreshToken);
        if (fresh) {
          token.accessToken = fresh.accessToken;
          token.accessTokenExpires = fresh.expiresAt;
          delete token.error;
        } else {
          token.error = "RefreshFailed";
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.user = { ...session.user, id: token.id, role: token.role, permissions: token.permissions, accessToken: token.accessToken, error: token.error } as typeof session.user;
      return session;
    },
  },
};
