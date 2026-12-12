import { Header } from "@/shared/layout/header";
import { MobileNav } from "@/shared/layout/mobile-nav";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <div className="pb-16 md:pb-0">{children}</div>
      <MobileNav />
    </>
  );
}
