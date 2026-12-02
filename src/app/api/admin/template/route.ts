import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { TEMPLATE_EXAMPLE, TEMPLATE_HEADERS } from "@/lib/importer";

const HELP = [["Sütun", "Açıklama"], ["ders / konu", "Sistemdeki adla aynı olmalı (büyük/küçük harf önemsiz)"], ["alt_konu", "Opsiyonel; yoksa oluşturulur"],
  ["tur", "TEK, COKLU veya DY (doğru-yanlış; şıklar boşsa Doğru/Yanlış eklenir)"], ["zorluk", "KOLAY, ORTA, ZOR"], ["A–E", "En az 2 şık, A'dan başlayarak boşluksuz"],
  ["dogru", "Örn. B; çoklu için A,C"], ["aciklama", "Zorunlu: çözüm açıklaması"], ["kaynak", "Zorunlu: sorunun kaynağı"], ["koken", "OZGUN veya CIKMIS"], ["telif", "Telif/izin bilgisi (çıkmış sorularda önerilir)"], ["gorsel_url", "Opsiyonel https bağlantısı"]];

export async function GET(req: Request) {
  const u = await getUser();
  if (u?.role !== "ADMIN") return new NextResponse("Yetkisiz", { status: 401 });
  if (new URL(req.url).searchParams.get("format") === "xlsx") {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Sorular");
    ws.addRow([...TEMPLATE_HEADERS]).font = { bold: true };
    ws.addRow([...TEMPLATE_EXAMPLE]);
    ws.columns.forEach((c, i) => (c.width = [12, 16, 12, 8, 8, 50, 12, 12, 12, 12, 12, 8, 40, 20, 10, 18, 20][i]));
    const h = wb.addWorksheet("Açıklama"); HELP.forEach((r) => h.addRow(r)); h.getRow(1).font = { bold: true }; h.columns = [{ width: 16 }, { width: 80 }];
    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buf as ArrayBuffer), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": "attachment; filename=soru-sablonu.xlsx" } });
  }
  const esc = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = "﻿" + [TEMPLATE_HEADERS as readonly string[], TEMPLATE_EXAMPLE].map((r) => r.map(esc).join(";")).join("\r\n") + "\r\n";
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=soru-sablonu.csv" } });
}
