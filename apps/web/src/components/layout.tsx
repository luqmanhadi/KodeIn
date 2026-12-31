"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function PublicHeader() {
  const [user, setUser] = useState<any | null>();
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isWorkspace = pathname === "/app" || pathname.startsWith("/app/") || pathname === "/tutor" || pathname.startsWith("/tutor/") || pathname === "/admin" || pathname.startsWith("/admin/");
  useEffect(() => {
    // Public marketing/catalog pages do not need an auth round-trip to render.
    // Workspace pages still resolve the session so RBAC navigation is accurate.
    if (!isWorkspace && !isAuthPage) { setUser(null); return; }
    fetch("/api/v1/auth/me", { credentials: "include", cache: "no-store" }).then((response) => response.ok ? response.json() : null).then(setUser).catch(() => setUser(null));
  }, [isWorkspace, isAuthPage]);
  async function logout() {
    try { await api("/auth/logout", { method: "POST" }); } finally { setUser(null); router.push("/"); router.refresh(); }
  }
  return <header className="border-b border-slate-200 bg-white/90 backdrop-blur"><div className="shell flex h-16 items-center justify-between">
    <Link href="/" className="flex items-center gap-2 font-bold tracking-tight"><img src="/logo.png" alt="KODEIN" className="h-10 w-auto object-contain" /></Link>
    <div className="flex items-center gap-2">{user ? <><span className="hidden text-sm text-slate-600 sm:inline">{user.name}</span><Link href={user.permissions?.includes("admin.panel") ? "/admin" : user.roles?.includes("TUTOR") ? "/tutor" : "/app"} className="btn-secondary">Dashboard</Link><button onClick={logout} className="btn-secondary">Keluar</button></> : user === null && !isAuthPage && !isWorkspace ? <><Link href="/login" className="btn-secondary">Masuk</Link><Link href="/register" className="btn-primary">Buat akun</Link></> : null}</div>
  </div></header>;
}

export function AppNav({ admin = false, tutor = false }: { admin?: boolean; tutor?: boolean }) {
  const links = admin ? [["/admin", "Overview"], ["/admin/programs", "Programs"], ["/admin/courses", "Courses"], ["/admin/users", "Users & Roles"], ["/admin/orders", "Orders"]] : tutor ? [["/tutor", "Tutor overview"]] : [["/app", "Overview"], ["/app/my-learning", "My Learning"], ["/app/orders", "Orders"]];
  return <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block"><div className="sticky top-0 p-5"><p className="eyebrow mb-5">{admin ? "Admin workspace" : tutor ? "Tutor workspace" : "Learning space"}</p><nav className="space-y-1">{links.map(([href, label]) => <Link key={href} href={href} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700">{label}</Link>)}</nav></div></aside>;
}
export function Panel({ children, admin = false, tutor = false }: { children: React.ReactNode; admin?: boolean; tutor?: boolean }) { return <div className="flex min-h-[calc(100vh-4rem)]"><AppNav admin={admin} tutor={tutor} /><main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10">{children}</main></div>; }
