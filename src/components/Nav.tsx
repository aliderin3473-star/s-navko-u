"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/panel", label: "Ana Sayfa", icon: "🏠" },
  { href: "/dersler", label: "Dersler", icon: "📚" },
  { href: "/sorular", label: "Soru Çöz", icon: "✍️" },
  { href: "/yanlislar", label: "Yanlışlar", icon: "🔁" },
  { href: "/profil", label: "Profil", icon: "👤" },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((i) => {
          const active = path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${active ? "text-brand font-semibold" : "text-muted"}`}>
                <span className="text-lg leading-none">{i.icon}</span>{i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SideNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-1 border-r border-line bg-card p-4 md:flex">
      <div className="mb-4 text-lg font-bold">Sınav<span className="text-brand">Koç</span></div>
      {[...items, ...(isAdmin ? [{ href: "/admin", label: "Yönetim", icon: "🛠️" }] : [])].map((i) => (
        <Link key={i.href} href={i.href}
          className={`rounded-xl px-3 py-2 text-sm ${path.startsWith(i.href) ? "bg-soft font-semibold text-brand" : "text-muted hover:bg-soft"}`}>
          <span className="mr-2">{i.icon}</span>{i.label}
        </Link>
      ))}
    </aside>
  );
}
