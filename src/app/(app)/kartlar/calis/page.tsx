import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CardStudy } from "@/components/CardStudy";

export default async function Calis() {
  const user = await requireUser();
  const cards = await db.flashcard.findMany({ where: { userId: user.id, nextReviewAt: { lte: new Date() } }, orderBy: { nextReviewAt: "asc" }, take: 50, select: { id: true, front: true, back: true } });
  return <CardStudy cards={cards} />;
}
