"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter(); const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function register() { setLoading(true); setError(""); try { await api("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) }); router.push("/app"); router.refresh(); } catch (e: any) { setError(e.message); } finally { setLoading(false); } }
  return <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 py-16"><div className="w-full max-w-md"><div className="text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-xl font-bold text-white">K</span><h1 className="mt-6 text-3xl font-bold">Buat akun KODEIN</h1><p className="mt-2 text-slate-500">Mulai perjalanan belajar dan karya digitalmu.</p></div><div className="card mt-8 p-6 sm:p-8"><label className="label">Nama</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" /><label className="label mt-4">Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" /><label className="label mt-4">Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 8 karakter" /><button onClick={register} disabled={loading} className="btn-primary mt-5 w-full">{loading ? "Membuat akun..." : "Buat akun"}</button>{error && <p className="mt-3 text-sm text-red-600">{error}</p>}<p className="mt-5 text-center text-sm text-slate-500">Sudah punya akun? <a href="/login" className="font-semibold text-brand-600">Masuk</a></p></div></div></main>;
}
