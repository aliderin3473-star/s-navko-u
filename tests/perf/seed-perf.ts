// Performans test verisi: ayrı veritabanında çalıştırın (DATABASE_URL=...sinav_perf).
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const Q = Number(process.env.PERF_Q ?? 50000), U = Number(process.env.PERF_U ?? 500), A = Number(process.env.PERF_A ?? 500);
async function main() {
  if (!process.env.DATABASE_URL?.includes("perf")) throw new Error("Güvenlik: yalnızca adında 'perf' geçen veritabanında çalışır");
  const topics = await db.topic.findMany({ select: { id: true } });
  const exam = await db.exam.findUniqueOrThrow({ where: { code: "YKS" } });
  console.time("questions");
  for (let i = 0; i < Q; i += 1000) {
    const rows = Array.from({ length: Math.min(1000, Q - i) }, (_, k) => ({ id: `pq${i + k}`, topicId: topics[(i + k) % topics.length].id, stem: `Perf sorusu ${i + k}`, explanation: "x", source: "perf", difficulty: (["EASY", "MEDIUM", "HARD"] as const)[(i + k) % 3] }));
    await db.question.createMany({ data: rows });
    await db.questionOption.createMany({ data: rows.flatMap((r) => ["A", "B", "C", "D"].map((l, j) => ({ questionId: r.id, label: l, text: l, isCorrect: j === 1 }))) });
  }
  console.timeEnd("questions");
  console.time("users+attempts");
  for (let u = 0; u < U; u++) {
    const user = await db.user.create({ data: { id: `pu${u}`, name: `Perf ${u}`, email: `perf${u}@ex.com`, passwordHash: "x", profiles: { create: { examId: exam.id } } } });
    await db.questionAttempt.createMany({ data: Array.from({ length: A }, (_, k) => ({ userId: user.id, questionId: `pq${(u * 97 + k * 13) % Q}`, isCorrect: k % 3 !== 0, selected: [], timeSpentSec: 40, createdAt: new Date(Date.now() - (k % 30) * 86400000) })) });
    await db.wrongAnswer.createMany({ data: Array.from({ length: 50 }, (_, k) => ({ userId: user.id, questionId: `pq${(u * 97 + k * 39) % Q}`, givenAnswer: [] })), skipDuplicates: true });
  }
  console.timeEnd("users+attempts");
}
main().finally(() => db.$disconnect());
