"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui";

export default function AdminCourses() {
  const [items, setItems] = useState<any[]>([]); const [error, setError] = useState("");
  useEffect(() => { api<any[]>("/admin/courses").then(setItems).catch((e) => setError(e.message || "Gagal memuat course.")); }, []);
  return <div className="w-full"><p className="eyebrow">Curriculum management</p><h1 className="mt-2 text-3xl font-bold">Courses</h1><p className="mt-2 text-slate-500">Course adalah isi kurikulum yang dipakai oleh program.</p>{error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}<div className="card mt-8 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Course</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Sections</th><th className="px-4 py-3">Dibuat</th></tr></thead><tbody className="divide-y divide-slate-100">{items.map((c) => <tr key={c.id}><td className="px-4 py-4"><p className="font-semibold">{c.title}</p><p className="mt-1 text-xs text-slate-500">{c.description || "Belum ada deskripsi"}</p></td><td className="px-4 py-4"><Badge tone={c.status === "PUBLISHED" ? "green" : "amber"}>{c.status}</Badge></td><td className="px-4 py-4">{c._count?.sections || c.sections?.length || 0}</td><td className="px-4 py-4 text-slate-500">{c.createdAt ? new Date(c.createdAt).toLocaleDateString("id-ID") : "—"}</td></tr>)}</tbody></table></div></div>;
}
