import { NextResponse } from "next/server";
import { getAdmin, getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { storage } from "@/lib/storage";

// Dosyaya yalnızca sahibi (veya platform kaynağıysa giriş yapmış herkes) erişebilir.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Yönetim panelinden (yönetici oturumu) tüm dosyalar, öğrenci uygulamasından yalnızca kendi dosyaları ve platform kaynakları.
  const admin = await getAdmin();
  const user = admin ?? (await getUser());
  if (!user) return new NextResponse("Yetkisiz", { status: 401 });
  const { id } = await params;
  const f = await db.uploadedFile.findUnique({ where: { id }, include: { resource: { select: { userId: true } } } });
  const allowed = f && (f.userId === user.id || (f.resource && f.resource.userId === null) || !!admin);
  if (!f || !allowed) return new NextResponse("Bulunamadı", { status: 404 });
  const data = await storage.get(f.path);
  const download = new URL(req.url).searchParams.has("indir");
  return new NextResponse(new Uint8Array(data), { headers: {
    "Content-Type": f.mime, "Content-Length": String(f.size), "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=3600",
    "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
  } });
}
