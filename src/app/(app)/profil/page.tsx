import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getExamCatalog } from "@/lib/exams";
import { ExamFields } from "@/components/AuthForms";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getPlan } from "@/lib/billing";
import { logout } from "@/app/actions/auth";
import { AccountData } from "@/components/AccountData";
import { activateProfile, saveProfile, sendFeedback } from "@/app/actions/profile";

export default async function Profil({ searchParams }: { searchParams: Promise<{ yeni?: string; geribildirim?: string }> }) {
  const user = await requireUser();
  const [{ yeni, geribildirim }, profiles, exams, plan, badges] = await Promise.all([
    searchParams,
    db.studentProfile.findMany({ where: { userId: user.id }, include: { exam: { select: { name: true } } }, orderBy: { createdAt: "asc" } }),
    getExamCatalog(),
    getPlan(user.id),
    db.userAchievement.findMany({ where: { userId: user.id }, include: { achievement: true } }),
  ]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="h1">{user.name}</h1><p className="text-sm text-muted">{user.email} · <a href="/abonelik" className="font-semibold text-brand">{plan.plan === "PREMIUM" ? "Premium" : "Ücretsiz plan"}</a></p></div>
        <ThemeToggle />
      </div>

      {profiles.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Sınav profillerim</h2>
          {profiles.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl bg-soft px-3 py-2 text-sm">
              <span>{p.exam.name}{p.examDate && <span className="text-muted"> · {p.examDate.toLocaleDateString("tr-TR")}</span>}</span>
              {p.isActive ? <span className="chip">Aktif</span> : (
                <form action={activateProfile.bind(null, p.id)}><button className="text-xs font-semibold text-brand">Aktif yap</button></form>
              )}
            </div>
          ))}
        </section>
      )}

      <section className="card space-y-3">
        <h2 className="font-semibold">{yeni || !profiles.length ? "Sınav profilini oluştur" : "Sınav profili ekle / güncelle"}</h2>
        <p className="text-xs text-muted">Aynı sınavı seçersen mevcut profil güncellenir; farklı sınav seçersen yeni profil eklenir.</p>
        <form action={saveProfile} className="space-y-3">
          <ExamFields exams={exams} />
          <button className="btn-primary w-full">Kaydet</button>
        </form>
      </section>

      {badges.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Rozetlerim</h2>
          <div className="flex flex-wrap gap-2">{badges.map((b) => <span key={b.achievementId} className="chip" title={b.achievement.description}>🏅 {b.achievement.name}</span>)}</div>
        </section>
      )}

      <AccountData isAdmin={user.role === "ADMIN"} />

      <details className="card" open={!!geribildirim}>
        <summary className="cursor-pointer text-sm font-semibold">💬 Geri bildirim gönder</summary>
        {geribildirim ? <p role="status" className="mt-2 text-sm text-ok">Teşekkürler, geri bildirimin bize ulaştı.</p> : (
          <form action={sendFeedback} className="mt-3 space-y-2"><textarea name="message" required minLength={3} maxLength={3000} rows={3} placeholder="Önerin, sorun ya da istek…" className="input" aria-label="Geri bildirim" /><button className="btn-primary w-full">Gönder</button></form>
        )}
      </details>

      <form action={logout}><button className="btn-ghost w-full text-bad">Çıkış yap</button></form>
    </div>
  );
}
