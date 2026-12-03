import "server-only";
import { db } from "./db";
import { MAX_BYTES, newKey, sniff, storage } from "./storage";

// Dosyayı doğrulayıp depolar. Sunucu işlemi (server action) DEĞİLDİR: yalnızca oturumu zaten doğrulanmış
// işlemlerin içinden, doğrulanmış kullanıcı kimliğiyle çağrılır; istemciden doğrudan çağrılamaz.
export async function storeUpload(userId: string, file: File, allow: string[]) {
  if (!file || file.size === 0) throw new Error("Dosya seçin");
  if (file.size > MAX_BYTES) throw new Error("Dosya en fazla 25 MB olabilir");
  const buf = Buffer.from(await file.arrayBuffer());
  const t = sniff(buf);
  if (!t || !allow.includes(t.kind)) throw new Error("Desteklenmeyen dosya türü");
  const key = newKey(userId);
  await storage.put(key, buf);
  return db.uploadedFile.create({ data: { userId, name: file.name.slice(0, 200), mime: t.mime, size: buf.length, path: key } }).then((f) => ({ ...f, kind: t.kind }));
}
