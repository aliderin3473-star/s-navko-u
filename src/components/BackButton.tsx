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
    <button type="button" onClick={goBack} aria-label="Geri git" title="Geri"
      className="sticky top-3 z-20 mb-2 grid size-9 place-items-center rounded-full border border-line bg-card/90 text-fg shadow-sm backdrop-blur transition hover:bg-soft active:scale-90">
      <ChevronLeft size={20} strokeWidth={2.5} />
    </button>
  );
}
