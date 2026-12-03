import { NextResponse, type NextRequest } from "next/server";

// Aynı kod iki ayrı uygulama olarak yayınlanır (APP_MODE):
//   student → öğrenci uygulaması: yönetim sayfaları ve yönetim API'leri hiç yoktur (404).
//   admin   → yönetim paneli: yalnızca /admin, yönetim API'leri ve dosya önizleme açıktır.
//   all     → (varsayılan, geliştirme) ikisi aynı adreste.
// Her iki uygulama aynı veritabanını kullanır; panelden yüklenen içerik öğrencilere anında yansır.
const ADMIN_ONLY = /^\/(admin|api\/admin)(\/|$)/;
const ADMIN_ALLOWED = /^\/(admin|api\/admin|api\/files|api\/health)(\/|$)/;

export function middleware(req: NextRequest) {
  const mode = process.env.APP_MODE ?? "all";
  const { pathname } = req.nextUrl;
  if (mode === "student" && ADMIN_ONLY.test(pathname)) {
    return NextResponse.rewrite(new URL("/__bulunamadi", req.url)); // özel 404 sayfası, 404 durum koduyla
  }
  if (mode === "admin" && !ADMIN_ALLOWED.test(pathname)) {
    if (pathname.startsWith("/api/")) return new NextResponse("Bulunamadı", { status: 404 });
    return NextResponse.redirect(new URL("/admin", req.url));
  }
  return NextResponse.next();
}

export const config = {
  runtime: "nodejs", // APP_MODE çalışma anında okunur: aynı derleme iki modda başlatılabilir
  matcher: ["/((?!_next/|favicon|icon.svg|manifest.webmanifest|sw.js|offline.html|.*\\.(?:svg|png|jpg|ico|webmanifest)$).*)"],
};
