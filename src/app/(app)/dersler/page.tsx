import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { examSubjectIds } from "@/lib/questions";
import { Bar, pct } from "@/components/ui";

export default async function Dersler() {
  const { user, profile } = await requireProfile();
  const ids = await examSubjectIds(profile.examId);
  const subjects = await db.subject.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, _count: { select: { topics: true } },
      topics: { select: { progress: { where: { userId: user.id, status: "DONE" }, select: { status: true } } } } },
  });
  subjects.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return (
    <div className="space-y-4">
      <h1 className="h1">Dersler</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {subjects.map((s) => {
          const done = s.topics.filter((t) => t.progress.length).length;
          return (
            <Link key={s.id} href={`/dersler/${s.id}`} className="card space-y-2 hover:border-brand">
              <div className="flex justify-between"><span className="font-semibold">{s.name}</span><span className="text-xs text-muted">{done}/{s._count.topics} konu</span></div>
              <Bar value={pct(done, s._count.topics)} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
