"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoLoader from "./LogoLoader";

const analysisLinks = [
  { href: "/hotspots", label: "1. Hotspots" },
  { href: "/sites", label: "2. Legal sites" },
  { href: "/impact", label: "3. Impact" },
];

type Props = {
  title: string;
  subtitle: string;
  onSignOut: () => void;
  isLoading: boolean;
  showLoader?: boolean;
  actions?: ReactNode;
  children: ReactNode;
};

export default function AdminShell({
  title,
  subtitle,
  onSignOut,
  isLoading,
  showLoader = isLoading,
  actions,
  children,
}: Props) {
  const pathname = usePathname();
  const link = (href: string) =>
    `whitespace-nowrap rounded-lg px-3 py-3 text-sm ${
      pathname === href
        ? "bg-[#eaf0e6] font-semibold text-[#264213]"
        : "text-[#264213] hover:bg-[#eaf0e6]"
    }`;

  // Keep already-loaded maps mounted during refreshes so route transitions
  // don't tear down and recreate Leaflet against a reused DOM container.
  if (showLoader) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-white">
        <LogoLoader className="h-28 w-28" />
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white font-sans text-sm text-[#17201b] lg:h-dvh">
      <header className="flex flex-wrap items-center gap-4 bg-[#264213] px-4 py-3 text-white sm:px-6">
        <Link
          href="/"
          aria-label="Ntaya home"
          className="flex h-16 w-20 shrink-0 items-center justify-center rounded-md bg-white p-1.5 sm:h-[4.5rem] sm:w-24"
        >
          <Image
            alt="Ntaya"
            src="/logo.png"
            width={1046}
            height={785}
            priority
            className="h-full w-full object-contain"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-white">{title}</h1>
          <p className="mt-1 text-white/75">{subtitle}</p>
        </div>
        {actions}
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <nav
          aria-label="Admin"
          className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#e3e7e0] bg-white p-3 lg:w-56 lg:items-stretch lg:flex-col lg:overflow-visible lg:border-b-0 lg:border-r"
        >
          <div className="hidden px-3 pb-1 pt-2 text-xs text-[#4b574f] lg:block">
            Navigation
          </div>
          <Link href="/" className={link("/")}>
            Reports
          </Link>
          <div className="hidden px-3 pb-1 pt-4 text-xs text-[#4b574f] lg:block">
            Spatial analysis
          </div>
          {analysisLinks.map((item) => (
            <Link key={item.href} href={item.href} className={link(item.href)}>
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={onSignOut}
            className="cursor-pointer whitespace-nowrap rounded-full border border-[#aab3ac] px-4 py-2.5 text-[#264213] hover:bg-[#eaf0e6] lg:mt-auto"
          >
            Sign out
          </button>
        </nav>

        <div className="flex min-w-0 flex-1 flex-col lg:min-h-0">
          {children}
        </div>
      </div>
    </div>
  );
}
