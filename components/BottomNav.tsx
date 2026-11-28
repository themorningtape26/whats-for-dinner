"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookIcon, ListIcon, PantryIcon, PlanIcon } from "./Icons";

const TABS = [
  { href: "/", label: "PLAN", Icon: PlanIcon },
  { href: "/pantry", label: "PANTRY", Icon: PantryIcon },
  { href: "/recipes", label: "RECIPES", Icon: BookIcon },
  { href: "/list", label: "LIST", Icon: ListIcon },
];

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      <div className="nav-inner">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}>
              <Icon size={20} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
