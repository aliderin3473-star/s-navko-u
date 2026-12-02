import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { examSubjectIds } from "@/lib/questions";
import { QuestionFilter } from "@/components/QuestionFilter";

export default async function Sorular() {
  const { user, profile } = await requireProfile();
  const ids = await examSubjectIds(profile.examId);
  const subjects = await db.subject.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, topics: { orderBy: { order: "asc" }, select: { id: true, name: true } } } });
  const [fav, later] = await Promise.all([
    db.bookmark.count({ where: { userId: user.id, kind: "FAVORITE" } }),
    db.bookmark.count({ where: { userId: user.id, kind: "LATER" } }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="h1">Soru Bankası</h1>
      <div className="grid grid-cols-3 gap-2">
        <Link href="/coz?count=20" className="btn-ghost flex-col !py-3 text-xs">🎲<span>Hızlı 20</span></Link>
        <Link href="/coz?mode=favorite&count=50" className="btn-ghost flex-col !py-3 text-xs">⭐<span>Favoriler ({fav})</span></Link>
        <Link href="/coz?mode=later&count=50" className="btn-ghost flex-col !py-3 text-xs">🕒<span>Sonra ({later})</span></Link>
      </div>
      <QuestionFilter subjects={subjects} />
    </div>
  );
}
