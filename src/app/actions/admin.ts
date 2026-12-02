"use server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseCSV, validateRows, type ImportRow, type ImportIssue } from "@/lib/importer";
import { storeUpload } from "@/app/actions/library";
import { storage } from "@/lib/storage";

// Her yönetici işlemi: yetki kontrolü + sistem logu
async function admin(action: string, meta?: Prisma.InputJsonValue) {
  const u = await requireAdmin();
  await db.adminLog.create({ data: { userId: u.id, action, meta } });
  return u;
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const name = z.string().trim().min(1, "Ad boş olamaz").max(120);
const catalogChanged = () => { revalidateTag("catalog"); revalidatePath("/admin/icerik"); };

// ---------- İçerik (sınav / ders / konu / alt konu) ----------
export async function createExam(fd: FormData) {
  const d = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_]{2,20}$/, "Kod: 2-20 harf/rakam"), name, durationMin: z.coerce.number().int().min(10).max(600), wrongPenalty: z.coerce.number().min(0).max(1) }).parse(Object.fromEntries(fd));
  await admin("exam.create", d);
  await db.exam.create({ data: d });
  catalogChanged();
}
export async function updateExam(id: string, fd: FormData) {
  const d = z.object({ name, durationMin: z.coerce.number().int().min(10).max(600), wrongPenalty: z.coerce.number().min(0).max(1) }).parse(Object.fromEntries(fd));
  await admin("exam.update", { id, ...d });
  await db.exam.update({ where: { id }, data: d });
  catalogChanged();
}
export async function addSubjectToExam(examId: string, fd: FormData) {
  const n = name.parse(fd.get("name"));
  await admin("subject.add", { examId, name: n });
  const s = await db.subject.upsert({ where: { name: n }, update: {}, create: { name: n } });
  const order = await db.examSubject.count({ where: { examId } });
  await db.examSubject.upsert({ where: { examId_subjectId: { examId, subjectId: s.id } }, update: {}, create: { examId, subjectId: s.id, order } });
  catalogChanged();
}
export async function removeSubjectFromExam(examId: string, subjectId: string) {
  await admin("subject.remove", { examId, subjectId });
  await db.examSubject.delete({ where: { examId_subjectId: { examId, subjectId } } });
  catalogChanged();
}
export async function renameSubject(id: string, fd: FormData) {
  const n = name.parse(fd.get("name"));
  await admin("subject.rename", { id, name: n });
  await db.subject.update({ where: { id }, data: { name: n } });
  catalogChanged();
}
export async function createTopic(subjectId: string, fd: FormData) {
  const n = name.parse(fd.get("name"));
  await admin("topic.create", { subjectId, name: n });
  await db.topic.create({ data: { subjectId, name: n, order: await db.topic.count({ where: { subjectId } }) } });
  catalogChanged();
}
export async function updateTopic(id: string, fd: FormData) {
  const d = { name: name.parse(fd.get("name")), content: z.string().max(100000).parse(fd.get("content") ?? "") || null, order: z.coerce.number().int().min(0).max(999).parse(fd.get("order") ?? 0) };
  await admin("topic.update", { id, name: d.name });
  await db.topic.update({ where: { id }, data: d });
  catalogChanged();
}
// Sorusu olan konu silinmez (öğrenci geçmişini korumak için)
export async function deleteTopic(id: string) {
  await admin("topic.delete", { id });
  if (await db.question.count({ where: { topicId: id } })) throw new Error("Bu konuda soru var; önce soruları taşıyın veya pasifleştirin.");
  await db.topic.delete({ where: { id } });
  catalogChanged();
}
export async function createSubtopic(topicId: string, fd: FormData) {
  const n = name.parse(fd.get("name"));
  await admin("subtopic.create", { topicId, name: n });
  await db.subtopic.create({ data: { topicId, name: n, order: await db.subtopic.count({ where: { topicId } }) } });
  catalogChanged();
}
export async function deleteSubtopic(id: string) {
  await admin("subtopic.delete", { id });
  await db.question.updateMany({ where: { subtopicId: id }, data: { subtopicId: null } });
  await db.subtopic.delete({ where: { id } });
  catalogChanged();
}

// ---------- Sorular ----------
const QSchema = z.object({
  topicId: z.string().min(1, "Konu seçin"), subtopicId: z.string().optional(), type: z.enum(["SINGLE", "MULTI", "TRUE_FALSE"]), difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  stem: z.string().trim().min(5, "Soru metni çok kısa").max(10000), explanation: z.string().trim().min(1, "Açıklama zorunlu").max(20000),
  source: z.string().trim().min(1, "Kaynak zorunlu").max(300), origin: z.enum(["PAST_EXAM", "ORIGINAL", "AI_GENERATED"]), license: z.string().trim().max(300).optional(),
  imageUrl: z.union([z.literal(""), z.string().url().startsWith("https://", "Görsel https olmalı")]).optional(),
});
export type QState = { error?: string } | undefined;
export async function saveQuestion(_: QState, fd: FormData): Promise<QState> {
  const parsed = QSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const options = ["A", "B", "C", "D", "E"].map((label) => ({ label, text: str(fd, `opt_${label}`), isCorrect: fd.getAll("correct").includes(label) })).filter((o) => o.text);
  if (options.length < 2) return { error: "En az 2 şık girin" };
  if (options.some((o, i) => o.label !== "ABCDE"[i])) return { error: "Şıkları A'dan başlayarak boşluksuz doldurun" };
  const nCorrect = options.filter((o) => o.isCorrect).length;
  if (!nCorrect) return { error: "Doğru cevabı işaretleyin" };
  if (d.type !== "MULTI" && nCorrect > 1) return { error: "Tek cevaplı soruda yalnız bir doğru olabilir" };
  const id = str(fd, "id") || null;
  const data = { ...d, subtopicId: d.subtopicId || null, license: d.license || null, imageUrl: d.imageUrl || null };
  await admin(id ? "question.update" : "question.create", { id, topicId: d.topicId });
  if (id) {
    // Şıklar değişirse eski cevap kayıtlarındaki option id'leri anlamsızlaşmasın diye: metin/doğruluk güncellenir, eksik/fazla şık eklenir/silinir
    const existing = await db.questionOption.findMany({ where: { questionId: id } });
    await db.$transaction([
      db.question.update({ where: { id }, data }),
      ...options.map((o) => { const e = existing.find((x) => x.label === o.label); return e ? db.questionOption.update({ where: { id: e.id }, data: o }) : db.questionOption.create({ data: { ...o, questionId: id } }); }),
      db.questionOption.deleteMany({ where: { questionId: id, label: { notIn: options.map((o) => o.label) } } }),
    ]);
  } else await db.question.create({ data: { ...data, options: { create: options } } });
  revalidatePath("/admin/sorular");
  redirect("/admin/sorular?kaydedildi=1");
}
export async function toggleQuestionActive(id: string) {
  await admin("question.toggle", { id });
  const q = await db.question.findUniqueOrThrow({ where: { id }, select: { isActive: true } });
  await db.question.update({ where: { id }, data: { isActive: !q.isActive } });
  revalidatePath("/admin/sorular");
}

// ---------- Toplu aktarım ----------
async function catalog() {
  const subjects = await db.subject.findMany({ select: { id: true, name: true, topics: { select: { id: true, name: true, subtopics: { select: { id: true, name: true } } } } } });
  return { subjects };
}
async function readTable(file: File): Promise<string[][]> {
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.subarray(0, 2).toString() === "PK") {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    const rows: string[][] = [];
    ws?.eachRow({ includeEmpty: false }, (r) => {
      const vals = (r.values as unknown[]).slice(1).map((v) => (v == null ? "" : typeof v === "object" && v && "text" in v ? String((v as { text: string }).text) : typeof v === "object" && v && "result" in v ? String((v as { result: unknown }).result) : String(v)));
      rows.push(vals);
    });
    return rows;
  }
  return parseCSV(buf.toString("utf8"));
}
export type Preview = { valid: ImportRow[]; errors: ImportIssue[]; warnings: ImportIssue[]; total: number } | { fatal: string } | undefined;
export async function previewImport(_: Preview, fd: FormData): Promise<Preview> {
  await requireAdmin();
  const file = fd.get("file") as File | null;
  if (!file || !file.size) return { fatal: "Dosya seçin" };
  if (file.size > 10 * 1024 * 1024) return { fatal: "Dosya en fazla 10 MB olabilir" };
  let table: string[][];
  try { table = await readTable(file); } catch { return { fatal: "Dosya okunamadı. CSV (UTF-8) veya Excel (.xlsx) yükleyin." }; }
  if (table.length > 5001) return { fatal: "Tek seferde en fazla 5000 soru aktarılabilir" };
  const cat = await catalog();
  const stems = await db.question.findMany({ where: { topicId: { in: cat.subjects.flatMap((s) => s.topics.map((t) => t.id)) } }, select: { topicId: true, stem: true } });
  const r = validateRows(table, cat, new Set(stems.map((q) => `${q.topicId}|${q.stem.trim().toLocaleLowerCase("tr-TR")}`)));
  return { ...r, total: Math.max(0, table.length - 1) };
}
// Onayda veriler yeniden doğrulanır (istemciden gelen veriye güvenilmez).
export async function commitImport(rows: ImportRow[]) {
  const u = await admin("question.import", { count: rows.length });
  const cat = await catalog();
  const topicIds = new Set(cat.subjects.flatMap((s) => s.topics.map((t) => t.id)));
  const R = z.array(z.object({ topicId: z.string(), subtopicName: z.string().nullable(), type: z.enum(["SINGLE", "MULTI", "TRUE_FALSE"]), difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
    stem: z.string().min(5).max(10000), options: z.array(z.object({ label: z.string().regex(/^[A-E]$/), text: z.string().min(1).max(2000), isCorrect: z.boolean() })).min(2).max(5),
    explanation: z.string().min(1).max(20000), source: z.string().min(1).max(300), origin: z.enum(["PAST_EXAM", "ORIGINAL"]), license: z.string().max(300).nullable(), imageUrl: z.string().url().nullable() })).max(5000);
  const data = R.parse(rows).filter((r) => topicIds.has(r.topicId) && r.options.some((o) => o.isCorrect));
  let created = 0;
  for (let i = 0; i < data.length; i += 200) {
    const chunk = data.slice(i, i + 200);
    await db.$transaction(async (tx) => {
      for (const r of chunk) {
        let subtopicId: string | null = null;
        if (r.subtopicName) subtopicId = (await tx.subtopic.upsert({ where: { topicId_name: { topicId: r.topicId, name: r.subtopicName } }, update: {}, create: { topicId: r.topicId, name: r.subtopicName } })).id;
        await tx.question.create({ data: { topicId: r.topicId, subtopicId, type: r.type, difficulty: r.difficulty, stem: r.stem, explanation: r.explanation, source: r.source, origin: r.origin, license: r.license, imageUrl: r.imageUrl, options: { create: r.options } } });
        created++;
      }
    }, { timeout: 60000 });
  }
  await db.adminLog.create({ data: { userId: u.id, action: "question.import.done", meta: { created } } });
  revalidatePath("/admin/sorular");
  return { created };
}

// ---------- Kullanıcılar ----------
export async function setRole(userId: string, role: "STUDENT" | "ADMIN") {
  const me = await admin("user.role", { userId, role });
  if (me.id === userId) throw new Error("Kendi rolünüzü değiştiremezsiniz");
  await db.user.update({ where: { id: userId }, data: { role: z.enum(["STUDENT", "ADMIN"]).parse(role) } });
  revalidatePath("/admin/kullanicilar");
}
export async function toggleDisabled(userId: string) {
  const me = await admin("user.disable", { userId });
  if (me.id === userId) throw new Error("Kendi hesabınızı askıya alamazsınız");
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { disabled: true } });
  await db.user.update({ where: { id: userId }, data: { disabled: !u.disabled } });
  revalidatePath("/admin/kullanicilar");
}
export async function grantPremium(userId: string, fd: FormData) {
  const months = z.coerce.number().int().min(1).max(36).parse(fd.get("months"));
  await admin("user.premium", { userId, months });
  const cur = await db.subscription.findFirst({ where: { userId, plan: "PREMIUM", endsAt: { gt: new Date() } }, orderBy: { endsAt: "desc" } });
  const start = cur?.endsAt ?? new Date(), end = new Date(start); end.setMonth(end.getMonth() + months);
  await db.subscription.create({ data: { userId, plan: "PREMIUM", period: "ADMIN", provider: "admin", startsAt: start, endsAt: end } });
  revalidatePath("/admin/kullanicilar");
}

// ---------- Geri bildirim / raporlar / bildirim / kaynak ----------
export async function resolveReport(id: string) { await admin("report.resolve", { id }); await db.questionReport.update({ where: { id }, data: { resolved: true } }); revalidatePath("/admin/geri-bildirim"); }
export async function resolveFeedback(id: string) { await admin("feedback.resolve", { id }); await db.feedback.update({ where: { id }, data: { resolved: true } }); revalidatePath("/admin/geri-bildirim"); }
export async function broadcast(fd: FormData) {
  const d = z.object({ title: z.string().trim().min(2).max(120), body: z.string().trim().min(2).max(500), href: z.string().trim().regex(/^(\/[^\s]*)?$/, "Bağlantı / ile başlamalı").optional(), examId: z.string().optional() }).parse(Object.fromEntries(fd));
  const u = await admin("notification.broadcast", { title: d.title, examId: d.examId || "all" });
  const users = await db.user.findMany({ where: { role: "STUDENT", disabled: false, ...(d.examId && { profiles: { some: { examId: d.examId } } }) }, select: { id: true } });
  for (let i = 0; i < users.length; i += 1000)
    await db.notification.createMany({ data: users.slice(i, i + 1000).map((x) => ({ userId: x.id, kind: "SYSTEM", title: d.title, body: d.body, href: d.href || null })) });
  await db.adminLog.create({ data: { userId: u.id, action: "notification.broadcast.done", meta: { sent: users.length } } });
  redirect(`/admin/bildirim?gonderildi=${users.length}`);
}
export async function addPlatformResource(fd: FormData) {
  const u = await admin("resource.create", { title: str(fd, "title") });
  const title = name.parse(fd.get("title")), topicId = str(fd, "topicId") || null, url = str(fd, "url"), file = fd.get("file") as File | null;
  if (file && file.size) {
    const f = await storeUpload(u.id, file, ["PDF", "AUDIO", "VIDEO", "IMAGE"]);
    await db.resource.create({ data: { userId: null, title, topicId, kind: f.kind === "IMAGE" ? "DOC" : f.kind, fileId: f.id } });
  } else {
    const link = z.string().url().startsWith("https://").parse(url);
    await db.resource.create({ data: { userId: null, title, topicId, url: link, kind: /youtube|youtu\.be|vimeo|\.mp4$/i.test(link) ? "VIDEO" : /\.mp3$/i.test(link) ? "AUDIO" : "LINK" } });
  }
  revalidatePath("/admin/kaynaklar");
}
export async function deletePlatformResource(id: string) {
  await admin("resource.delete", { id });
  const r = await db.resource.findFirst({ where: { id, userId: null }, include: { file: true } });
  if (!r) return;
  if (r.file) { await storage.remove(r.file.path); await db.uploadedFile.delete({ where: { id: r.file.id } }); } else await db.resource.delete({ where: { id } });
  revalidatePath("/admin/kaynaklar");
}
