import { auth } from "@/auth";
import { AppNav } from "@/components/nav/AppNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <>
      {session?.user && (
        <AppNav name={session.user.name ?? "Player"} isAdmin={session.user.isAdmin} />
      )}
      {children}
    </>
  );
}
