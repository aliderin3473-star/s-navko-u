"use client";
import { useState } from "react";

const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };

export function PushToggle({ publicKey }: { publicKey: string | null }) {
  const [msg, setMsg] = useState("");
  if (!publicKey) return <p className="text-xs text-muted">Anlık (push) bildirimler sunucuda henüz yapılandırılmadı.</p>;
  const enable = async () => {
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setMsg("Tarayıcın anlık bildirimleri desteklemiyor. iPhone'da önce uygulamayı ana ekrana ekle.");
      if ((await Notification.requestPermission()) !== "granted") return setMsg("Bildirim izni verilmedi.");
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) });
      const r = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub) });
      setMsg(r.ok ? "Anlık bildirimler açıldı ✓" : "Kaydedilemedi, tekrar dene.");
    } catch { setMsg("Bir hata oluştu, tekrar dene."); }
  };
  return <div className="space-y-1"><button type="button" onClick={enable} className="btn-ghost w-full text-sm">🔔 Bu cihazda anlık bildirimleri aç</button>{msg && <p role="status" className="text-xs text-muted">{msg}</p>}</div>;
}
