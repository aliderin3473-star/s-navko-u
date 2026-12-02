export const dynamic = "force-dynamic";
import Link from "next/link";
import { RegisterForm } from "@/components/AuthForms";
import { getExamCatalog } from "@/lib/exams";
export default async function Page() {
  const exams = await getExamCatalog();
  return (
    <div className="card space-y-4 p-6">
      <div><h1 className="h1">Hesap oluştur</h1><p className="text-sm text-muted">Sana özel çalışma sistemini kuralım.</p></div>
      <RegisterForm exams={exams} />
      <p className="text-center text-sm text-muted">Zaten üye misin? <Link href="/giris" className="font-semibold text-brand">Giriş yap</Link></p>
    </div>
  );
}
