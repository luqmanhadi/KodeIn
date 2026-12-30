"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function PublicHeader() {
  const [user, setUser] = useState<any>(null);
  useEffect(() => { api("/auth/me").then(setUser).catch(() => {}); }, []);
  return <header className="border-b border-slate-200 bg-white/90 backdrop-blur"><div className="shell flex h-16 items-center justify-between">
    <Link href="/" className="flex items-center gap-2 font-bold tracking-tight"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white">K</span><span>Kodein<span className="text-brand-600">.learning</span></span></Link>
    <nav className="hidden items-center gap-7 text-sm text-slate-600 md:flex"><Link href="/programs" className="hover:text-brand-600">Program</Link><Link href="/app/my-learning" className="hover:text-brand-600">Belajarku</Link><Link href="/tutor" className="hover:text-brand-600">Tutor</Link></nav>
    {user ? <div className="flex items-center gap-3"><span className="hidden text-sm text-slate-600 sm:inline">{user.name}</span><Link href={user.permissions?.includes("admin.panel") ? "/admin" : "/app"} className="btn-secondary">Dashboard</Link></div> : <Link href="/login" className="btn-primary">Masuk</Link>}
  </div></header>;
}

export function AppNav({ admin = false }: { admin?: boolean }) {
  const links = admin ? [["/admin", "Overview"], ["/admin/programs", "Programs"], ["/admin/classes", "Classes"], ["/admin/courses", "Courses"], ["/admin/users", "Users"], ["/admin/orders", "Orders"]] : [["/app", "Overview"], ["/app/my-learning", "My Learning"], ["/app/orders", "Orders"], ["/tutor", "Tutor space"]];
  return <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block"><div className="sticky top-0 p-5"><p className="eyebrow mb-5">{admin ? "Admin workspace" : "Learning space"}</p><nav className="space-y-1">{links.map(([href, label]) => <Link key={href} href={href} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700">{label}</Link>)}</nav></div></aside>;
}
export function Panel({ children, admin = false }: { children: React.ReactNode; admin?: boolean }) { return <div className="flex min-h-[calc(100vh-4rem)]"><AppNav admin={admin} /><main className="shell flex-1 py-8">{children}</main></div>; }
