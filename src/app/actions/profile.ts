"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const Schema = z.object({
  examId: z.string().min(1),
  examDate: z.string().optional(),
  dailyGoalMinutes: z.coerce.number().int().min(15).max(960),
  dailyGoalQuestions: z.coerce.number().int().min(5).max(1000),
  targetScore: z.string().max(60).optional(),
});

// Aynı sınav için varsa günceller, yoksa yeni sınav profili oluşturur ve aktif yapar.
export async function saveProfile(fd: FormData) {
  const user = await requireUser();
  const d = Schema.parse(Object.fromEntries(fd));
  const data = {
    examDate: d.examDate ? new Date(d.examDate) : null, dailyGoalMinutes: d.dailyGoalMinutes, dailyGoalQuestions: d.dailyGoalQuestions,
    targetScore: d.targetScore || null, strongSubjects: fd.getAll("strong").map(String), weakSubjects: fd.getAll("weak").map(String),
  };
  await db.$transaction([
    db.studentProfile.updateMany({ where: { userId: user.id }, data: { isActive: false } }),
    db.studentProfile.upsert({
      where: { userId_examId: { userId: user.id, examId: d.examId } },
      update: { ...data, isActive: true }, create: { ...data, userId: user.id, examId: d.examId, isActive: true },
    }),
  ]);
  revalidatePath("/", "layout");
  redirect("/panel");
}

export async function activateProfile(profileId: string) {
  const user = await requireUser();
  const p = await db.studentProfile.findFirst({ where: { id: profileId, userId: user.id } });
  if (!p) return;
  await db.$transaction([
    db.studentProfile.updateMany({ where: { userId: user.id }, data: { isActive: false } }),
    db.studentProfile.update({ where: { id: p.id }, data: { isActive: true } }),
  ]);
  revalidatePath("/", "layout");
}

export async function sendFeedback(fd: FormData) {
  const user = await requireUser();
  const message = z.string().trim().min(3).max(3000).parse(fd.get("message"));
  await db.feedback.create({ data: { userId: user.id, message, page: String(fd.get("page") ?? "") || null } });
  redirect("/profil?geribildirim=1");
}
