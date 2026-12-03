"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

/** Uygulama içi bir önceki sayfa yoksa (doğrudan bağlantı, yenileme) gidilecek üst sayfa. */
function parentOf(path: string) {
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "denemeler" && parts[1] === "sonuc") return "/denemeler";
  if (parts[0] === "coz") return "/sorular";
  return parts.length > 1 ? `/${parts.slice(0, -1).join("/")}` : "/panel";
}

export function BackButton() {
  const path = usePathname();
  const router = useRouter();
  const visits = useRef(0);
  useEffect(() => { visits.current += 1; }, [path]);

  if (path === "/panel") return null;
  const goBack = () => (visits.current > 1 ? router.back() : router.push(parentOf(path)));
  return (
    <button type="button" onClick={goBack} aria-label="Geri git"
      className="mb-3 inline-flex items-center gap-1 rounded-full border border-line bg-card py-1.5 pl-2 pr-3.5 text-sm font-medium text-fg shadow-sm transition hover:bg-soft active:scale-95">
      <ChevronLeft size={18} strokeWidth={2.4} />Geri
    </button>
  );
}
