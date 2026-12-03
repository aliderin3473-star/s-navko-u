"use client";
import { useActionState, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { deleteAccount } from "@/app/actions/profile";

export function AccountData({ isAdmin }: { isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">Verilerim</h2>
      <p className="text-xs text-muted">KVKK kapsamındaki haklarını buradan kullanabilirsin. Ayrıntılar <a href="/gizlilik" className="font-semibold text-brand underline">aydınlatma metninde</a>.</p>
      <a href="/api/hesap/veri" className="btn-ghost w-full" download><Download size={16} /> Verilerimi indir (JSON)</a>
      {!isAdmin && (!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn-ghost w-full !border-bad/40 text-bad"><Trash2 size={16} /> Hesabımı sil</button>
      ) : (
        <form action={action} className="space-y-2 rounded-xl border border-bad/40 p-3">
          <p className="text-sm font-semibold text-bad">Hesabın kalıcı olarak silinecek</p>
          <p className="text-xs text-muted">Çözdüğün sorular, yanlış defterin, notların, kartların, programın, deneme sonuçların ve yüklediğin dosyalar geri getirilemez şekilde silinir. Yasal zorunluluk nedeniyle ödeme kayıtları kimliğinle bağı kesilerek saklanır.</p>
          <div><label className="label" htmlFor="del-pw">Şifren</label><input id="del-pw" name="password" type="password" required autoComplete="current-password" className="input" /></div>
          <div><label className="label" htmlFor="del-confirm">Onay için SİL yaz</label><input id="del-confirm" name="confirm" required autoComplete="off" className="input" /></div>
          {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost flex-1">Vazgeç</button>
            <button disabled={pending} className="btn flex-1 bg-bad text-white">{pending ? "Siliniyor…" : "Kalıcı olarak sil"}</button>
          </div>
        </form>
      ))}
    </section>
  );
}
