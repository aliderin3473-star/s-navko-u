import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateDailyNotifications } from "@/lib/notify";

// Zamanlanmış görev: Authorization: Bearer $CRON_SECRET ile çağrılır. ?evening=1 akşam hatırlatmasını da üretir.
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Yetkisiz", { status: 401 });
  const evening = new URL(req.url).searchParams.has("evening");
  let cursor: string | undefined, n = 0;
  for (;;) {
    const users = await db.user.findMany({ where: { role: "STUDENT" }, select: { id: true }, take: 200, orderBy: { id: "asc" }, ...(cursor && { skip: 1, cursor: { id: cursor } }) });
    if (!users.length) break;
    for (const u of users) { await generateDailyNotifications(u.id, { evening }).catch((e) => console.error("notify", u.id, e)); n++; }
    cursor = users[users.length - 1].id;
  }
  return NextResponse.json({ processed: n });
}
