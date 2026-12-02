import Link from "next/link";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { grantPremium, setRole, toggleDisabled } from "@/app/actions/admin";

const PAGE = 25;
export default async function Kullanicilar({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams; const me = await requireAdmin();
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.UserWhereInput = sp.q ? { OR: [{ email: { contains: sp.q, mode: "insensitive" } }, { name: { contains: sp.q, mode: "insensitive" } }] } : {};
  const [users, total] = await Promise.all([
    db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, select: { id: true, name: true, email: true, role: true, disabled: true, createdAt: true,
      profiles: { select: { exam: { select: { code: true } } } }, subscriptions: { where: { plan: "PREMIUM", endsAt: { gt: new Date() } }, select: { endsAt: true }, orderBy: { endsAt: "desc" }, take: 1 },
      _count: { select: { attempts: true } } } }),
    db.user.count({ where }),
  ]);
  return (
    <>
      <h1 className="h1">Kullanıcılar <span className="text-base font-normal text-muted">({total})</span></h1>
      <form className="flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Ad veya e-posta ara" className="input" aria-label="Ara" /><button className="btn-ghost">Ara</button></form>
      <ul className="space-y-2">{users.map((u) => (
        <li key={u.id} className={`card space-y-2 !p-3 ${u.disabled ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1"><p className="font-medium">{u.name} {u.role === "ADMIN" && <span className="chip">Yönetici</span>} {u.disabled && <span className="chip !bg-bad/10 !text-bad">Askıda</span>} {u.subscriptions[0] && <span className="chip !bg-warn/15 !text-warn">Premium · {u.subscriptions[0].endsAt?.toLocaleDateString("tr-TR")}</span>}</p>
              <p className="text-xs text-muted">{u.email} · {u.profiles.map((p) => p.exam.code).join(", ") || "profil yok"} · {u._count.attempts} çözüm · kayıt {u.createdAt.toLocaleDateString("tr-TR")}</p></div>
          </div>
          {u.id !== me.id && <div className="flex flex-wrap items-center gap-2 text-xs">
            <form action={toggleDisabled.bind(null, u.id)}><button className="btn-ghost !px-3 !py-1 text-xs">{u.disabled ? "Askıyı kaldır" : "Askıya al"}</button></form>
            <form action={setRole.bind(null, u.id, u.role === "ADMIN" ? "STUDENT" : "ADMIN")}><button className="btn-ghost !px-3 !py-1 text-xs">{u.role === "ADMIN" ? "Yöneticiliği kaldır" : "Yönetici yap"}</button></form>
            <form action={grantPremium.bind(null, u.id)} className="flex items-center gap-1"><select name="months" className="input !w-auto !py-1 !text-xs" aria-label="Süre"><option value="1">1 ay</option><option value="3">3 ay</option><option value="12">12 ay</option></select><button className="btn-ghost !px-3 !py-1 text-xs">Premium tanımla</button></form>
          </div>}
        </li>))}</ul>
      {total > PAGE && <div className="flex justify-between">{page > 1 ? <Link className="btn-ghost" href={`?q=${sp.q ?? ""}&page=${page - 1}`}>← Önceki</Link> : <span />}{page * PAGE < total && <Link className="btn-ghost" href={`?q=${sp.q ?? ""}&page=${page + 1}`}>Sonraki →</Link>}</div>}
    </>
  );
}
