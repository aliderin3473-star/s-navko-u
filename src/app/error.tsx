"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-md place-items-center px-4 text-center">
      <div className="card w-full space-y-3">
        <p className="text-4xl">😕</p>
        <h1 className="h1">Bir şeyler ters gitti</h1>
        <p className="text-sm text-muted">Sayfa yüklenirken beklenmeyen bir hata oluştu. Verilerin güvende; tekrar deneyebilirsin. Sorun sürerse bu kodu destekle paylaş.</p>
        {error.digest && <p className="rounded-lg bg-soft px-2 py-1 font-mono text-xs">Hata kodu: {error.digest}</p>}
        <div className="flex gap-2">
          <Link href="/panel" className="btn-ghost flex-1">Ana sayfa</Link>
          <button onClick={reset} className="btn-primary flex-1">Tekrar dene</button>
        </div>
      </div>
    </main>
  );
}
