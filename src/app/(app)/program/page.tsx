import Link from "next/link";
import { ChevronLeft, ChevronRight, RefreshCw, Plus, Trash2, Check, ArrowRight } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { carryOverTasks, getOrCreatePlan, regeneratePlan } from "@/lib/plan";
import { dayStart } from "@/lib/planner";
import { addTask, deleteTask, moveTask, regenerate, toggleTask } from "@/app/actions/plan";

const DAY = 86400000;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("tr-TR", o);
const href = (task: { kind: string; topicId: string | null }) =>
  task.kind === "REVIEW" ? "/coz?mode=review&count=20" : task.kind === "MOCK" ? "/denemeler" : task.topicId ? `/coz?topicId=${task.topicId}&count=10` : null;

export default async function Program({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  const sp = await searchParams;
  const { user, profile } = await requireProfile();
  const view = sp.view === "hafta" || sp.view === "ay" ? sp.view : "gun";
  const ref = sp.date ? dayStart(new Date(sp.date + "T00:00:00")) : dayStart(new Date());
  let plan = await getOrCreatePlan(user.id);
  if (!(await db.studyTask.count({ where: { planId: plan.id } }))) { await regeneratePlan(user.id, profile); plan = await getOrCreatePlan(user.id); }
  await carryOverTasks(plan.id);

  let from: Date, to: Date;
  if (view === "gun") { from = ref; to = new Date(ref.getTime() + DAY); }
  else if (view === "hafta") { const dow = (ref.getDay() + 6) % 7; from = new Date(ref.getTime() - dow * DAY); to = new Date(from.getTime() + 7 * DAY); }
  else { from = new Date(ref.getFullYear(), ref.getMonth(), 1); to = new Date(ref.getFullYear(), ref.getMonth() + 1, 1); }
  const tasks = await db.studyTask.findMany({ where: { planId: plan.id, date: { gte: from, lt: to } }, orderBy: [{ date: "asc" }, { kind: "asc" }] });
  const step = view === "gun" ? 1 : view === "hafta" ? 7 : 30;
  const nav = (n: number) => `?view=${view}&date=${iso(view === "ay" ? new Date(ref.getFullYear(), ref.getMonth() + n, 1) : new Date(ref.getTime() + n * step * DAY))}`;
  const doneM = tasks.filter((t) => t.status === "DONE").reduce((s, t) => s + t.minutes, 0);
  const allM = tasks.reduce((s, t) => s + t.minutes, 0);
  const title = view === "gun" ? fmt(ref, { weekday: "long", day: "numeric", month: "long" }) : view === "hafta" ? `${fmt(from, { day: "numeric", month: "short" })} – ${fmt(new Date(to.getTime() - DAY), { day: "numeric", month: "short" })}` : fmt(ref, { month: "long", year: "numeric" });

  const TaskRow = ({ t }: { t: (typeof tasks)[number] }) => {
    const h = href(t);
    return (
      <li className={`card flex items-center gap-2 !p-2.5 ${t.status === "DONE" ? "opacity-60" : ""}`}>
        <form action={toggleTask.bind(null, t.id)}>
          <button aria-label={t.status === "DONE" ? "Tamamlanmadı olarak işaretle" : "Tamamlandı olarak işaretle"}
            className={`grid size-7 place-items-center rounded-full border-2 ${t.status === "DONE" ? "border-ok bg-ok text-white" : "border-line"}`}>{t.status === "DONE" && <Check size={14} />}</button>
        </form>
        <div className="min-w-0 flex-1">
          <p className={`text-sm ${t.status === "DONE" ? "line-through" : "font-medium"}`}>{t.title}</p>
          <p className="text-xs text-muted">{t.minutes} dk{t.kind === "CUSTOM" && " · kendi görevim"}</p>
        </div>
        {h && t.status !== "DONE" && <Link href={h} aria-label="Başla" className="btn-primary !px-2.5 !py-1.5 text-xs">Başla</Link>}
        {t.status !== "DONE" && <form action={moveTask.bind(null, t.id, 1)}><button aria-label="Yarına ertele" title="Yarına ertele" className="p-1.5 text-muted"><ArrowRight size={16} /></button></form>}
        <form action={deleteTask.bind(null, t.id)}><button aria-label="Görevi sil" className="p-1.5 text-muted hover:text-bad"><Trash2 size={16} /></button></form>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="h1">Çalışma Programı</h1>
        <form action={regenerate}><button className="btn-ghost !px-3 text-xs"><RefreshCw size={14} /> Yeniden oluştur</button></form>
      </div>
      <p className="text-xs text-muted">Program sınav tarihine, günlük hedefine ({profile.dailyGoalMinutes} dk), konu durumlarına, başarı oranlarına ve yanlış defterine göre hazırlanır. Tamamlanmayan görevler sonraki günlere dengeli aktarılır.</p>

      <div className="flex gap-1 rounded-xl bg-soft p-1 text-sm">
        {([["gun", "Günlük"], ["hafta", "Haftalık"], ["ay", "Aylık"]] as const).map(([k, l]) => (
          <Link key={k} href={`?view=${k}&date=${iso(ref)}`} className={`flex-1 rounded-lg py-1.5 text-center ${view === k ? "bg-card font-semibold shadow-sm" : "text-muted"}`}>{l}</Link>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <Link href={nav(-1)} aria-label="Önceki" className="btn-ghost !p-2"><ChevronLeft size={18} /></Link>
        <div className="text-center"><p className="font-semibold capitalize">{title}</p><p className="text-xs text-muted">{doneM}/{allM} dk tamamlandı</p></div>
        <Link href={nav(1)} aria-label="Sonraki" className="btn-ghost !p-2"><ChevronRight size={18} /></Link>
      </div>

      {view === "gun" && (
        <>
          {!tasks.length && <div className="card text-center text-sm text-muted">Bu gün için görev yok.</div>}
          <ul className="space-y-2">{tasks.map((t) => <TaskRow key={t.id} t={t} />)}</ul>
        </>
      )}
      {view === "hafta" && Array.from({ length: 7 }, (_, i) => new Date(from.getTime() + i * DAY)).map((d) => {
        const list = tasks.filter((t) => dayStart(t.date).getTime() === d.getTime());
        return (
          <section key={d.getTime()} className="space-y-1.5">
            <Link href={`?view=gun&date=${iso(d)}`} className={`text-sm font-semibold capitalize ${d.getTime() === dayStart(new Date()).getTime() ? "text-brand" : ""}`}>
              {fmt(d, { weekday: "long", day: "numeric", month: "short" })} <span className="text-xs font-normal text-muted">· {list.filter((t) => t.status === "DONE").length}/{list.length}</span>
            </Link>
            <ul className="space-y-1.5">{list.map((t) => <TaskRow key={t.id} t={t} />)}</ul>
          </section>
        );
      })}
      {view === "ay" && (
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((d) => <div key={d} className="py-1 text-muted">{d}</div>)}
          {Array.from({ length: (from.getDay() + 6) % 7 }, (_, i) => <div key={"e" + i} />)}
          {Array.from({ length: Math.round((to.getTime() - from.getTime()) / DAY) }, (_, i) => new Date(from.getFullYear(), from.getMonth(), i + 1)).map((d) => {
            const list = tasks.filter((t) => dayStart(t.date).getTime() === d.getTime());
            const done = list.filter((t) => t.status === "DONE").length;
            const isToday = d.getTime() === dayStart(new Date()).getTime();
            return (
              <Link key={d.getTime()} href={`?view=gun&date=${iso(d)}`} className={`card flex aspect-square flex-col items-center justify-center !p-1 ${isToday ? "!border-brand" : ""}`}>
                <span className="font-semibold">{d.getDate()}</span>
                {list.length > 0 && <span className={`text-[10px] ${done === list.length ? "text-ok" : "text-muted"}`}>{done}/{list.length}</span>}
              </Link>
            );
          })}
        </div>
      )}

      <details className="card">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><Plus size={16} /> Kendi görevini ekle</summary>
        <form action={addTask} className="mt-3 grid grid-cols-2 gap-2">
          <input name="title" required minLength={2} placeholder="Görev (örn. Paragraf kitabı 20 soru)" className="input col-span-2" aria-label="Görev başlığı" />
          <input name="date" type="date" required defaultValue={iso(ref)} className="input" aria-label="Tarih" />
          <input name="minutes" type="number" min={5} max={600} defaultValue={30} className="input" aria-label="Süre (dk)" />
          <button className="btn-primary col-span-2">Ekle</button>
        </form>
      </details>
    </div>
  );
}
