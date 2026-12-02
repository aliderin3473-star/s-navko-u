"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireProfile } from "@/lib/auth";
import { examSubjectIds } from "@/lib/questions";
import { recordAnswer } from "@/lib/answers";
import { calcNet, isAnswerCorrect, scoreBySubject } from "@/lib/srs";
import { awardAchievements } from "@/lib/gamification";
import { mockQuota } from "@/lib/billing";

// Sınavın derslerinden dengeli dağılımla kişisel deneme oluşturur.
export async function createMock(fd: FormData) {
  const { user, profile } = await requireProfile();
  if (!(await mockQuota(user.id)).ok) redirect("/denemeler?hata=kota");
  const count = z.coerce.number().int().min(5).max(120).parse(fd.get("count") ?? 20);
  const ids = await examSubjectIds(profile.examId);
  const pools = await Promise.all(ids.map(async (sid) => {
    const qs = (await db.question.findMany({ where: { isActive: true, topic: { subjectId: sid } }, select: { id: true }, take: 1000 })).map((q) => q.id);
    for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; }
    return qs;
  }));
  const chosen: string[] = [];
  while (chosen.length < count && pools.some((p) => p.length)) for (const p of pools) { const id = p.shift(); if (id && chosen.length < count) chosen.push(id); }
  if (!chosen.length) redirect("/denemeler?hata=soru-yok");
  const n = await db.mockExam.count({ where: { ownerId: user.id, examId: profile.examId } });
  const mock = await db.mockExam.create({
    data: {
      examId: profile.examId, ownerId: user.id, title: `${profile.exam.code} Kişisel Deneme ${n + 1}`,
      durationMin: Math.max(5, Math.round((profile.exam.durationMin / 120) * chosen.length)),
      questions: { create: chosen.map((questionId, order) => ({ questionId, order })) },
    },
  });
  redirect(`/denemeler/${mock.id}`);
}

export async function submitMock(mockId: string, answers: Record<string, string[]>, durationSec: number) {
  const { user } = await requireProfile();
  const mock = await db.mockExam.findFirst({
    where: { id: mockId, OR: [{ ownerId: null }, { ownerId: user.id }] },
    include: { exam: true, questions: { orderBy: { order: "asc" }, include: { question: { select: { id: true, options: { select: { id: true, isCorrect: true } }, topic: { select: { subject: { select: { id: true, name: true } } } } } } } } },
  });
  if (!mock) throw new Error("Deneme bulunamadı");
  const ans = z.record(z.string(), z.array(z.string()).max(10)).parse(answers);
  const items = mock.questions.map(({ question: q }) => {
    const sel = ans[q.id] ?? [];
    const state = !sel.length ? "B" : isAnswerCorrect(sel, q.options.filter((o) => o.isCorrect).map((o) => o.id)) ? "C" : "W";
    return { q, sel, state: state as "C" | "W" | "B", subjectId: q.topic.subject.id, name: q.topic.subject.name };
  });
  const by = scoreBySubject(items, mock.exam.wrongPenalty);
  const correct = items.filter((i) => i.state === "C").length, wrong = items.filter((i) => i.state === "W").length;
  const result = await db.mockExamResult.create({
    data: { userId: user.id, mockExamId: mock.id, correct, wrong, blank: items.length - correct - wrong,
      net: calcNet(correct, wrong, mock.exam.wrongPenalty), bySubject: by, durationSec: Math.min(Math.max(0, Math.round(durationSec)), 6 * 3600) },
  });
  const per = items.length ? durationSec / items.length : 0;
  for (const it of items) if (it.state !== "B") await recordAnswer(user.id, it.q, it.sel, per, result.id);
  await awardAchievements(user.id);
  redirect(`/denemeler/sonuc/${result.id}`);
}
