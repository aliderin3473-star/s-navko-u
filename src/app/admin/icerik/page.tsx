import Link from "next/link";
import { db } from "@/lib/db";
import { addSubjectToExam, createExam, createSubtopic, createTopic, deleteSubtopic, deleteTopic, removeSubjectFromExam, renameSubject, updateExam, updateTopic } from "@/app/actions/admin";

const Inline = ({ action, placeholder, label = "Ekle" }: { action: (fd: FormData) => Promise<void>; placeholder: string; label?: string }) => (
  <form action={action} className="flex gap-2"><input name="name" required placeholder={placeholder} className="input !py-1.5" aria-label={placeholder} /><button className="btn-ghost !py-1.5 text-xs">{label}</button></form>
);

export default async function Icerik({ searchParams }: { searchParams: Promise<{ exam?: string; subject?: string; topic?: string }> }) {
  const sp = await searchParams;
  const exams = await db.exam.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { profiles: true } } } });
  const exam = exams.find((e) => e.id === sp.exam) ?? exams[0];
  const subjects = exam ? await db.examSubject.findMany({ where: { examId: exam.id }, orderBy: { order: "asc" }, include: { subject: { include: { _count: { select: { topics: true } } } } } }) : [];
  const subject = subjects.find((s) => s.subjectId === sp.subject)?.subject;
  const topics = subject ? await db.topic.findMany({ where: { subjectId: subject.id }, orderBy: { order: "asc" }, include: { subtopics: { orderBy: { order: "asc" } }, _count: { select: { questions: true } } } }) : [];
  const topic = topics.find((t) => t.id === sp.topic);
  return (
    <>
      <h1 className="h1">Sınav, Ders ve Konular</h1>
      <div className="flex flex-wrap gap-1.5">{exams.map((e) => <Link key={e.id} href={`?exam=${e.id}`} className={`chip ${e.id === exam?.id ? "!bg-brand !text-brand-fg" : ""}`}>{e.name} ({e._count.profiles})</Link>)}</div>
      <details className="card"><summary className="cursor-pointer text-sm font-semibold">＋ Yeni sınav</summary>
        <form action={createExam} className="mt-3 grid gap-2 sm:grid-cols-5"><input name="code" required placeholder="Kod (örn. YDS)" className="input" aria-label="Kod" /><input name="name" required placeholder="Ad" className="input sm:col-span-2" aria-label="Ad" />
          <input name="durationMin" type="number" defaultValue={150} className="input" aria-label="Süre (dk)" /><input name="wrongPenalty" type="number" step="0.01" defaultValue={0.25} className="input" aria-label="Yanlış katsayısı" /><button className="btn-primary sm:col-span-5">Oluştur</button></form></details>
      {exam && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card space-y-3">
            <form action={updateExam.bind(null, exam.id)} className="grid grid-cols-3 gap-2">
              <label className="col-span-3 text-xs text-muted">Sınav adı<input name="name" defaultValue={exam.name} className="input mt-1" /></label>
              <label className="text-xs text-muted">Süre (dk)<input name="durationMin" type="number" defaultValue={exam.durationMin} className="input mt-1" /></label>
              <label className="text-xs text-muted">Yanlış katsayısı<input name="wrongPenalty" type="number" step="0.01" defaultValue={exam.wrongPenalty} className="input mt-1" /></label>
              <button className="btn-ghost self-end text-xs">Kaydet</button>
            </form>
            <h2 className="font-semibold">Dersler</h2>
            <ul className="space-y-1">{subjects.map(({ subject: s }) => (
              <li key={s.id} className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${s.id === subject?.id ? "bg-soft" : ""}`}>
                <Link href={`?exam=${exam.id}&subject=${s.id}`} className="flex-1">{s.name} <span className="text-xs text-muted">({s._count.topics} konu)</span></Link>
                <form action={removeSubjectFromExam.bind(null, exam.id, s.id)}><button className="text-xs text-muted hover:text-bad" aria-label={`${s.name} dersini sınavdan çıkar`}>Çıkar</button></form>
              </li>))}</ul>
            <Inline action={addSubjectToExam.bind(null, exam.id)} placeholder="Ders adı (varsa bağlanır)" />
          </section>
          {subject && (
            <section className="card space-y-3">
              <form action={renameSubject.bind(null, subject.id)} className="flex gap-2"><input name="name" defaultValue={subject.name} className="input !py-1.5 font-semibold" aria-label="Ders adı" /><button className="btn-ghost !py-1.5 text-xs">Yeniden adlandır</button></form>
              <h2 className="font-semibold">Konular</h2>
              <ul className="space-y-1">{topics.map((t) => (
                <li key={t.id} className={`rounded-xl px-3 py-2 text-sm ${t.id === topic?.id ? "bg-soft" : ""}`}>
                  <div className="flex items-center justify-between gap-2"><Link href={`?exam=${exam.id}&subject=${subject.id}&topic=${t.id}`} className="flex-1">{t.name} <span className="text-xs text-muted">({t._count.questions} soru{t.content ? " · anlatım var" : ""})</span></Link>
                    {t._count.questions === 0 && <form action={deleteTopic.bind(null, t.id)}><button className="text-xs text-muted hover:text-bad">Sil</button></form>}</div>
                  {t.subtopics.length > 0 && <div className="mt-1 flex flex-wrap gap-1">{t.subtopics.map((s) => <form key={s.id} action={deleteSubtopic.bind(null, s.id)}><button className="chip" title="Alt konuyu sil">{s.name} ✕</button></form>)}</div>}
                </li>))}</ul>
              <Inline action={createTopic.bind(null, subject.id)} placeholder="Yeni konu" />
            </section>
          )}
          {topic && (
            <section className="card space-y-2 lg:col-span-2">
              <h2 className="font-semibold">Konu: {topic.name}</h2>
              <form action={updateTopic.bind(null, topic.id)} className="space-y-2">
                <div className="grid grid-cols-4 gap-2"><input name="name" defaultValue={topic.name} className="input col-span-3" aria-label="Konu adı" /><input name="order" type="number" defaultValue={topic.order} className="input" aria-label="Sıra" /></div>
                <textarea name="content" rows={10} defaultValue={topic.content ?? ""} placeholder="Konu anlatımı (öğrenciler ders sayfasında görür). Başlık için satır başına ## yazabilirsiniz." className="input font-mono text-xs" aria-label="Konu anlatımı" />
                <button className="btn-primary">Kaydet</button>
              </form>
              <Inline action={createSubtopic.bind(null, topic.id)} placeholder="Yeni alt konu" />
            </section>
          )}
        </div>
      )}
    </>
  );
}
