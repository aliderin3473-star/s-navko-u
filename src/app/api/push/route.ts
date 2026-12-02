import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";

const Sub = z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return new NextResponse("Yetkisiz", { status: 401 });
  const s = Sub.safeParse(await req.json().catch(() => null));
  if (!s.success) return new NextResponse("Geçersiz", { status: 400 });
  await db.pushSubscription.upsert({ where: { endpoint: s.data.endpoint }, update: { userId: user.id, p256dh: s.data.keys.p256dh, auth: s.data.keys.auth },
    create: { userId: user.id, endpoint: s.data.endpoint, p256dh: s.data.keys.p256dh, auth: s.data.keys.auth } });
  await db.notificationSetting.upsert({ where: { userId: user.id }, update: { push: true }, create: { userId: user.id, push: true } });
  return NextResponse.json({ ok: true });
}
