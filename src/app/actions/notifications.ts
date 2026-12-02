"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const KEYS = ["dailyReminder", "reviewDue", "pendingTasks", "examCountdown", "weeklyReport", "goalReached", "push"] as const;

export async function saveNotificationSettings(fd: FormData) {
  const user = await requireUser();
  const data = Object.fromEntries(KEYS.map((k) => [k, fd.get(k) === "on"]));
  await db.notificationSetting.upsert({ where: { userId: user.id }, update: data, create: { userId: user.id, ...data } });
  if (!data.push) await db.pushSubscription.deleteMany({ where: { userId: user.id } });
  revalidatePath("/bildirimler");
}

export async function markAllRead() {
  const user = await requireUser();
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/bildirimler"); revalidatePath("/panel");
}
