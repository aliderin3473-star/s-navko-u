"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const items = [["/admin", "Pano"], ["/admin/sorular", "Sorular"], ["/admin/aktar", "Toplu Aktarım"], ["/admin/icerik", "Sınav & Konular"], ["/admin/kullanicilar", "Kullanıcılar"],
  ["/admin/geri-bildirim", "Raporlar & Geri Bildirim"], ["/admin/bildirim", "Bildirim Gönder"], ["/admin/kaynaklar", "Platform Kaynakları"], ["/admin/loglar", "Sistem Logları"]] as const;
export function AdminNav() {
  const p = usePathname();
  const active = (h: string) => (h === "/admin" ? p === h : p.startsWith(h));
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 pb-2 md:mx-0 md:w-56 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:pr-4">
      {items.map(([h, l]) => <Link key={h} href={h} className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm ${active(h) ? "bg-soft font-semibold text-brand" : "text-muted hover:bg-soft"}`}>{l}</Link>)}
    </nav>
  );
}
