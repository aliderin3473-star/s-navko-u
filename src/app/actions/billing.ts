"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getProvider, PRICES } from "@/lib/billing";

export async function startCheckout(fd: FormData) {
  const user = await requireUser();
  const period = z.enum(["MONTHLY", "YEARLY"]).parse(fd.get("period"));
  const provider = getProvider();
  if (!provider) redirect("/abonelik?odeme=kapali");
  const payment = await db.payment.create({ data: { userId: user.id, provider: provider.id, amount: PRICES[period].amount, status: "PENDING" } });
  const { redirectUrl } = await provider.createCheckout({ userId: user.id, period, amount: payment.amount, paymentId: payment.id });
  redirect(redirectUrl);
}
