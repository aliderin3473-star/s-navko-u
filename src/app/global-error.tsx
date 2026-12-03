"use client";
// Kök yerleşim (layout) çöktüğünde gösterilir; kendi html/body etiketlerini içermek zorundadır.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, background: "#f6f7fb", color: "#0f172a" }}>
        <div style={{ textAlign: "center", padding: 24, maxWidth: 380 }}>
          <h1 style={{ fontSize: 20 }}>Uygulama şu an açılamadı</h1>
          <p style={{ fontSize: 14, color: "#64748b" }}>Kısa süre sonra tekrar dene.{error.digest ? ` Hata kodu: ${error.digest}` : ""}</p>
          <button onClick={reset} style={{ marginTop: 12, padding: "10px 18px", borderRadius: 12, border: 0, background: "#4f46e5", color: "#fff", fontWeight: 600 }}>Tekrar dene</button>
        </div>
      </body>
    </html>
  );
}
