import { Check, Crown } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlan, getProvider, PLANS, PRICES, questionQuota } from "@/lib/billing";
import { startCheckout } from "@/app/actions/billing";
import { Bar, pct } from "@/components/ui";

const tl = (k: number) => (k / 100).toLocaleString("tr-TR", { style: "currency", currency: "TRY" });
const STATUS: Record<string, string> = { PAID: "Ödendi", PENDING: "Bekliyor", FAILED: "Başarısız", REFUNDED: "İade" };

export default async function Abonelik({ searchParams }: { searchParams: Promise<{ odeme?: string }> }) {
  const { odeme } = await searchParams;
  const user = await requireUser();
  const [{ plan, endsAt }, quota, subs, payments] = await Promise.all([
    getPlan(user.id), questionQuota(user.id),
    db.subscription.findMany({ where: { userId: user.id }, orderBy: { startsAt: "desc" }, take: 20 }),
    db.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const provider = getProvider();
  const features = ["Sınırsız soru çözümü", "Sınırsız kişisel deneme", "Günlük 100 yapay zekâ sorusu (AI modülüyle)", "Tüm istatistik ve raporlar"];
  return (
    <div className="space-y-4">
      <h1 className="h1">Üyelik</h1>
      {odeme === "basarili" && <p role="status" className="card !border-ok text-sm text-ok">Ödeme alındı, Premium üyeliğin aktif. 🎉</p>}
      {odeme === "kapali" && <p role="alert" className="card !border-warn text-sm">Online ödeme henüz aktif değil. Çok yakında!</p>}
      <section className="card space-y-2">
        <div className="flex items-center justify-between"><p className="font-semibold">Mevcut plan: {PLANS[plan].name}</p>{plan === "PREMIUM" && <Crown className="text-amber-500" />}</div>
        {endsAt && <p className="text-sm text-muted">Bitiş: {endsAt.toLocaleDateString("tr-TR")}</p>}
        {plan === "FREE" && <><div className="flex justify-between text-sm"><span>Bugünkü soru kotası</span><span>{quota.used}/{quota.limit}</span></div><Bar value={pct(quota.used, quota.limit)} tone={quota.left > 10 ? "brand" : "warn"} /></>}
      </section>
      <section className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(PRICES) as (keyof typeof PRICES)[]).map((k) => (
          <form key={k} action={startCheckout} className={`card space-y-3 ${k === "YEARLY" ? "!border-brand" : ""}`}>
            <input type="hidden" name="period" value={k} />
            <div className="flex items-center justify-between"><p className="font-bold">Premium {PRICES[k].label}</p>{k === "YEARLY" && <span className="chip">%33 avantajlı</span>}</div>
            <p className="text-3xl font-extrabold">{tl(PRICES[k].amount)}</p>
            <ul className="space-y-1 text-sm">{features.map((f) => <li key={f} className="flex gap-2"><Check size={16} className="text-ok" />{f}</li>)}</ul>
            <button className="btn-primary w-full" disabled={!provider}>{provider ? (plan === "PREMIUM" ? "Süreyi uzat" : "Premium'a geç") : "Yakında"}</button>
            {provider?.id === "mock" && <p className="text-center text-[11px] text-warn">Test modu: gerçek ödeme alınmaz.</p>}
          </form>
        ))}
      </section>
      <section className="card space-y-1.5">
        <h2 className="font-semibold">Abonelik ve ödeme geçmişi</h2>
        {!payments.length && !subs.some((s) => s.plan === "PREMIUM") && <p className="text-sm text-muted">Henüz ödeme yok.</p>}
        {payments.map((p) => <div key={p.id} className="flex justify-between text-sm"><span className="text-muted">{p.createdAt.toLocaleDateString("tr-TR")}</span><span>{tl(p.amount)}</span><span className={p.status === "PAID" ? "text-ok" : "text-muted"}>{STATUS[p.status]}</span></div>)}
        {subs.filter((s) => s.plan === "PREMIUM").map((s) => <p key={s.id} className="text-xs text-muted">Premium ({s.period === "YEARLY" ? "yıllık" : "aylık"}): {s.startsAt.toLocaleDateString("tr-TR")} – {s.endsAt?.toLocaleDateString("tr-TR")}</p>)}
      </section>
    </div>
  );
}
