import "server-only";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

// Depolama soyutlaması: şimdilik yerel disk (public dışında). S3 uyumlu sürücü aynı arayüzle eklenebilir.
export interface StorageDriver { put(key: string, data: Buffer): Promise<void>; get(key: string): Promise<Buffer>; remove(key: string): Promise<void> }
const ROOT = path.resolve(process.env.STORAGE_DIR ?? "storage");
const local: StorageDriver = {
  async put(key, data) { const p = path.join(ROOT, key); await mkdir(path.dirname(p), { recursive: true }); await writeFile(p, data); },
  async get(key) { return readFile(path.join(ROOT, key)); },
  async remove(key) { await unlink(path.join(ROOT, key)).catch(() => {}); },
};
export const storage = local;

export const MAX_BYTES = 25 * 1024 * 1024;
// Uzantıya değil dosya imzasına (magic bytes) göre tür tespiti.
const SIGS: { mime: string; kind: string; test: (b: Buffer) => boolean }[] = [
  { mime: "application/pdf", kind: "PDF", test: (b) => b.subarray(0, 5).toString() === "%PDF-" },
  { mime: "image/png", kind: "IMAGE", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/jpeg", kind: "IMAGE", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/webp", kind: "IMAGE", test: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  { mime: "audio/mpeg", kind: "AUDIO", test: (b) => b.subarray(0, 3).toString() === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) },
  { mime: "video/mp4", kind: "VIDEO", test: (b) => b.subarray(4, 8).toString() === "ftyp" },
];
export function sniff(buf: Buffer) { return SIGS.find((s) => s.test(buf)) ?? null; }
export const newKey = (userId: string) => `${userId}/${randomUUID()}`;
