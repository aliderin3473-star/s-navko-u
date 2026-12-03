import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

// İki ayrı oturum: öğrenci uygulaması ("sid", 30 gün) ve yönetim paneli ("asid", 12 saat, strict).
// Yönetici jetonu "scope: admin" taşır; öğrenci jetonu yönetim paneline, yönetici jetonu öğrenci uygulamasına geçmez.
const COOKIE = "sid";
const ADMIN_COOKIE = "asid";
const key = () => {
  const s = process.env.AUTH_SECRET ?? "";
  // Üretimde zayıf/varsayılan anahtarla çalışmayı reddet (oturum sahteciliğine karşı)
  if (process.env.NODE_ENV === "production" && (s.length < 32 || /change-me|dev-only/.test(s)) && process.env.ALLOW_DEV_SECRET !== "true")
    throw new Error("AUTH_SECRET üretim için güçlü bir değer olmalı (en az 32 karakter, rastgele)");
  return new TextEncoder().encode(s);
};

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId, scope: "user" })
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

export async function createAdminSession(userId: string) {
  const token = await new SignJWT({ sub: userId, scope: "admin" })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("12h").sign(key());
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 12,
  });
}

export async function destroyAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

const loadUser = (id: string) => db.user.findUnique({
  where: { id }, select: { id: true, name: true, email: true, role: true, disabled: true },
}).then((u) => (u && !u.disabled ? u : null));

// Yönetim paneli oturumu: yalnızca yönetici jetonu ve hâlâ ADMIN rolündeki, askıda olmayan hesap.
export const getAdmin = cache(async () => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (payload.scope !== "admin") return null;
    const u = await loadUser(payload.sub as string);
    return u?.role === "ADMIN" ? u : null;
  } catch {
    return null;
  }
});

export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (payload.scope === "admin") return null;
    return await loadUser(payload.sub as string);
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
  const u = await getAdmin();
  if (!u) redirect("/admin/giris");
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
  if (!profile) redirect("/profil?yeni=1");
  return { user, profile };
}
