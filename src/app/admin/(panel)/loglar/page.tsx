import Link from "next/link";
import { db } from "@/lib/db";
const PAGE = 50;
export default async function Loglar({ searchParams }: { searchParams: Promise<{ page?: string; action?: string }> }) {
  const sp = await searchParams; const page = Math.max(1, Number(sp.page) || 1);
  const where = sp.action ? { action: { startsWith: sp.action } } : {};
  const [logs, total] = await Promise.all([db.adminLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { user: { select: { email: true } } } }), db.adminLog.count({ where })]);
  return (
    <>
      <h1 className="h1">Sistem Logları <span className="text-base font-normal text-muted">({total})</span></h1>
      <form className="flex gap-2"><input name="action" defaultValue={sp.action} placeholder="İşlem filtresi (örn. question, user)" className="input" aria-label="İşlem" /><button className="btn-ghost">Filtrele</button></form>
      <div className="card overflow-x-auto !p-0"><table className="w-full text-xs"><thead className="text-left text-muted"><tr><th className="p-2">Zaman</th><th>Yönetici</th><th>İşlem</th><th>Detay</th></tr></thead>
        <tbody>{logs.map((l) => <tr key={l.id} className="border-t border-line align-top"><td className="whitespace-nowrap p-2">{l.createdAt.toLocaleString("tr-TR")}</td><td>{l.user.email}</td><td className="font-mono">{l.action}</td><td className="max-w-md truncate font-mono text-muted">{l.meta ? JSON.stringify(l.meta) : ""}</td></tr>)}</tbody></table></div>
      <div className="flex justify-between">{page > 1 ? <Link className="btn-ghost" href={`?page=${page - 1}&action=${sp.action ?? ""}`}>← Önceki</Link> : <span />}{page * PAGE < total && <Link className="btn-ghost" href={`?page=${page + 1}&action=${sp.action ?? ""}`}>Sonraki →</Link>}</div>
    </>
  );
}
