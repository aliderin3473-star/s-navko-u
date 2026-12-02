"use client";
import { useActionState, useEffect, useRef } from "react";
import { addResource } from "@/app/actions/library";

export function ResourceForm({ children }: { children: React.ReactNode }) {
  const [state, action, pending] = useActionState(addResource, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="mt-3 space-y-2">
      <input name="title" required maxLength={200} placeholder="Başlık" className="input" aria-label="Başlık" />
      {children}
      <label className="label" htmlFor="file">Dosya (PDF, MP3, MP4, görsel · en fazla 25 MB)</label>
      <input id="file" name="file" type="file" accept=".pdf,.mp3,.mp4,.png,.jpg,.jpeg,.webp" className="input" />
      <input name="url" type="url" placeholder="…veya bağlantı (YouTube, ses, web sayfası)" className="input" aria-label="Bağlantı" />
      {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-ok">Kaynak eklendi.</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Yükleniyor…" : "Ekle"}</button>
    </form>
  );
}
