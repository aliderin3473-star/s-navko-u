import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadClientQuestions } from "@/lib/questions";
import { MockRunner } from "@/components/MockRunner";

export default async function Deneme({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireProfile();
  const mock = await db.mockExam.findFirst({ where: { id, OR: [{ ownerId: null }, { ownerId: user.id }] },
    include: { questions: { orderBy: { order: "asc" }, select: { questionId: true } }, results: { where: { userId: user.id }, select: { id: true }, take: 1 } } });
  if (!mock) notFound();
  if (mock.results.length) redirect(`/denemeler/sonuc/${mock.results[0].id}`);
  const questions = await loadClientQuestions(mock.questions.map((q) => q.questionId));
  return <MockRunner mockId={mock.id} title={mock.title} durationMin={mock.durationMin} questions={questions} />;
}
