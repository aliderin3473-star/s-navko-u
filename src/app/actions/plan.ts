"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireProfile } from "@/lib/auth";
import { getOrCreatePlan, regeneratePlan } from "@/lib/plan";

const own = async (taskId: string) => {
  const { user } = await requireProfile();
  const t = await db.studyTask.findFirst({ where: { id: taskId, plan: { userId: user.id } } });
  if (!t) throw new Error("Görev bulunamadı");
  return t;
};

export async function regenerate() {
  const { user, profile } = await requireProfile();
  await regeneratePlan(user.id, profile);
  revalidatePath("/program");
}

export async function toggleTask(taskId: string) {
  const t = await own(taskId);
  await db.studyTask.update({ where: { id: t.id }, data: { status: t.status === "DONE" ? "PENDING" : "DONE" } });
  revalidatePath("/program"); revalidatePath("/panel");
}

export async function deleteTask(taskId: string) {
  const t = await own(taskId);
  await db.studyTask.delete({ where: { id: t.id } });
  revalidatePath("/program");
}

export async function moveTask(taskId: string, days: number) {
  const t = await own(taskId);
  await db.studyTask.update({ where: { id: t.id }, data: { date: new Date(t.date.getTime() + z.number().int().min(-7).max(7).parse(days) * 86400000) } });
  revalidatePath("/program");
}

export async function addTask(fd: FormData) {
  const { user } = await requireProfile();
  const d = z.object({ title: z.string().trim().min(2).max(200), date: z.string().min(8), minutes: z.coerce.number().int().min(5).max(600) }).parse(Object.fromEntries(fd));
  const plan = await getOrCreatePlan(user.id);
  await db.studyTask.create({ data: { planId: plan.id, title: d.title, date: new Date(d.date + "T00:00:00"), minutes: d.minutes, kind: "CUSTOM" } });
  revalidatePath("/program");
}
