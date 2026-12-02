import "server-only";
import { randomUUID } from "crypto";
import { db } from "./db";
import { startOfDay } from "./stats";

export const PLANS = {
  FREE: { name: "Ücretsiz", dailyQuestions: 100, dailyAi: 5, mocksPerWeek: 2 },
  PREMIUM: { name: "Premium", dailyQuestions: Infinity, dailyAi: 100, mocksPerWeek: Infinity },
} as const;
export const PRICES = { MONTHLY: { amount: 14900, label: "Aylık", months: 1 }, YEARLY: { amount: 119900, label: "Yıllık", months: 12 } } as const;
export type Period = keyof typeof PRICES;

export async function getPlan(userId: string) {
  const s = await db.subscription.findFirst({ where: { userId, plan: "PREMIUM", endsAt: { gt: new Date() } }, orderBy: { endsAt: "desc" } });
  return { plan: s ? ("PREMIUM" as const) : ("FREE" as const), endsAt: s?.endsAt ?? null };
}

export async function questionQuota(userId: string) {
  const { plan } = await getPlan(userId);
  const used = await db.questionAttempt.count({ where: { userId, createdAt: { gte: startOfDay() }, mockResultId: null } });
  const limit = PLANS[plan].dailyQuestions;
  return { plan, used, limit, left: limit - used };
}

export async function mockQuota(userId: string) {
  const { plan } = await getPlan(userId);
  const used = await db.mockExam.count({ where: { ownerId: userId, createdAt: { gte: new Date(Date.now() - 7 * 86400000) } } });
  return { plan, used, limit: PLANS[plan].mocksPerWeek, ok: used < PLANS[plan].mocksPerWeek };
}

// Ödeme sağlayıcı soyutlaması. Gerçek sağlayıcı (iyzico, Stripe, PayTR...) bu arayüzü uygular;
// ödeme onayı yalnızca sağlayıcının imzalı webhook'u ile verilmelidir.
export interface PaymentProvider {
  id: string;
  createCheckout(input: { userId: string; period: Period; amount: number; paymentId: string }): Promise<{ redirectUrl: string }>;
}

// Yalnızca geliştirme/test için: ödemeyi anında başarılı sayar. Üretimde PAYMENT_PROVIDER ayarlanmadıkça satın alma kapalıdır.
const mockProvider: PaymentProvider = {
  id: "mock",
  async createCheckout({ paymentId }) { await completePayment(paymentId, `mock_${randomUUID()}`); return { redirectUrl: "/abonelik?odeme=basarili" }; },
};

export function getProvider(): PaymentProvider | null {
  if (process.env.PAYMENT_PROVIDER === "mock" && (process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENTS === "true")) return mockProvider;
  return null; // gerçek sağlayıcı adaptörü burada seçilir
}

// Sağlayıcı onayı (webhook) sonrası çağrılır: ödemeyi PAID yapar ve premium süresini uzatır (idempotent).
export async function completePayment(paymentId: string, providerRef: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p || p.status === "PAID") return;
  const userId = p.userId;
  if (!userId) { await db.payment.update({ where: { id: p.id }, data: { status: "FAILED", providerRef } }); return; } // hesap silinmiş
  const period = (p.amount === PRICES.YEARLY.amount ? "YEARLY" : "MONTHLY") as Period;
  const { endsAt } = await getPlan(userId);
  const start = endsAt && endsAt > new Date() ? endsAt : new Date();
  const end = new Date(start); end.setMonth(end.getMonth() + PRICES[period].months);
  await db.$transaction(async (tx) => {
    const sub = await tx.subscription.create({ data: { userId, plan: "PREMIUM", period, provider: p.provider, startsAt: start, endsAt: end } });
    await tx.payment.update({ where: { id: p.id }, data: { status: "PAID", providerRef, subscriptionId: sub.id } });
  });
}
