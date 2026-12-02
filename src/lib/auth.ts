import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

const COOKIE = "sid";
const key = () => {
  const s = process.env.AUTH_SECRET ?? "";
  // Üretimde zayıf/varsayılan anahtarla çalışmayı reddet (oturum sahteciliğine karşı)
  if (process.env.NODE_ENV === "production" && (s.length < 32 || /change-me|dev-only/.test(s)) && process.env.ALLOW_DEV_SECRET !== "true")
    throw new Error("AUTH_SECRET üretim için güçlü bir değer olmalı (en az 32 karakter, rastgele)");
  return new TextEncoder().encode(s);
};

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return await db.user.findUnique({
      where: { id: payload.sub as string },
      select: { id: true, name: true, email: true, role: true, disabled: true },
    }).then((u) => (u && !u.disabled ? u : null));
  } catch {
    return null;
  }
});

export async function requireUser() {
  const u = await getUser();
  if (!u) redirect("/giris");
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "ADMIN") redirect("/panel");
  return u;
}

export const getActiveProfile = cache(async (userId: string) =>
  db.studentProfile.findFirst({
    where: { userId, isActive: true },
    include: { exam: true },
    orderBy: { createdAt: "asc" },
  }),
);

export async function requireProfile() {
  const user = await requireUser();
  const profile = await getActiveProfile(user.id);
  if (!profile) redirect(user.role === "ADMIN" ? "/admin" : "/profil?yeni=1");
  return { user, profile };
}
