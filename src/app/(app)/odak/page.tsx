import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { getExamTopics } from "@/lib/exams";
import { startOfDay } from "@/lib/stats";
import { Pomodoro } from "@/components/Pomodoro";
import { Stat } from "@/components/ui";

const DAY = 86400000;
export default async function Odak() {
  const { user, profile } = await requireProfile();
  const today = startOfDay(), w = new Date(today.getTime() - 6 * DAY);
  const [subjects, sessions] = await Promise.all([
    getExamTopics(profile.examId),
    db.studySession.findMany({ where: { userId: user.id, kind: "POMODORO", createdAt: { gte: new Date(today.getTime() - 29 * DAY) } }, orderBy: { createdAt: "desc" } }),
  ]);
  const topics = subjects.flatMap((s) => s.topics.map((t) => ({ ...t, subject: s.name })));
  const tName = new Map(topics.map((t) => [t.id, `${t.subject} · ${t.name}`]));
  const sum = (from: Date) => sessions.filter((s) => s.createdAt >= from).reduce((a, s) => a + s.minutes, 0);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(w.getTime() + i * DAY); return { d, m: sessions.filter((s) => startOfDay(s.createdAt).getTime() === d.getTime()).reduce((a, s) => a + s.minutes, 0) }; });
  const max = Math.max(...week.map((x) => x.m), 1);
  return (
    <div className="space-y-4">
      <h1 className="h1">Odaklanma</h1>
      <Pomodoro topics={topics} />
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Bugün" value={`${sum(today)} dk`} sub={`${sessions.filter((s) => s.createdAt >= today).length} oturum`} />
        <Stat label="Bu hafta" value={`${sum(w)} dk`} /><Stat label="30 gün" value={`${Math.round(sum(new Date(0)) / 6) / 10} sa`} />
      </div>
      <section className="card">
        <h2 className="mb-3 font-semibold">Haftalık odak süresi</h2>
        <div className="flex h-28 items-end gap-2">{week.map(({ d, m }) => (
          <div key={d.getTime()} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] text-muted">{m || ""}</span>
            <div className="w-full rounded-t-lg bg-gradient-to-t from-orange-500 to-amber-400" style={{ height: `${Math.max(3, (m / max) * 80)}%` }} />
            <span className="text-[10px] text-muted">{d.toLocaleDateString("tr-TR", { weekday: "short" })}</span>
          </div>))}</div>
      </section>
      <section className="card space-y-1.5">
        <h2 className="font-semibold">Çalışma geçmişi</h2>
        {!sessions.length && <p className="text-sm text-muted">Henüz odak oturumu yok.</p>}
        {sessions.slice(0, 15).map((s) => (
          <div key={s.id} className="flex justify-between text-sm"><span className="text-muted">{s.createdAt.toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            <span className="truncate px-2">{s.topicId ? tName.get(s.topicId) ?? "" : "Genel çalışma"}</span><b>{s.minutes} dk</b></div>
        ))}
      </section>
    </div>
  );
}
