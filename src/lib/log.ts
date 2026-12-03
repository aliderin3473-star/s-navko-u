// Yapılandırılmış (JSON satırı) hata kaydı. Barındırma ortamının log toplayıcısı bu satırları doğrudan okuyabilir.
// Kişisel veri (e-posta, şifre, cevap içeriği) yazılmaz; yalnızca kimlik ve teknik bağlam.
export function logError(scope: string, err: unknown, ctx: Record<string, unknown> = {}) {
  const e = err instanceof Error ? err : new Error(String(err));
  console.error(JSON.stringify({ level: "error", time: new Date().toISOString(), scope, message: e.message, digest: (e as { digest?: string }).digest, stack: e.stack?.split("\n").slice(0, 6).join("\n"), ...ctx }));
}
export function logInfo(scope: string, message: string, ctx: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level: "info", time: new Date().toISOString(), scope, message, ...ctx }));
}
