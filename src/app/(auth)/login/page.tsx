import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-slate-900">Log in</h2>
      <LoginForm />
    </>
  );
}
