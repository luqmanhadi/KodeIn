"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui";

type Program = {
  id: string;
  title: string;
  description: string;
  status: string;
  _count?: { classes?: number; courses?: number };
};

export default function AdminPrograms() {
  const [items, setItems] = useState<Program[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [outcomes, setOutcomes] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadPrograms() {
    try {
      setItems(await api<Program[]>("/admin/programs"));
      setError("");
    } catch (e: any) {
      setError(e.message || "Gagal memuat program. Pastikan akun memiliki permission program.manage.");
    }
  }

  useEffect(() => {
    loadPrograms();
  }, []);

  async function createProgram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/admin/programs", {
        method: "POST",
        body: JSON.stringify({
          title,
          slug: slug || undefined,
          description,
          outcomes: outcomes.split("\n").map((item) => item.trim()).filter(Boolean),
        }),
      });
      setTitle("");
      setSlug("");
      setDescription("");
      setOutcomes("");
      await loadPrograms();
    } catch (e: any) {
      setError(e.message || "Gagal membuat program.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="eyebrow">Content management</p>
      <h1 className="mt-2 text-3xl font-bold">Programs</h1>

      <form onSubmit={createProgram} className="card mt-8 max-w-3xl p-6">
        <h2 className="text-lg font-bold">Buat program baru</h2>
        <p className="mt-1 text-sm text-slate-500">Akun harus memiliki permission <code>program.manage</code>.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="label">Judul<input className="input mt-1" required value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="label">Slug (opsional)<input className="input mt-1" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="digital-marketing" /></label>
        </div>
        <label className="label mt-4">Deskripsi<textarea className="input mt-1 min-h-28" required value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <label className="label mt-4">Outcomes <span className="font-normal text-slate-400">(satu per baris)</span><textarea className="input mt-1 min-h-24" value={outcomes} onChange={(e) => setOutcomes(e.target.value)} /></label>
        {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary mt-5" disabled={loading}>{loading ? "Menyimpan..." : "Buat program"}</button>
      </form>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {items.map((p) => <div className="card p-5" key={p.id}><div className="flex justify-between gap-3"><h2 className="font-bold">{p.title}</h2><Badge tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status}</Badge></div><p className="mt-2 text-sm text-slate-500">{p.description}</p><p className="mt-4 text-xs text-slate-400">{p._count?.classes || 0} classes · {p._count?.courses || 0} courses</p></div>)}
      </div>
    </div>
  );
}
