"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const items: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/products", label: "Products", icon: "products" },
  { href: "/low-stock", label: "Low stock", icon: "alert" },
  { href: "/history", label: "History", icon: "history" },
  { href: "/categories", label: "Categories", icon: "categories" },
  { href: "/settings", label: "Settings", icon: "settings" }
];

export function Nav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return <nav className={mobile ? "mobile-nav" : "nav-list"} aria-label="Primary navigation">
    {items.map((item) => {
      const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
      return <Link key={item.href} href={item.href} className={`nav-link${active ? " active" : ""}`}><Icon name={item.icon} className="nav-icon" />{item.label}</Link>;
    })}
  </nav>;
}
