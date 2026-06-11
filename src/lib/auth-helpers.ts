import { redirect } from "next/navigation";
import { auth } from "@/auth";

/** Returns the current session user, or redirects to /login. */
export async function requireUser() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session.user;
}

/** Returns the current session user if admin, otherwise redirects. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) redirect("/dashboard");
  return user;
}
