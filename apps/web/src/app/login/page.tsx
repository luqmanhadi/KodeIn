"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

const demoAccounts = [
  { role: "Learner", email: "learner@kodein.test", description: "Belajar, lihat course, dan pantau progress.", tone: "bg-emerald-50 text-emerald-700" },
  { role: "Tutor", email: "tutor@kodein.test", description: "Lihat cohort dan roster peserta yang di-assign.", tone: "bg-blue-50 text-blue-700" },
  { role: "Admin", email: "admin@kodein.test", description: "Kelola program, tutor, user, dan operasi platform.", tone: "bg-violet-50 text-violet-700" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function login() {
    setLoading(true); setError("");
    try {
      const result = await api<{ dashboard?: string }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      router.push(result.dashboard || "/app"); router.refresh();
    } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }

  async function demoLogin(demoEmail: string) {
    setLoading(true); setError("");
    try {
      const result = await api<{ dashboard?: string }>("/auth/dev-login", { method: "POST", body: JSON.stringify({ email: demoEmail }) });
      router.push(result.dashboard || "/app"); router.refresh();
    } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }

  return <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 py-16"><div className="w-full max-w-2xl"><div className="text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-xl font-bold text-white">K</span><h1 className="mt-6 text-3xl font-bold">Selamat datang kembali</h1><p className="mt-2 text-slate-500">Masuk untuk melanjutkan perjalanan belajarmu.</p></div><div className="card mx-auto mt-8 max-w-md p-6 sm:p-8"><a href="/api/v1/auth/google" className="btn-secondary w-full">Masuk dengan Google</a><div className="my-6 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200"/>ATAU EMAIL<span className="h-px flex-1 bg-slate-200"/></div><label className="label">Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" /><label className="label mt-4">Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password akun" onKeyDown={(e) => { if (e.key === "Enter") login(); }} /><button onClick={login} disabled={loading} className="btn-primary mt-5 w-full">{loading ? "Memproses..." : "Masuk"}</button>{error && <p className="mt-3 text-sm text-red-600">{error}</p>}<p className="mt-5 text-center text-sm text-slate-500">Belum punya akun? <a href="/register" className="font-semibold text-brand-600">Buat akun</a></p></div><section className="mt-8"><div className="text-center"><p className="eyebrow">Demo account</p><h2 className="mt-2 text-xl font-bold">Coba dashboard berdasarkan role</h2><p className="mt-1 text-sm text-slate-500">Tanpa password. Pilih akun demo untuk melihat flow masing-masing.</p></div><div className="mt-4 grid gap-3 md:grid-cols-3">{demoAccounts.map((account) => <button key={account.email} disabled={loading} onClick={() => demoLogin(account.email)} className="card group p-4 text-left transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg"><span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${account.tone}`}>Demo {account.role}</span><p className="mt-3 font-semibold group-hover:text-brand-600">{account.email}</p><p className="mt-2 text-xs leading-5 text-slate-500">{account.description}</p><span className="mt-4 inline-block text-sm font-semibold text-brand-600">Masuk sebagai {account.role} →</span></button>)}</div></section></div></main>;
}
