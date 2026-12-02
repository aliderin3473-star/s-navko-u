"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { review } from "@/lib/srs";
import { storeUpload } from "@/app/actions/library";

const topicOrNull = (v: FormDataEntryValue | null) => (v ? String(v) : null);

export async function saveNote(fd: FormData) {
  const user = await requireUser();
  const d = z.object({ title: z.string().trim().min(1).max(200), body: z.string().max(50000) }).parse({ title: fd.get("title"), body: fd.get("body") ?? "" });
  const data = { ...d, topicId: topicOrNull(fd.get("topicId")), important: fd.get("important") === "on" };
  const id = fd.get("id") ? String(fd.get("id")) : null;
  const files = (fd.getAll("images") as File[]).filter((f) => f && f.size > 0).slice(0, 5);
  const newImages: string[] = [];
  for (const f of files) newImages.push((await storeUpload(user.id, f, ["IMAGE"])).id);
  if (id) {
    const n = await db.note.findFirst({ where: { id, userId: user.id }, select: { images: true } });
    if (n) await db.note.update({ where: { id }, data: { ...data, images: [...n.images, ...newImages].slice(-10) } });
  } else await db.note.create({ data: { ...data, images: newImages, userId: user.id } });
  revalidatePath("/notlar");
  redirect("/notlar");
}

export async function deleteNote(id: string) {
  const user = await requireUser();
  await db.note.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/notlar");
}

export async function toggleImportant(id: string) {
  const user = await requireUser();
  const n = await db.note.findFirst({ where: { id, userId: user.id } });
  if (n) await db.note.update({ where: { id }, data: { important: !n.important } });
  revalidatePath("/notlar");
}

export async function saveCard(fd: FormData) {
  const user = await requireUser();
  const d = z.object({ front: z.string().trim().min(1).max(2000), back: z.string().trim().min(1).max(4000) }).parse({ front: fd.get("front"), back: fd.get("back") });
  await db.flashcard.create({ data: { ...d, topicId: topicOrNull(fd.get("topicId")), userId: user.id } });
  revalidatePath("/kartlar");
}

export async function deleteCard(id: string) {
  const user = await requireUser();
  await db.flashcard.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/kartlar");
}

// "Öğrendim" → aralık büyür; "Tekrar etmeliyim" → aynı gün tekrar.
export async function reviewCard(id: string, known: boolean) {
  const user = await requireUser();
  const c = await db.flashcard.findFirst({ where: { id, userId: user.id } });
  if (!c) return;
  const { easeFactor, intervalDays, streak, nextReviewAt } = review(c, known);
  await db.flashcard.update({ where: { id }, data: { easeFactor, intervalDays, streak, nextReviewAt } });
}
