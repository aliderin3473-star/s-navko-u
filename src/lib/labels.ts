import type { WrongReason } from "@prisma/client";
export const REASONS: Record<WrongReason, string> = {
  KNOWLEDGE: "Bilgi eksikliği", ATTENTION: "Dikkat hatası", MISREAD: "Yanlış yorumlama",
  CONCEPT: "Kavram karışıklığı", TIME: "Süre problemi", GUESS: "Tahmin",
};
export const DIFF: Record<string, string> = { EASY: "Kolay", MEDIUM: "Orta", HARD: "Zor" };
export const ORIGIN: Record<string, string> = { PAST_EXAM: "Çıkmış soru", ORIGINAL: "Özgün", AI_GENERATED: "AI üretimi" };
