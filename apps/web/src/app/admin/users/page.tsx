"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui";
export default function AdminUsers() { const [items, setItems] = useState<any[]>([]); useEffect(() => { api("/admin/users").then(setItems).catch(() => {}); }, []); return <div><p className="eyebrow">Identity & access</p><h1 className="mt-2 text-3xl font-bold">Users</h1><div className="card mt-8 overflow-hidden"><div className="divide-y">{items.map((u) => <div className="flex flex-wrap items-center justify-between gap-3 p-4" key={u.id}><div><p className="font-semibold">{u.name}</p><p className="text-sm text-slate-500">{u.email}</p></div><div className="flex gap-2">{u.roles.map((r: string) => <Badge key={r} tone={r.includes("ADMIN") ? "amber" : "blue"}>{r}</Badge>)}<Badge tone={u.status === "ACTIVE" ? "green" : "red"}>{u.status}</Badge></div></div>)}</div></div></div>; }
