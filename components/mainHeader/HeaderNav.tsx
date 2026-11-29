"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUserId } from "@/components/hooks";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Home and Marketplace are public; My purchases needs a logged in user
export const HeaderNav = () => {
  const pathname = usePathname();
  const userId = useUserId();

  // The longest match wins, so /dashboard/<id> is not active on /dashboard/<id>/my-purchases
  const linkList = [
    { href: "/", label: "Home" },
    { href: "/marketplace", label: "Marketplace" },
    ...(userId
      ? [
          { href: `/dashboard/${userId}/my-purchases`, label: "My purchases" },
          { href: `/dashboard/${userId}`, label: "Dashboard" },
        ]
      : []),
  ];

  const activeHref = linkList
    .map((link) => link.href)
    .filter((href) =>
      href === "/" ? pathname === "/" : pathname.startsWith(href),
    )
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav className="flex items-center gap-1 whitespace-nowrap">
      {linkList.map(({ href, label }) => (
        <Button
          key={href}
          variant="ghost"
          nativeButton={false}
          render={<Link href={href} />}
          className={cn(
            href === activeHref &&
              "bg-blue-50 font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60",
          )}
        >
          {label}
        </Button>
      ))}
    </nav>
  );
};
