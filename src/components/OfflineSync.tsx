"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { answerQuestion } from "@/app/actions/study";
import { QUEUE_EVENT, readQueue, writeQueue } from "@/lib/offline-queue";

// Çevrimdışı durumunu gösterir ve biriken cevapları bağlantı gelince sırayla gönderir.
export function OfflineSync() {
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const busy = useRef(false);

  const flush = useCallback(async () => {
    if (busy.current || !navigator.onLine) return;
    busy.current = true;
    let sent = 0, quota = false;
    try {
      for (const item of readQueue()) {
        try {
          const r = await answerQuestion(item.questionId, item.selected, item.spent);
          if ("quotaExceeded" in r) quota = true;
          else sent++;
          writeQueue(readQueue().filter((x) => !(x.questionId === item.questionId && x.at === item.at)));
        } catch {
          if (!navigator.onLine) break; // bağlantı yine koptu: kalanlar sırada bekler
          const tries = (item.tries ?? 0) + 1; // sunucu hatası: 3 denemeden sonra bırak (ör. soru silinmiş)
          writeQueue(readQueue().flatMap((x) => (x.questionId === item.questionId && x.at === item.at ? (tries >= 3 ? [] : [{ ...x, tries }]) : [x])));
        }
      }
    } finally { busy.current = false; }
    if (sent) setMsg(`Çevrimdışı verdiğin ${sent} cevap kaydedildi. Sonuçlar yanlış defterine ve istatistiklerine işlendi.`);
    else if (quota) setMsg("Günlük ücretsiz kotan dolduğu için bazı çevrimdışı cevaplar kaydedilemedi.");
  }, []);

  useEffect(() => {
    const sync = () => { setOnline(navigator.onLine); setPending(readQueue().length); };
    const goOnline = () => { sync(); flush(); };
    sync(); flush();
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", sync);
    window.addEventListener(QUEUE_EVENT, sync);
    return () => { window.removeEventListener("online", goOnline); window.removeEventListener("offline", sync); window.removeEventListener(QUEUE_EVENT, sync); };
  }, [flush]);

  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 5000); return () => clearTimeout(t); }, [msg]);

  if (online && !pending && !msg) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[calc(env(safe-area-inset-top)+8px)]">
      <p className={`max-w-md rounded-xl px-3 py-2 text-center text-xs font-semibold shadow-lg ${!online ? "bg-warn text-white" : "bg-fg text-bg"}`}>
        {!online ? `Çevrimdışısın. Çözmeye devam edebilirsin${pending ? `; ${pending} cevap bağlantı gelince gönderilecek` : ""}.` : msg ?? `${pending} çevrimdışı cevap gönderiliyor…`}
      </p>
    </div>
  );
}
