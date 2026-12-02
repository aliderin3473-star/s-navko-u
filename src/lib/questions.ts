import "server-only";
import { Prisma, Difficulty } from "@prisma/client";
import { db } from "./db";

export type Mode = "random" | "unsolved" | "wrong" | "review" | "favorite" | "later" | "solved";
export type Filters = { subjectId?: string; topicId?: string; difficulty?: Difficulty; count?: number; mode?: Mode };

// İstemciye giden soru: doğru cevap ve açıklama İÇERMEZ.
export type ClientQuestion = {
  id: string; type: string; difficulty: string; stem: string; imageUrl: string | null;
  topic: string; subject: string; source: string; origin: string;
  options: { id: string; label: string; text: string }[];
};

export async function examSubjectIds(examId: string) {
  return (await db.examSubject.findMany({ where: { examId }, select: { subjectId: true } })).map((x) => x.subjectId);
}

export async function pickQuestions(userId: string, examId: string, f: Filters): Promise<ClientQuestion[]> {
  const count = Math.min(Math.max(f.count ?? 10, 1), 100);
  const where: Prisma.QuestionWhereInput = {
    isActive: true,
    topic: f.topicId ? { id: f.topicId } : { subjectId: f.subjectId ?? { in: await examSubjectIds(examId) } },
    ...(f.difficulty && { difficulty: f.difficulty }),
  };
  switch (f.mode) {
    case "unsolved": where.attempts = { none: { userId } }; break;
    case "solved": where.attempts = { some: { userId } }; break;
    case "wrong": where.wrongAnswers = { some: { userId, mastered: false } }; break;
    case "review": where.wrongAnswers = { some: { userId, mastered: false, nextReviewAt: { lte: new Date() } } }; break;
    case "favorite": where.bookmarks = { some: { userId, kind: "FAVORITE" } }; break;
    case "later": where.bookmarks = { some: { userId, kind: "LATER" } }; break;
  }
  // Rastgele seçim: yalnızca id'ler çekilir (hafif). Havuz büyükse rastgele bir başlangıç noktasından
  // 2000'lik pencere alınır; böylece tüm havuz zamanla eşit kapsanır ve tüm tablo belleğe alınmaz.
  const WINDOW = 2000;
  const total = await db.question.count({ where });
  const skip = total > WINDOW ? Math.floor(Math.random() * (total - WINDOW + 1)) : 0;
  const ids = (await db.question.findMany({ where, select: { id: true }, orderBy: { id: "asc" }, skip, take: WINDOW })).map((q) => q.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return loadClientQuestions(ids.slice(0, count));
}

const clientSelect = {
  id: true, type: true, difficulty: true, stem: true, imageUrl: true, source: true, origin: true,
  topic: { select: { name: true, subject: { select: { name: true } } } },
  options: { select: { id: true, label: true, text: true }, orderBy: { label: "asc" } },
} satisfies Prisma.QuestionSelect;

// Verilen sırayı koruyarak soruları cevapsız (istemciye güvenli) biçimde yükler.
export async function loadClientQuestions(ids: string[]): Promise<ClientQuestion[]> {
  const rows = await db.question.findMany({ where: { id: { in: ids } }, select: clientSelect });
  const order = new Map(ids.map((id, i) => [id, i]));
  return rows.sort((a, b) => order.get(a.id)! - order.get(b.id)!).map((q) => ({
    id: q.id, type: q.type, difficulty: q.difficulty, stem: q.stem, imageUrl: q.imageUrl, source: q.source, origin: q.origin,
    topic: q.topic.name, subject: q.topic.subject.name, options: q.options,
  }));
}
