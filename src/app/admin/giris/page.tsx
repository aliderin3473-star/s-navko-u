import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { AdminLoginForm } from "@/components/AuthForms";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata = { title: "Yönetim Girişi · SınavKoç", robots: { index: false, follow: false } };

export default async function AdminGiris() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-lg font-bold">Sınav<span className="text-brand">Koç</span> <span className="text-sm font-medium text-muted">Yönetim Paneli</span></p>
          <ThemeToggle />
        </div>
        <div className="card space-y-4 p-6">
          <div><h1 className="h1">Yönetici girişi</h1><p className="text-sm text-muted">Soru, içerik ve kullanıcı yönetimi için giriş yap. Öğrenci hesapları buradan giriş yapamaz.</p></div>
          <AdminLoginForm />
        </div>
      </div>
    </main>
  );
}
