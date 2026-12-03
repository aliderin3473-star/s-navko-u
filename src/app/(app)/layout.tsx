import { BackButton } from "@/components/BackButton";
import { OfflineSync } from "@/components/OfflineSync";
import { requireUser } from "@/lib/auth";
import { BottomNav, SideNav } from "@/components/Nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <main className="mx-auto w-full max-w-3xl px-4 pb-32 pt-5 md:pb-10"><BackButton />{children}</main>
      <OfflineSync />
      <BottomNav />
    </div>
  );
}
