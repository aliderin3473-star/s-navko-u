"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { destroySession, requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { storage } from "@/lib/storage";
import { logInfo } from "@/lib/log";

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

export type DeleteState = { error?: string } | undefined;

// KVKK: hesabı ve tüm eğitim verilerini kalıcı olarak siler. Ödeme kayıtları yasal saklama için kişi bağı kopartılarak kalır.
export async function deleteAccount(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const user = await requireUser();
  if (user.role === "ADMIN") return { error: "Yönetici hesapları buradan silinemez." };
  if (fd.get("confirm") !== "SİL") return { error: "Onay için kutuya büyük harflerle SİL yazın." };
  if (!rateLimit(`delete:${user.id}`, 5, 15 * 60_000)) return { error: "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin." };
  const full = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true, files: { select: { path: true } } } });
  if (!full || !(await bcrypt.compare(String(fd.get("password") ?? ""), full.passwordHash))) return { error: "Şifre hatalı." };
  await db.user.delete({ where: { id: user.id } }); // ilişkili kayıtlar veritabanında cascade ile silinir
  await Promise.all(full.files.map((f) => storage.remove(f.path)));
  logInfo("account", "Hesap silindi", { userId: user.id, files: full.files.length });
  await destroySession();
  redirect("/giris?hesap=silindi");
}
