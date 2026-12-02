import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SwRegister } from "@/components/SwRegister";

export const metadata: Metadata = {
  title: "SınavKoç — Akıllı Sınav Hazırlık",
  description: "Yapay zekâ destekli kişisel sınav hazırlık platformu",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "SınavKoç", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f7fb" }, { media: "(prefers-color-scheme: dark)", color: "#0b1020" }],
  width: "device-width", initialScale: 1, viewportFit: "cover",
};

// Tema, boyamadan önce uygulanır (yanıp sönme olmaz).
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="font-sans antialiased">{children}<SwRegister /></body>
    </html>
  );
}
