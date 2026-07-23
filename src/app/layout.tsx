import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { auth } from "@/auth";
import { Icon } from "@/components/icons";
import { Nav } from "@/components/nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "StockSignal", template: "%s · StockSignal" },
  description: "Inventory alerts and stock movement history for small businesses.",
  icons: { icon: "/icon.svg" }
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const session = process.env.DEMO_MODE === "true" ? null : await auth();
  const userName = process.env.DEMO_MODE === "true" ? "Maya Santos" : session?.user?.name ?? "Local user";
  const businessName = process.env.DEMO_MODE === "true" ? "Northstar Supply" : session?.user?.businessName ?? "StockSignal";
  const role = process.env.DEMO_MODE === "true" ? "Owner" : session?.user?.role?.replaceAll("_", " ").toLowerCase().replace(/^\w/, (value) => value.toUpperCase()) ?? "Signed out";
  return <html lang="en"><body><div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/"><Image className="brand-mark" src="/icon.svg" alt="" width={32} height={32} priority /><span>StockSignal</span></Link>
      <Nav />
      <div className="sidebar-footer"><strong>{userName}</strong><span>{role} · {businessName}</span></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <form className="topbar-search" action="/products"><label className="sr-only" htmlFor="global-search">Search inventory</label><input id="global-search" className="input" type="search" name="query" placeholder="Search product name or SKU" /></form>
        <Link className="button button-primary" href="/products/new"><Icon name="plus" width={18} height={18} />Add product</Link>
      </header>
      <Nav mobile />
      {children}
    </main>
  </div></body></html>;
}
