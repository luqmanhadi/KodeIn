"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, idr } from "@/lib/api";
import { Badge } from "@/components/ui";

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<any[]>("/catalog/programs")
      .then(setPrograms)
      .catch((e) => setError(e.message || "Program belum bisa dimuat."))
      .finally(() => setLoading(false));
  }, []);

  return <main className="shell py-14">
    <div className="mx-auto max-w-3xl text-center"><p className="eyebrow">Catalog belajar</p><h1 className="mt-3 text-4xl font-bold tracking-tight">Pilih program yang membawamu maju</h1><p className="mt-3 text-lg leading-8 text-slate-500">Kurikulum terarah, materi praktis, dan dukungan mentor untuk membangun skill yang relevan.</p></div>
    {loading && <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((n) => <div className="card h-80 animate-pulse bg-slate-100" key={n} />)}</div>}
    {error && <div className="card mx-auto mt-12 max-w-xl p-8 text-center text-red-600">{error}</div>}
    {!loading && !error && programs.length === 0 && <div className="card mx-auto mt-12 max-w-xl p-8 text-center"><h2 className="text-xl font-bold">Belum ada program tersedia</h2><p className="mt-2 text-slate-500">Program yang sudah dipublish admin akan muncul di sini.</p></div>}
    {!loading && !error && programs.length > 0 && <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{programs.map((p) => <article className="card overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl" key={p.id}><div className="relative h-48 bg-gradient-to-br from-brand-700 to-slate-900">{p.thumbnailUrl && <img src={p.thumbnailUrl} alt={p.title} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />}<div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-5"><span className="text-lg font-bold text-white">{p.title}</span></div></div><div className="p-5"><div className="flex flex-wrap gap-2"><Badge tone="blue">{p.category?.name || "Program"}</Badge>{p.ageLabel && <Badge tone="slate">{p.ageLabel}</Badge>}</div><p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-6 text-slate-500">{p.description}</p><div className="mt-5 space-y-3">{(p.classes || []).map((c: any) => <Link href={`/classes/${c.slug}`} key={c.id} className="block rounded-xl border border-slate-200 p-3 transition hover:border-brand-300 hover:bg-brand-50"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{c.name}</strong><span className={`text-xs font-semibold ${c.regOpen ? "text-emerald-600" : "text-slate-400"}`}>{c.regOpen ? "Buka" : c.registrationStatus}</span></div><div className="mt-2 flex items-center justify-between text-sm"><span className="font-bold text-brand-600">{idr(c.priceAmount)}</span><span className="text-xs text-slate-500">{c.seatsTaken}/{c.capacity || "∞"} peserta</span></div></Link>)}</div></div></article>)}</div>}
  </main>;
}
