import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { ScoreCalculator } from "@/components/ScoreCalculator";

export const metadata = { title: "Puan Hesapla" };

export default async function Puan() {
  const { profile } = await requireProfile();
  const exam = await db.exam.findUnique({ where: { id: profile.examId }, select: { code: true } });
  return (
    <div className="space-y-4">
      <div><h1 className="h1">Puan Hesapla</h1><p className="text-sm text-muted">Doğru ve yanlış sayılarını gir; netini ve tahmini puanını anında gör.</p></div>
      <ScoreCalculator defaultExam={exam?.code ?? "YKS"} />
    </div>
  );
}
