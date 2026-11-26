import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

/**
 * Demo authentication (no backend). Replace `authorize` with a call to the
 * ServiceHub backend `/auth/signin` and check `role === "ADMIN"` when ready.
 */
export const DEMO_ADMINS = [
  { id: "adm-1", name: "Tanvir Ahmed", email: "admin@servicehub.com", password: "admin123", role: "SUPER_ADMIN" },
  { id: "adm-2", name: "Nusrat Jahan", email: "support@servicehub.com", password: "support123", role: "SUPPORT" },
];

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || "servicehub-admin-demo-secret",
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/signin" },
  cookies: {
    sessionToken: {
      name: "next-auth.session-token-servicehub-admin",
      options: { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" },
    },
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: { email: { label: "Email", type: "text" }, password: { label: "Password", type: "password" } },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) throw new Error("Please enter your email and password");
        const u = DEMO_ADMINS.find((a) => a.email === credentials.email.trim().toLowerCase() && a.password === credentials.password);
        if (!u) throw new Error("Invalid email or password");
        return { id: u.id, name: u.name, email: u.email, role: u.role } as never;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as { id: string }).id;
        token.role = (user as { role?: string }).role;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = { ...session.user, id: token.id, role: token.role } as typeof session.user;
      return session;
    },
  },
};
