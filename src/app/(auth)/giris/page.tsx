import Link from "next/link";
import { LoginForm } from "@/components/AuthForms";
export default function Page() {
  return (
    <div className="card space-y-4 p-6">
      <div><h1 className="h1">Tekrar hoş geldin</h1><p className="text-sm text-muted">Kaldığın yerden devam et.</p></div>
      <LoginForm />
      <p className="text-center text-sm text-muted">Hesabın yok mu? <Link href="/kayit" className="font-semibold text-brand">Kayıt ol</Link></p>
    </div>
  );
}
