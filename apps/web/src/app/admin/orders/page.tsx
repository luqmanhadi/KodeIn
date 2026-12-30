"use client";
import { useEffect, useState } from "react";
import { api, idr, dateID } from "@/lib/api";
import { Badge } from "@/components/ui";
export default function AdminOrders() { const [items, setItems] = useState<any[]>([]); useEffect(() => { api("/admin/orders").then(setItems).catch(() => {}); }, []); return <div><p className="eyebrow">Commerce operations</p><h1 className="mt-2 text-3xl font-bold">Orders</h1><div className="card mt-8 overflow-hidden"><div className="divide-y">{items.map((o) => <div className="flex flex-wrap items-center justify-between gap-3 p-4" key={o.id}><div><p className="text-xs text-slate-400">{o.orderNumber} · {dateID(o.createdAt)}</p><p className="mt-1 font-semibold">{o.user?.name} · {o.items?.[0]?.itemName}</p></div><div className="flex items-center gap-3"><strong>{idr(o.totalAmount)}</strong><Badge tone={o.status === "PAID" ? "green" : "amber"}>{o.status}</Badge></div></div>)}</div></div></div>; }
