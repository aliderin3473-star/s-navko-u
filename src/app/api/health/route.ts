import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logError } from "@/lib/log";

export const dynamic = "force-dynamic";

// Barındırma/izleme servisleri için sağlık kontrolü. İç ayrıntı (hata mesajı, bağlantı adresi) dışarı verilmez.
export async function GET() {
  const t = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", db: "ok", dbMs: Date.now() - t, uptimeSec: Math.round(process.uptime()) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    logError("health", e);
    return NextResponse.json({ status: "error", db: "unreachable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
