export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="card !p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-xl font-bold">{value}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}
export function Bar({ value, tone = "brand" }: { value: number; tone?: "brand" | "ok" | "bad" | "warn" }) {
  const v = Math.max(0, Math.min(100, value));
  const c = { brand: "bg-brand", ok: "bg-ok", bad: "bg-bad", warn: "bg-warn" }[tone];
  return <div className="h-2 overflow-hidden rounded-full bg-soft"><div className={`h-full rounded-full ${c}`} style={{ width: `${v}%` }} /></div>;
}
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const toneFor = (p: number) => (p >= 70 ? "ok" : p >= 45 ? "warn" : "bad") as "ok" | "warn" | "bad";
export const toneText = { ok: "text-ok", warn: "text-warn", bad: "text-bad" } as const;
