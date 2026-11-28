import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import SignInForm from "./SignInForm";

export const metadata = { title: "Sign in - ServiceHub Admin" };

export default async function SignInPage() {
  // Already signed in (valid, non-failed session) → straight to the dashboard.
  const session = await getServerSession(authOptions);
  if (session?.user?.id && !session.user.error) redirect("/");
  return <SignInForm />;
}
