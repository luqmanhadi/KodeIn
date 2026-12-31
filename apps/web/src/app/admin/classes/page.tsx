"use client";

import { useEffect, useState } from "react";
import { api, dateID, idr } from "@/lib/api";
import { Badge } from "@/components/ui";

export default function AdminClasses() {
  const [items, setItems] = useState<any[]>([]); const [error, setError] = useState("");
  useEffect(() => { api<any[]>("/admin/classes").then(setItems).catch((e) => setError(e.message || "Gagal memuat class.")); }, []);
  return <div><p className="eyebrow">Class list</p><h1 className="mt-2 text-3xl font-bold">Classes</h1><p className="mt-2 text-slate-500">Daftar class yang terhubung ke program. Pembuatan class tidak lagi dilakukan dari menu terpisah.</p>{error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="card mt-8 overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Class</th><th className="px-4 py-3">Program</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Peserta / Kuota</th><th className="px-4 py-3">Tutor</th><th className="px-4 py-3">Mulai</th><th className="px-4 py-3 text-right">Preview</th></tr></thead><tbody className="divide-y divide-slate-100">{items.map((c) => <tr key={c.id}><td className="px-4 py-4 font-semibold">{c.name}</td><td className="px-4 py-4">{c.program?.title || "—"}</td><td className="px-4 py-4"><Badge tone={c.publicationStatus === "PUBLISHED" ? "green" : "amber"}>{c.publicationStatus}</Badge></td><td className="px-4 py-4">{c.seatsTaken}/{c.capacity || "∞"}</td><td className="px-4 py-4">{c.tutors?.join(", ") || "Belum assign"}</td><td className="px-4 py-4">{dateID(c.startsAt)}</td><td className="px-4 py-4 text-right"><a href={`/classes/${c.slug}`} className="btn-secondary">Preview</a></td></tr>)}</tbody></table></div></div>;
}
