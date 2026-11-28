import Link from "next/link";
import { Logo } from "@/components/Logo";
import { HeaderNav } from "@/components/mainHeader/HeaderNav";
import { HeaderActions } from "@/components/mainHeader/HeaderActions";

export function MainHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Mobile: logo and wallet on the first row, the links below. Desktop: one row */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 md:h-16 md:flex-nowrap md:py-0">
        <Link href="/">
          <Logo className="h-8" />
        </Link>
        <div className="order-last w-full overflow-x-auto md:order-none md:ml-auto md:w-auto">
          <HeaderNav />
        </div>
        <HeaderActions />
      </div>
    </header>
  );
}
