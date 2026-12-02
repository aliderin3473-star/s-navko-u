import { ThemeToggle } from "@/components/ThemeToggle";
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div className="text-2xl font-bold">Sınav<span className="text-brand">Koç</span></div>
        <ThemeToggle />
      </div>
      {children}
    </main>
  );
}
