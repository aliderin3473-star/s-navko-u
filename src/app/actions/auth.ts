"use server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createAdminSession, createSession, destroyAdminSession, destroySession } from "@/lib/auth";
import { logInfo } from "@/lib/log";
import { rateLimit } from "@/lib/ratelimit";
import { CONSENT_VERSION } from "@/lib/legal";

export type FormState = { error?: string } | undefined;

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Ad soyad en az 2 karakter olmalı"),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı"),
  examId: z.string().min(1, "Sınav seçin"),
  examDate: z.string().optional(),
  dailyGoalMinutes: z.coerce.number().int().min(15).max(960),
  dailyGoalQuestions: z.coerce.number().int().min(5).max(1000),
  targetScore: z.string().max(60).optional(),
  consent: z.literal("on", { error: "Devam etmek için aydınlatma metnini onaylamalısın" }),
});

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = RegisterSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: "Bu e-posta zaten kayıtlı" };
  const user = await db.user.create({
    data: {
      name: d.name, email: d.email, passwordHash: await bcrypt.hash(d.password, 10),
      consentAt: new Date(), consentVersion: CONSENT_VERSION,
      subscriptions: { create: { plan: "FREE" } },
      profiles: { create: {
        examId: d.examId, examDate: d.examDate ? new Date(d.examDate) : null,
        dailyGoalMinutes: d.dailyGoalMinutes, dailyGoalQuestions: d.dailyGoalQuestions,
        targetScore: d.targetScore || null,
        strongSubjects: fd.getAll("strong").map(String), weakSubjects: fd.getAll("weak").map(String),
      } },
    },
  });
  await createSession(user.id);
  redirect("/panel");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!rateLimit(`login:${email}`, 10, 15 * 60_000)) return { error: "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin." };
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(String(fd.get("password") ?? ""), user.passwordHash)))
    return { error: "E-posta veya şifre hatalı" };
  if (user.disabled) return { error: "Hesabınız askıya alınmış. Destek ile iletişime geçin." };
  if (user.role === "ADMIN") return { error: "Yönetici hesapları yalnızca yönetim panelinden giriş yapabilir." };
  await createSession(user.id);
  redirect("/panel");
}

// Yönetim paneli girişi: ayrı sayfa, ayrı oturum, daha sıkı deneme sınırı.
export async function adminLogin(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!rateLimit(`admin-login:${email}`, 5, 15 * 60_000)) return { error: "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin." };
  const user = await db.user.findUnique({ where: { email } });
  const valid = !!user && (await bcrypt.compare(String(fd.get("password") ?? ""), user.passwordHash));
  if (!valid || user.role !== "ADMIN" || user.disabled) {
    logInfo("admin-auth", "Başarısız yönetici girişi", { emailDomain: email.split("@")[1] ?? null });
    return { error: "E-posta veya şifre hatalı ya da bu hesabın yönetim yetkisi yok." };
  }
  await createAdminSession(user.id);
  logInfo("admin-auth", "Yönetici girişi", { userId: user.id });
  redirect("/admin");
}

export async function adminLogout() {
  await destroyAdminSession();
  redirect("/admin/giris");
}

export async function logout() {
  await destroySession();
  redirect("/giris");
}
