import Link from 'next/link';
import type { ReactNode } from 'react';

interface NavbarProps {
  children: ReactNode;
}

export function Navbar({ children }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-[#E4E6EC] dark:border-[#252830] bg-white/90 dark:bg-[#0E0F12]/90 backdrop-blur-md flex items-center justify-between gap-4">
      <Link href="/" className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-lg bg-[#7C5CFF] flex items-center justify-center text-white font-semibold text-xs shrink-0">
          IV
        </span>
        <span className="font-semibold tracking-tight text-sm text-[#111318] dark:text-[#F4F5F8] whitespace-nowrap">
          IDEA VAULT
        </span>
      </Link>
      <nav className="flex items-center gap-4 text-sm text-[#5C6270] dark:text-[#9CA3B2]">
        {children}
      </nav>
    </header>
  );
}
