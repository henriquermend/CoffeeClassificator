"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DEX_TABS, DexTab } from "@/types/coffeedex";
import { LcdScreen } from "./LcdScreen";

interface PokedexShellProps {
  activeTab: DexTab;
  onTabChange: (tab: DexTab) => void;
  badgeText: string;
  children: React.ReactNode;
}

export function PokedexShell({
  activeTab,
  onTabChange,
  badgeText,
  children,
}: PokedexShellProps) {
  const currentIdx = DEX_TABS.findIndex((t) => t.id === activeTab);

  const goPrevTab = () => {
    const prevIdx = (currentIdx - 1 + DEX_TABS.length) % DEX_TABS.length;
    onTabChange(DEX_TABS[prevIdx].id);
  };

  const goNextTab = () => {
    const nextIdx = (currentIdx + 1) % DEX_TABS.length;
    onTabChange(DEX_TABS[nextIdx].id);
  };

  return (
    <div className="w-full max-w-[820px] mx-auto">
      <div className="relative bg-dex-red border-2 border-black/35 rounded-3xl rounded-br-[3.25rem] shadow-dex-shell p-3.5 sm:p-5">
        {/* Topo limpo */}
        <header className="flex items-center justify-between pb-3 px-1">
          <h1 className="font-pixel text-base sm:text-lg text-lcd-bg -skew-x-6 drop-shadow-[2px_2px_0_#7E211D]">
            CoffeeDex
          </h1>

          {/* Navegação discreta */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrevTab}
              aria-label="Aba anterior"
              className="w-7 h-7 rounded bg-dex-chassis text-lcd-bg flex items-center justify-center shadow-dex-btn active:translate-y-0.5"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextTab}
              aria-label="Próxima aba"
              className="w-7 h-7 rounded bg-dex-chassis text-lcd-bg flex items-center justify-center shadow-dex-btn active:translate-y-0.5"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Tela LCD */}
        <LcdScreen
          activeTab={activeTab}
          onTabChange={onTabChange}
          badgeText={badgeText}
        >
          {children}
        </LcdScreen>
      </div>
    </div>
  );
}
