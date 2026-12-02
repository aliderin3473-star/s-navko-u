"use client";
export function ThemeToggle() {
  return (
    <button aria-label="Temayı değiştir" className="btn-ghost !px-3" onClick={() => {
      const dark = document.documentElement.classList.toggle("dark");
      try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
    }}>
      <span className="dark:hidden">🌙</span><span className="hidden dark:inline">☀️</span>
    </button>
  );
}
