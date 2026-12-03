"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarCheck, Home, RotateCcw, Target, User, ClipboardList, BarChart3, Layers, NotebookPen, Library, Timer, Trophy, Bell, Crown, Search, Calculator } from "lucide-react";

const items = [
  { href: "/panel", label: "Ana Sayfa", Icon: Home },
  { href: "/dersler", label: "Dersler", Icon: BookOpen },
  { href: "/sorular", label: "Soru Çöz", Icon: Target },
  { href: "/program", label: "Program", Icon: CalendarCheck },
  { href: "/profil", label: "Profil", Icon: User },
];
const extra = [
  { href: "/yanlislar", label: "Yanlış Defteri", Icon: RotateCcw },
  { href: "/denemeler", label: "Denemeler", Icon: ClipboardList },
  { href: "/istatistik", label: "İstatistikler", Icon: BarChart3 },
  { href: "/analiz", label: "Eksik Analizi", Icon: Search },
  { href: "/puan", label: "Puan Hesapla", Icon: Calculator },
  { href: "/kartlar", label: "Flashcard", Icon: Layers },
  { href: "/notlar", label: "Not Defteri", Icon: NotebookPen },
  { href: "/kutuphane", label: "Kütüphane", Icon: Library },
  { href: "/odak", label: "Pomodoro", Icon: Timer },
  { href: "/rozetler", label: "Başarılarım", Icon: Trophy },
  { href: "/bildirimler", label: "Bildirimler", Icon: Bell },
  { href: "/abonelik", label: "Abonelik", Icon: Crown },
];
const isActive = (path: string, href: string) => path.startsWith(href) || (href === "/sorular" && path.startsWith("/coz"));

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 rounded-[28px] bg-[#0f1238]/95 p-1.5 shadow-2xl shadow-indigo-900/30 backdrop-blur md:hidden">
      <ul className="grid grid-cols-5 gap-1">
        {items.map(({ href, label, Icon }) => {
          const a = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={a ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-[22px] py-2 text-[11px] transition ${a ? "bg-gradient-to-b from-blue-500 to-indigo-600 font-semibold text-white" : "text-slate-300"}`}>
                <Icon size={20} strokeWidth={a ? 2.4 : 2} />{label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SideNav() {
  const path = usePathname();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 bg-[#0f1238] p-4 text-slate-300 md:flex">
      <div className="mb-6 flex items-center gap-2 px-2 text-lg font-bold text-white"><span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600">🎓</span>Sınav<span className="text-blue-300">Koç</span></div>
      {[...items, ...extra].map(({ href, label, Icon }) => (
        <Link key={href} href={href}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${isActive(path, href) ? "bg-gradient-to-r from-blue-500 to-indigo-600 font-semibold text-white" : "hover:bg-white/5"}`}>
          <Icon size={18} />{label}
        </Link>
      ))}
    </aside>
  );
}
