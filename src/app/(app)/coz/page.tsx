import Link from "next/link";
import { Difficulty } from "@prisma/client";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { pickQuestions, type Mode } from "@/lib/questions";
import { Solver } from "@/components/Solver";

const MODES: Mode[] = ["random", "unsolved", "wrong", "review", "favorite", "later", "solved"];

export default async function Coz({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { user, profile } = await requireProfile();
  const mode = MODES.includes(sp.mode as Mode) ? (sp.mode as Mode) : "random";
  const difficulty = Object.values(Difficulty).includes(sp.difficulty as Difficulty) ? (sp.difficulty as Difficulty) : undefined;
  const questions = await pickQuestions(user.id, profile.examId, {
    subjectId: sp.subjectId || undefined, topicId: sp.topicId || undefined, difficulty, mode, count: Number(sp.count) || 10,
  });
  if (!questions.length)
    return (
      <div className="card space-y-3 text-center">
        <p className="text-4xl">🔎</p><p className="font-semibold">Bu filtrelere uygun soru bulunamadı.</p>
        <p className="text-sm text-muted">Filtreleri genişletmeyi dene.</p>
        <Link href="/sorular" className="btn-primary">Filtrelere dön</Link>
      </div>
    );
  const bm = await db.bookmark.findMany({ where: { userId: user.id, questionId: { in: questions.map((q) => q.id) } }, select: { questionId: true, kind: true } });
  const timer = Math.min(Math.max(Number(sp.timer) || 0, 0), 300);
  return <Solver questions={questions} bookmarks={bm} timerMin={timer} />;
}
