import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { allSubjectsTree } from "@/lib/admin-data";
import { QuestionForm } from "@/components/QuestionForm";

export default async function EditQuestion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [subjects, q] = await Promise.all([allSubjectsTree(), id === "yeni" ? null : db.question.findUnique({ where: { id }, include: { options: { orderBy: { label: "asc" } }, _count: { select: { attempts: true, reports: true } } } })]);
  if (id !== "yeni" && !q) notFound();
  return (
    <>
      <div><Link href="/admin/sorular" className="text-xs text-muted">← Sorular</Link><h1 className="h1">{q ? "Soruyu düzenle" : "Yeni soru"}</h1>
        {q && <p className="text-xs text-muted">{q._count.attempts} çözüm · {q._count.reports} rapor · {q.isActive ? "Aktif" : "Pasif"}</p>}</div>
      <QuestionForm subjects={subjects} q={q} />
    </>
  );
}
