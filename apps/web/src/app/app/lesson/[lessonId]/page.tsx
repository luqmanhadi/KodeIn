"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { PointToast } from "@/components/learning-interactions";

function youtubeEmbed(url?: string | null) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    let id = parsed.searchParams.get("v");
    if (parsed.hostname === "youtu.be") id = parsed.pathname.slice(1);
    if (parsed.pathname.startsWith("/embed/")) id = parsed.pathname.split("/")[2];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  } catch { return null; }
}

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>(); const search = useSearchParams();
  const [lesson, setLesson] = useState<any>(); const [error, setError] = useState(""); const [saved, setSaved] = useState(false); const [points, setPoints] = useState(0);
  useEffect(() => { api(`/learning/lessons/${lessonId}`).then(setLesson).catch((e) => setError(e.message)); }, [lessonId]);
  async function complete() { const wasComplete = lesson.progress?.status === "COMPLETED" || saved; await api(`/learning/lessons/${lessonId}/progress`, { method: "POST", body: JSON.stringify({ completed: true }) }); setSaved(true); if (!wasComplete) setPoints(10); }
  if (error) return <div className="card p-8 text-red-600">{error}</div>;
  if (!lesson) return <p>Memuat lesson...</p>;
  const embed = lesson.type === "VIDEO" ? youtubeEmbed(lesson.videoUrl) : null;
  return <div className="mx-auto max-w-4xl">{points > 0 && <PointToast points={points} onClose={() => setPoints(0)} />}<Link href={`/app/my-learning/${search.get("enrollment") || ""}`} className="text-sm font-semibold text-brand-600">← Kembali ke curriculum</Link><div className="card mt-5 overflow-hidden">{lesson.type === "VIDEO" && embed ? <div className="aspect-video bg-black"><iframe className="h-full w-full" src={embed} title={lesson.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div> : <div className="flex aspect-video items-center justify-center bg-slate-950 text-center text-white"><div><span className="text-5xl">{lesson.type === "VIDEO" ? "▶" : "▤"}</span><p className="mt-4 text-sm text-slate-400">{lesson.type === "VIDEO" ? "URL YouTube belum diatur" : "Materi lesson"}</p></div></div>}<div className="p-6 sm:p-8"><p className="eyebrow">{lesson.type}</p><h1 className="mt-2 text-3xl font-bold">{lesson.title}</h1>{lesson.contentBody && <div className="mt-6 whitespace-pre-wrap text-slate-600">{lesson.contentBody}</div>}{lesson.attachmentUrl && <a className="mt-6 inline-flex font-semibold text-brand-600" href={lesson.attachmentUrl} target="_blank" rel="noreferrer">Download attachment →</a>}<div className="mt-8 flex items-center justify-between border-t pt-5"><span className="text-sm text-slate-500">{saved || lesson.progress?.status === "COMPLETED" ? "Lesson selesai · +10 points ✓" : "Tandai setelah selesai belajar"}</span><button onClick={complete} className="btn-primary">Tandai selesai</button></div></div></div></div>;
}
