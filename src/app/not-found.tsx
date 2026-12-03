import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-md place-items-center px-4 text-center">
      <div className="card w-full space-y-3">
        <p className="text-4xl">🧭</p>
        <h1 className="h1">Sayfa bulunamadı</h1>
        <p className="text-sm text-muted">Aradığın sayfa taşınmış ya da hiç var olmamış olabilir.</p>
        <Link href="/panel" className="btn-primary w-full">Ana sayfaya dön</Link>
      </div>
    </main>
  );
}
