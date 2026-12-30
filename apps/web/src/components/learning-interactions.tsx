"use client";
import { useEffect, useState } from "react";
import { Progress } from "@/components/ui";

const TOUR_KEY = "kodein.learning-tour.v1";

export function FirstLoginTour() {
  const [open, setOpen] = useState(false); const [step, setStep] = useState(0);
  const steps = [["Dashboard", "Lihat ringkasan class, progress, dan langkah belajar berikutnya."], ["My Learning", "Semua class yang kamu ikuti tersimpan di sini."], ["Points & milestone", "Setiap lesson yang selesai menambah point dan mendekatkanmu ke target class."]];
  useEffect(() => { if (window.localStorage.getItem(TOUR_KEY) !== "done") setOpen(true); }, []);
  const close = () => { window.localStorage.setItem(TOUR_KEY, "done"); setOpen(false); };
  if (!open) return null; const current = steps[step];
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-4 sm:items-center"><div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"><div className="flex items-center justify-between"><span className="eyebrow">Quick tour · {step + 1}/{steps.length}</span><button onClick={close} className="text-sm text-slate-400">Skip</button></div><div className="mt-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-2xl text-brand-600">{step === 0 ? "⌂" : step === 1 ? "▣" : "✦"}</div><h2 className="mt-5 text-2xl font-bold">{current[0]}</h2><p className="mt-2 leading-7 text-slate-500">{current[1]}</p><div className="mt-8 flex gap-1.5">{steps.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand-600" : "bg-slate-200"}`} />)}</div><button onClick={() => step === steps.length - 1 ? close() : setStep(step + 1)} className="btn-primary mt-7 w-full">{step === steps.length - 1 ? "Mulai belajar" : "Lanjut"}</button></div></div>;
}

export function PointProgress({ completed, total, compact = false }: { completed: number; total: number; compact?: boolean }) {
  const max = Math.max(total * 10, 10); const points = Math.min(completed * 10, max); const percent = Math.round((points / max) * 100); const remaining = Math.max(max - points, 0); const next = [100, 250, 500, 750, 1000].find((target) => target > points) ?? max;
  return <div className={compact ? "" : "rounded-2xl bg-brand-50 p-4"}><div className="flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-brand-600">Learning points</p><p className="mt-1 text-2xl font-bold text-slate-900">{points} <span className="text-sm font-medium text-slate-500">/ {max}</span></p></div><p className="text-sm font-semibold text-brand-700">{percent}%</p></div><div className="mt-3"><Progress value={percent} /></div>{!compact && <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500"><span>{remaining} point lagi menuju maksimum</span><span>Milestone berikutnya: {Math.min(next, max)} pts</span></div>}</div>;
}

export function PointToast({ points, onClose }: { points: number; onClose: () => void }) { useEffect(() => { const timer = window.setTimeout(onClose, 4200); return () => window.clearTimeout(timer); }, [onClose]); return <div className="fixed bottom-5 right-5 z-50 w-[min(360px,calc(100vw-2.5rem))] rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-700">+{points}</span><div><p className="font-bold">Point bertambah!</p><p className="mt-1 text-sm text-slate-500">Mantap. Kamu makin dekat dengan milestone berikutnya.</p></div><button onClick={onClose} className="ml-auto text-slate-400">×</button></div></div>; }
