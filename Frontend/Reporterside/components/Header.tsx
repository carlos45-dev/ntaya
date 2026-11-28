import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Header() {
  return (
    <header>
      {/* Thin brand line */}
      <div className="h-3 bg-[#f7f6f1]" />

      {/* White logo bar */}
      <div className="bg-white border-b border-[#228B22]/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 h-24 px-6 lg:px-8">
          <Link href="/" aria-label="Home" className="min-w-0">
            <Image
              src="/logo.png"
              alt="Logo"
              width={183}
              height={64}
              className="h-16 w-auto max-w-full object-contain object-left"
              priority
            />
          </Link>

          <Link
            href="/report"
            className="inline-flex shrink-0 items-center gap-2 px-5 sm:px-6 py-3 bg-[#228B22] text-white rounded-full text-sm font-medium hover:bg-[#1E7A1E] hover:shadow-lg transition duration-300 group"
          >
            Keep Your City Clean
            <ArrowRight
              size={16}
              strokeWidth={2.5}
              className="group-hover:translate-x-1 transition-transform duration-300"
            />
          </Link>
        </div>
      </div>
    </header>
  );
}