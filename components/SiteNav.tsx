'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, ShieldCheck, Terminal, Layers } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: Layers },
  { href: '/app', label: 'Index Workspace', icon: Terminal },
  { href: '/proof', label: 'Live Proof', icon: ShieldCheck },
];

export function SiteNav({ rightSlot }: { rightSlot?: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#1B253B] bg-[#070B14]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-[#6366F1]/50 bg-[#6366F1]/15 font-mono text-sm font-bold text-[#818CF8] transition group-hover:border-[#818CF8]">
              PX
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold tracking-[0.18em] text-slate-100">
                  PARINDEX
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 rounded border border-[#6366F1]/30 bg-[#6366F1]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#818CF8]">
                  <Activity className="h-2.5 w-2.5" />
                  QUANT TERMINAL
                </span>
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1 rounded border border-[#1B253B] bg-[#0B101D] p-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                    active
                      ? 'bg-[#6366F1]/20 text-[#818CF8] border border-[#6366F1]/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden md:inline-flex items-center gap-1.5 rounded border border-[#1B253B] bg-[#0B101D] px-2.5 py-1 font-mono text-[10px] text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Data by CoinGecko API
          </span>
          {rightSlot}
        </div>
      </div>
    </header>
  );
}
