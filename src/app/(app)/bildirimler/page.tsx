import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings, generateDailyNotifications } from "@/lib/notify";
import { markAllRead, saveNotificationSettings } from "@/app/actions/notifications";
import { PushToggle } from "@/components/PushToggle";

const PREFS = [["dailyReminder", "Günlük çalışma hatırlatması"], ["reviewDue", "Tekrar zamanı gelen sorular"], ["pendingTasks", "Bekleyen görevler ve deneme önerileri"],
  ["examCountdown", "Sınava kalan gün"], ["weeklyReport", "Haftalık performans raporu"], ["goalReached", "Hedef tamamlama"], ["push", "Anlık (push) bildirimler"]] as const;

export default async function Bildirimler() {
  const user = await requireUser();
  await generateDailyNotifications(user.id);
  const [items, s] = await Promise.all([db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 }), getSettings(user.id)]);
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="h1">Bildirimler</h1>
        {unread > 0 && <form action={markAllRead}><button className="text-xs font-semibold text-brand">Tümünü okundu say ({unread})</button></form>}</div>
      {!items.length && <div className="card text-center text-sm text-muted">Henüz bildirim yok.</div>}
      <ul className="space-y-2">{items.map((n) => {
        const body = <><p className="font-medium">{n.title}</p><p className="text-sm text-muted">{n.body}</p><p className="text-[11px] text-muted">{n.createdAt.toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p></>;
        const cls = `card block !p-3 ${n.readAt ? "opacity-70" : "!border-brand/40"}`;
        return <li key={n.id}>{n.href ? <Link href={n.href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
      })}</ul>
      <details className="card"><summary className="cursor-pointer text-sm font-semibold">⚙️ Bildirim tercihleri</summary>
        <form action={saveNotificationSettings} className="mt-3 space-y-2">
          {PREFS.map(([k, l]) => <label key={k} className="flex items-center justify-between text-sm">{l}<input type="checkbox" name={k} defaultChecked={s[k]} className="size-5 accent-[var(--brand)]" /></label>)}
          <button className="btn-primary w-full">Kaydet</button>
        </form>
        <div className="mt-3"><PushToggle publicKey={process.env.VAPID_PUBLIC_KEY ?? null} /></div>
      </details>
    </div>
  );
}
