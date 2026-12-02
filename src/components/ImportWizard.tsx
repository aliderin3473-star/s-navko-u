"use client";
import { useActionState, useState, useTransition } from "react";
import { commitImport, previewImport } from "@/app/actions/admin";

const T: Record<string, string> = { SINGLE: "Tek", MULTI: "Çoklu", TRUE_FALSE: "D/Y", EASY: "Kolay", MEDIUM: "Orta", HARD: "Zor", PAST_EXAM: "Çıkmış", ORIGINAL: "Özgün" };

export function ImportWizard() {
  const [preview, action, loading] = useActionState(previewImport, undefined);
  const [done, setDone] = useState<number | null>(null);
  const [saving, start] = useTransition();
  const ok = preview && "valid" in preview ? preview : null;
  return (
    <div className="space-y-4">
      <form action={action} className="card space-y-3" onSubmit={() => setDone(null)}>
        <p className="text-sm">1. Şablonu indirin: <a href="/api/admin/template?format=xlsx" className="font-semibold text-brand">Excel (.xlsx)</a> · <a href="/api/admin/template?format=csv" className="font-semibold text-brand">CSV</a></p>
        <label className="block text-sm">2. Doldurduğunuz dosyayı seçin (en fazla 5000 soru)<input name="file" type="file" required accept=".csv,.xlsx,text/csv" className="input mt-1" /></label>
        <button className="btn-primary" disabled={loading}>{loading ? "Doğrulanıyor…" : "3. Doğrula ve önizle"}</button>
        {preview && "fatal" in preview && <p role="alert" className="text-sm text-bad">{preview.fatal}</p>}
      </form>

      {ok && (
        <section className="card space-y-3">
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="chip !bg-ok/15 !text-ok">{ok.valid.length} aktarılacak</span>
            <span className="chip !bg-bad/10 !text-bad">{new Set(ok.errors.map((e) => e.row)).size} hatalı satır</span>
            <span className="chip !bg-warn/15 !text-warn">{ok.warnings.length} uyarı</span>
            <span className="chip">{ok.total} satır okundu</span>
          </div>
          {ok.errors.length > 0 && <details open className="rounded-xl bg-bad/5 p-3 text-sm"><summary className="cursor-pointer font-semibold text-bad">Hatalar (bu satırlar aktarılmaz)</summary>
            <ul className="mt-2 max-h-60 space-y-0.5 overflow-auto">{ok.errors.slice(0, 300).map((e, i) => <li key={i}><b>Satır {e.row}:</b> {e.message}</li>)}</ul></details>}
          {ok.warnings.length > 0 && <details className="rounded-xl bg-warn/10 p-3 text-sm"><summary className="cursor-pointer font-semibold">Uyarılar</summary>
            <ul className="mt-2 max-h-60 space-y-0.5 overflow-auto">{ok.warnings.slice(0, 300).map((e, i) => <li key={i}><b>Satır {e.row}:</b> {e.message}</li>)}</ul></details>}
          {ok.valid.length > 0 && (
            <div className="max-h-96 overflow-auto rounded-xl border border-line">
              <table className="w-full text-xs"><thead className="sticky top-0 bg-card text-left text-muted"><tr><th className="p-2">Satır</th><th>Ders / Konu</th><th>Soru</th><th>Tür</th><th>Zorluk</th><th>Doğru</th><th>Köken</th></tr></thead>
                <tbody>{ok.valid.slice(0, 200).map((r) => (
                  <tr key={r.row} className="border-t border-line"><td className="p-2">{r.row}</td><td>{r.subjectName}<br /><span className="text-muted">{r.topicName}{r.subtopicName && ` › ${r.subtopicName}`}</span></td>
                    <td className="max-w-xs"><span className="line-clamp-2">{r.stem}</span></td><td>{T[r.type]}</td><td>{T[r.difficulty]}</td><td>{r.options.filter((o) => o.isCorrect).map((o) => o.label).join(",")}</td><td>{T[r.origin]}</td></tr>
                ))}</tbody></table>
              {ok.valid.length > 200 && <p className="p-2 text-center text-xs text-muted">… ve {ok.valid.length - 200} soru daha</p>}
            </div>
          )}
          {done === null ? (
            <button className="btn-primary w-full" disabled={!ok.valid.length || saving} onClick={() => start(async () => setDone((await commitImport(ok.valid)).created))}>
              {saving ? "Aktarılıyor…" : `${ok.valid.length} soruyu aktar`}</button>
          ) : <p role="status" className="rounded-xl bg-ok/10 p-3 text-center font-semibold text-ok">{done} soru başarıyla aktarıldı ✓</p>}
        </section>
      )}
    </div>
  );
}
