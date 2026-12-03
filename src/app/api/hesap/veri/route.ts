import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

// KVKK m.11: kullanıcının kendi verilerinin taşınabilir kopyası. Şifre özeti ve oturum bilgisi dahil edilmez.
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Giriş yapmalısınız" }, { status: 401 });
  if (!rateLimit(`export:${user.id}`, 5, 60 * 60_000)) return NextResponse.json({ error: "Çok fazla istek. Bir saat sonra tekrar deneyin." }, { status: 429 });
  const data = await db.user.findUnique({
    where: { id: user.id },
    select: {
      id: true, name: true, email: true, role: true, createdAt: true, consentAt: true, consentVersion: true,
      profiles: { include: { exam: { select: { name: true } } } },
      attempts: { select: { questionId: true, selected: true, isCorrect: true, timeSpentSec: true, createdAt: true } },
      wrongAnswers: true, bookmarks: true, progress: true, notes: true, flashcards: true,
      studyPlans: { include: { tasks: true } }, studySessions: true,
      mockResults: true, achievements: { include: { achievement: { select: { name: true } } } },
      notifications: true, notifSetting: true, subscriptions: true,
      payments: { select: { amount: true, currency: true, status: true, provider: true, createdAt: true } },
      resources: true, resourceFavs: true, questionReports: true, feedbacks: true,
      files: { select: { id: true, name: true, mime: true, size: true, createdAt: true } },
    },
  });
  return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="sinavkoc-verilerim-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
