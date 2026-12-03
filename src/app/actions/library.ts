"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { storage } from "@/lib/storage";
import { storeUpload } from "@/lib/uploads";
import { rateLimit } from "@/lib/ratelimit";

export type UploadState = { error?: string; ok?: boolean } | undefined;

export async function addResource(_: UploadState, fd: FormData): Promise<UploadState> {
  const user = await requireUser();
  if (!rateLimit(`upload:${user.id}`, 20, 3600_000)) return { error: "Çok fazla yükleme yaptınız, biraz sonra tekrar deneyin" };
  const title = z.string().trim().min(1).max(200).safeParse(fd.get("title"));
  if (!title.success) return { error: "Başlık girin" };
  const topicId = fd.get("topicId") ? String(fd.get("topicId")) : null;
  const file = fd.get("file") as File | null;
  const url = String(fd.get("url") ?? "").trim();
  try {
    if (file && file.size > 0) {
      const f = await storeUpload(user.id, file, ["PDF", "AUDIO", "VIDEO", "IMAGE"]);
      await db.resource.create({ data: { userId: user.id, title: title.data, topicId, kind: f.kind === "IMAGE" ? "DOC" : f.kind, fileId: f.id } });
    } else if (url) {
      const u = z.string().url().refine((x) => /^https:\/\//.test(x), "Bağlantı https ile başlamalı").parse(url);
      const kind = /youtube\.com|youtu\.be|vimeo\.com|\.mp4$/i.test(u) ? "VIDEO" : /\.mp3$|spotify|soundcloud/i.test(u) ? "AUDIO" : "LINK";
      await db.resource.create({ data: { userId: user.id, title: title.data, topicId, kind, url: u } });
    } else return { error: "Dosya yükleyin veya bağlantı girin" };
  } catch (e) {
    return { error: e instanceof z.ZodError ? e.issues[0].message : (e as Error).message };
  }
  revalidatePath("/kutuphane");
  return { ok: true };
}

export async function toggleFavorite(resourceId: string) {
  const user = await requireUser();
  const key = { userId_resourceId: { userId: user.id, resourceId } };
  if (await db.resourceFavorite.findUnique({ where: key })) await db.resourceFavorite.delete({ where: key });
  else await db.resourceFavorite.create({ data: { userId: user.id, resourceId } });
  revalidatePath("/kutuphane");
}

export async function deleteResource(id: string) {
  const user = await requireUser();
  const r = await db.resource.findFirst({ where: { id, userId: user.id }, include: { file: true } });
  if (!r) return;
  if (r.file) { await storage.remove(r.file.path); await db.uploadedFile.delete({ where: { id: r.file.id } }); }
  else await db.resource.delete({ where: { id } });
  revalidatePath("/kutuphane");
}
