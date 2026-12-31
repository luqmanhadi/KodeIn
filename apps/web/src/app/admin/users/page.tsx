"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui";

export default function AdminUsers() {
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    try { setItems(await api<any[]>("/admin/users")); setError(""); }
    catch (e: any) { setError(e.message || "Gagal memuat user."); }
  }
  useEffect(() => { load(); }, []);

  async function changeRole(userId: string, roleCode: string, action: "ADD" | "REMOVE") {
    setBusy(`${userId}:${roleCode}:${action}`); setError("");
    try {
      await api(`/admin/users/${userId}/roles`, { method: "POST", body: JSON.stringify({ roleCode, action }) });
      await load();
    } catch (e: any) { setError(e.message || "Role gagal diubah."); }
    finally { setBusy(""); }
  }

  return <div>
    <p className="eyebrow">Identity & access</p>
    <h1 className="mt-2 text-3xl font-bold">Users & Roles</h1>
    <p className="mt-2 text-slate-500">Promosikan user menjadi tutor agar bisa di-assign ke cohort.</p>
    {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="card mt-8 overflow-hidden"><div className="divide-y">{items.map((u) => {
      const isTutor = u.roles.includes("TUTOR");
      return <div className="flex flex-wrap items-center justify-between gap-4 p-4" key={u.id}>
        <div><p className="font-semibold">{u.name}</p><p className="text-sm text-slate-500">{u.email}</p><div className="mt-2 flex flex-wrap gap-2">{u.roles.map((r: string) => <Badge key={r} tone={r.includes("ADMIN") ? "amber" : "blue"}>{r}</Badge>)}<Badge tone={u.status === "ACTIVE" ? "green" : "red"}>{u.status}</Badge></div></div>
        <button className={isTutor ? "btn-secondary" : "btn-primary"} disabled={busy !== ""} onClick={() => changeRole(u.id, "TUTOR", isTutor ? "REMOVE" : "ADD")}>{busy.startsWith(`${u.id}:TUTOR`) ? "Menyimpan..." : isTutor ? "Hapus role tutor" : "Jadikan tutor"}</button>
      </div>;
    })}</div></div>
  </div>;
}
