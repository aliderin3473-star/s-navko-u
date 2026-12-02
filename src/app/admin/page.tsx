import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Stat } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";

export default async function Admin() {
  await requireAdmin();
  const [users, questions, attempts, reports] = await Promise.all([
    db.user.count({ where: { role: "STUDENT" } }), db.question.count(), db.questionAttempt.count(),
    db.questionReport.findMany({ where: { resolved: false }, take: 20, orderBy: { createdAt: "desc" },
      include: { question: { select: { stem: true } }, user: { select: { email: true } } } }),
  ]);
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between"><h1 className="h1">Yönetim Paneli</h1><ThemeToggle /></div>
      <div className="grid grid-cols-3 gap-3"><Stat label="Öğrenci" value={users} /><Stat label="Soru" value={questions} /><Stat label="Çözüm" value={attempts} /></div>
      <section className="card space-y-2">
        <h2 className="font-semibold">Bildirilen hatalı sorular</h2>
        {!reports.length && <p className="text-sm text-muted">Açık bildirim yok.</p>}
        {reports.map((r) => (
          <div key={r.id} className="rounded-xl bg-soft p-3 text-sm"><p className="line-clamp-1 font-medium">{r.question.stem}</p><p>{r.message}</p><p className="text-xs text-muted">{r.user.email}</p></div>
        ))}
      </section>
      <p className="text-xs text-muted">İçerik yönetimi, CSV/Excel aktarımı ve AI maliyet paneli sonraki aşamada eklenecek. <Link href="/panel" className="text-brand">Öğrenci görünümü</Link></p>
    </main>
  );
}
