import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "./db";

// Sınav/ders yapısı nadiren değişir: önbelleğe alınır.
export const getExamCatalog = unstable_cache(async () => {
  const exams = await db.exam.findMany({
    orderBy: { name: "asc" },
    include: { subjects: { orderBy: { order: "asc" }, include: { subject: { select: { id: true, name: true } } } } },
  });
  return exams.map((e) => ({ id: e.id, code: e.code, name: e.name, subjects: e.subjects.map((s) => s.subject) }));
}, ["exam-catalog"], { revalidate: 3600, tags: ["catalog"] });

export const getExamTopics = unstable_cache(async (examId: string) => {
  const subs = await db.examSubject.findMany({ where: { examId }, orderBy: { order: "asc" },
    select: { subject: { select: { id: true, name: true, topics: { orderBy: { order: "asc" }, select: { id: true, name: true } } } } } });
  return subs.map((s) => s.subject);
}, ["exam-topics"], { revalidate: 3600, tags: ["catalog"] });
