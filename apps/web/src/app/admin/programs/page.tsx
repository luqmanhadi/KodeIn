"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui";
export default function AdminPrograms() { const [items, setItems] = useState<any[]>([]); useEffect(() => { api("/admin/programs").then(setItems).catch(() => {}); }, []); return <div><p className="eyebrow">Content management</p><h1 className="mt-2 text-3xl font-bold">Programs</h1><div className="mt-8 grid gap-4 md:grid-cols-2">{items.map((p) => <div className="card p-5" key={p.id}><div className="flex justify-between"><h2 className="font-bold">{p.title}</h2><Badge tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status}</Badge></div><p className="mt-2 text-sm text-slate-500">{p.description}</p><p className="mt-4 text-xs text-slate-400">{p._count?.classes || 0} classes · {p._count?.courses || 0} courses</p></div>)}</div></div>; }
