import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { logout } from "@/app/actions/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin();
  return (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <header className="mb-4 flex items-center justify-between gap-2">
        <Link href="/admin" className="text-lg font-bold">Sınav<span className="text-brand">Koç</span> <span className="text-sm font-medium text-muted">Yönetim</span></Link>
        <div className="flex items-center gap-2"><span className="hidden text-xs text-muted sm:inline">{u.email}</span><ThemeToggle />
          <form action={logout}><button className="btn-ghost !px-3 text-xs">Çıkış</button></form></div>
      </header>
      <div className="flex flex-col gap-4 md:flex-row"><AdminNav /><main className="min-w-0 flex-1 space-y-4">{children}</main></div>
    </div>
  );
}
