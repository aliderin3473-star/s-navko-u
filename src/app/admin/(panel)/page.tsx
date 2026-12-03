import Link from "next/link";
import { db } from "@/lib/db";
import { Stat } from "@/components/ui";
import { startOfDay } from "@/lib/stats";

const DAY = 86400000;
export default async function Admin() {
  const today = startOfDay(), d7 = new Date(today.getTime() - 6 * DAY), d30 = new Date(today.getTime() - 29 * DAY);
  const [students, newStudents, premium, questions, inactiveQ, attempts7, reports, feedback, active, byOrigin] = await Promise.all([
    db.user.count({ where: { role: "STUDENT" } }),
    db.user.count({ where: { role: "STUDENT", createdAt: { gte: d7 } } }),
    db.subscription.findMany({ where: { plan: "PREMIUM", endsAt: { gt: new Date() } }, distinct: ["userId"], select: { userId: true } }),
    db.question.count({ where: { isActive: true } }), db.question.count({ where: { isActive: false } }),
    db.questionAttempt.count({ where: { createdAt: { gte: d7 } } }),
    db.questionReport.count({ where: { resolved: false } }), db.feedback.count({ where: { resolved: false } }),
    db.$queryRaw<{ d: Date; users: bigint; attempts: bigint }[]>`SELECT date_trunc('day', "createdAt") d, COUNT(DISTINCT "userId") users, COUNT(*) attempts FROM "QuestionAttempt" WHERE "createdAt" >= ${d30} GROUP BY 1 ORDER BY 1`,
    db.question.groupBy({ by: ["origin"], _count: true }),
  ]);
  const max = Math.max(...active.map((a) => Number(a.users)), 1);
  const ORIGIN: Record<string, string> = { PAST_EXAM: "Çıkmış", ORIGINAL: "Özgün", AI_GENERATED: "AI" };
  return (
    <>
      <h1 className="h1">Pano</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Öğrenci" value={students} sub={`+${newStudents} son 7 gün`} /><Stat label="Premium" value={premium.length} sub={`%${students ? Math.round((premium.length / students) * 100) : 0} dönüşüm`} />
        <Stat label="Aktif soru" value={questions} sub={`${inactiveQ} pasif · ${byOrigin.map((o) => `${ORIGIN[o.origin]} ${o._count}`).join(" · ")}`} /><Stat label="Çözüm (7 gün)" value={attempts7} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/admin/geri-bildirim" className="card hover:border-brand"><p className="text-sm text-muted">Açık hatalı soru raporu</p><p className="text-2xl font-bold text-bad">{reports}</p></Link>
        <Link href="/admin/geri-bildirim" className="card hover:border-brand"><p className="text-sm text-muted">Açık kullanıcı geri bildirimi</p><p className="text-2xl font-bold">{feedback}</p></Link>
      </div>
      <section className="card">
        <h2 className="mb-3 font-semibold">Günlük aktif öğrenci (30 gün)</h2>
        {!active.length ? <p className="text-sm text-muted">Henüz aktivite yok.</p> : (
          <div className="flex h-32 items-end gap-1">{active.map((a) => (
            <div key={String(a.d)} className="flex-1 rounded-t bg-indigo-400" style={{ height: `${Math.max(4, (Number(a.users) / max) * 100)}%` }} title={`${new Date(a.d).toLocaleDateString("tr-TR")}: ${a.users} öğrenci, ${a.attempts} çözüm`} />
          ))}</div>
        )}
      </section>
      <p className="text-xs text-muted">Yapay zekâ kullanım ve maliyet istatistikleri, AI modülü etkinleştirildiğinde burada görünecek.</p>
    </>
  );
}
