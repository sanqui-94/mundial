"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/actions/auth";

type Props = { name: string; isAdmin: boolean };

const links = [
  { href: "/dashboard", label: "Home" },
  { href: "/predict/groups", label: "Groups" },
  { href: "/predict/knockout", label: "Knockouts" },
  { href: "/predict/globals", label: "Globals" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export function AppNav({ name, isAdmin }: Props) {
  const pathname = usePathname();

  const linkClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      active ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-3">
        <Link href="/dashboard" className="mr-3 text-base font-bold text-slate-900">
          ⚽ Mundial
        </Link>

        {links.map((link) => (
          <Link key={link.href} href={link.href} className={linkClass(pathname === link.href)}>
            {link.label}
          </Link>
        ))}
        {isAdmin && (
          <Link href="/admin" className={linkClass(pathname.startsWith("/admin"))}>
            Admin
          </Link>
        )}

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm text-slate-500 sm:inline">{name.split(" ")[0]}</span>
          <form action={logoutAction}>
            <button className="text-sm font-medium text-slate-500 hover:text-slate-900">
              Sign out
            </button>
          </form>
        </div>
      </nav>
    </header>
  );
}
