import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <>
      <h2 className="mb-4 text-lg font-semibold text-slate-900">Create your account</h2>
      <RegisterForm />
    </>
  );
}
