"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
export default function AdminCourses() { const [items, setItems] = useState<any[]>([]); useEffect(() => { api("/admin/courses").then(setItems).catch(() => {}); }, []); return <div><p className="eyebrow">Curriculum management</p><h1 className="mt-2 text-3xl font-bold">Courses</h1><div className="mt-8 grid gap-4 md:grid-cols-2">{items.map((c) => <div className="card p-5" key={c.id}><h2 className="font-bold">{c.title}</h2><p className="mt-2 text-sm text-slate-500">{c.description}</p><p className="mt-4 text-xs text-slate-400">{c._count?.sections || c.sections?.length || 0} sections</p></div>)}</div></div>; }
