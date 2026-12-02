// Basit bellek içi sabit pencere oran sınırlayıcı (tek sunucu). Çoklu sunucuda Redis tabanlı sürümle değiştirilmeli.
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return true; }
  if (h.n >= limit) return false;
  h.n++;
  return true;
}
