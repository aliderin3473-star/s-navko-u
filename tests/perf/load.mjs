// Basit yük testi: N eşzamanlı sanal kullanıcı, farklı öğrenci oturumlarıyla sayfa ister; p50/p95/rps raporlar.
import { createRequire } from "module";
const { SignJWT } = createRequire(import.meta.url)("jose");
const BASE = process.env.BASE ?? "http://localhost:3100", C = Number(process.env.C ?? 50), N = Number(process.env.N ?? 1000), U = Number(process.env.PERF_U ?? 500);
const key = new TextEncoder().encode(process.env.AUTH_SECRET);
const tokens = await Promise.all(Array.from({ length: U }, (_, i) => new SignJWT({ sub: `pu${i}` }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h").sign(key)));
const paths = (process.env.PATHS ?? "/panel,/coz?count=20,/yanlislar,/istatistik,/dersler,/program").split(",");
for (const path of paths) {
  const lat = []; let i = 0, fail = 0; const t0 = performance.now();
  await Promise.all(Array.from({ length: C }, async () => {
    while (i < N) { const n = i++; const s = performance.now();
      const r = await fetch(BASE + path, { headers: { cookie: `sid=${tokens[n % U]}` }, redirect: "manual" }).catch(() => null);
      if (!r || r.status !== 200) fail++; else await r.arrayBuffer();
      lat.push(performance.now() - s); }
  }));
  const secs = (performance.now() - t0) / 1000; lat.sort((a, b) => a - b);
  const q = (p) => Math.round(lat[Math.floor(lat.length * p)]);
  console.log(`${path.padEnd(18)} istek=${N} eşzamanlı=${C} rps=${(N / secs).toFixed(0)} p50=${q(0.5)}ms p95=${q(0.95)}ms p99=${q(0.99)}ms hata=${fail}`);
}
