import Link from "next/link";
import { LoginForm } from "@/components/AuthForms";
export default async function Page({ searchParams }: { searchParams: Promise<{ hesap?: string }> }) {
  const { hesap } = await searchParams;
  return (
    <div className="card space-y-4 p-6">
      {hesap === "silindi" && <p role="status" className="rounded-xl bg-ok/10 p-3 text-sm text-ok">Hesabın ve verilerin kalıcı olarak silindi.</p>}
      <div><h1 className="h1">Tekrar hoş geldin</h1><p className="text-sm text-muted">Kaldığın yerden devam et.</p></div>
      <LoginForm />
      <p className="text-center text-sm text-muted">Hesabın yok mu? <Link href="/kayit" className="font-semibold text-brand">Kayıt ol</Link></p>
      <p className="text-center text-xs"><Link href="/gizlilik" className="text-muted underline">Aydınlatma metni ve gizlilik</Link></p>
    </div>
  );
}
