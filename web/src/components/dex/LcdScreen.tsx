"use client";

import React from "react";
import { DEX_TABS, DexTab } from "@/types/coffeedex";

interface LcdScreenProps {
  activeTab: DexTab;
  onTabChange: (tab: DexTab) => void;
  badgeText: string;
  children: React.ReactNode;
}

export function LcdScreen({
  activeTab,
  onTabChange,
  badgeText,
  children,
}: LcdScreenProps) {
  return (
    <div className="bg-dex-bezel rounded-2xl rounded-br-[2.5rem] p-2.5 sm:p-3.5 shadow-inner border-2 border-black/40">
      <div className="relative bg-lcd-bg text-lcd-dark rounded-md shadow-lcd-inset overflow-hidden flex flex-col min-h-[430px] sm:h-[460px]">
        <div className="pointer-events-none absolute inset-0 lcd-scanlines z-30 opacity-60" />

        {/* Abas no topo da tela */}
        <div className="relative z-10 flex items-stretch h-9 bg-lcd-dark text-lcd-bg flex-none">
          {DEX_TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`font-pixel text-[8px] sm:text-[9px] px-3 sm:px-4 border-r border-neutral-700 transition-colors ${
                  isActive
                    ? "bg-lcd-bg text-lcd-dark"
                    : "text-neutral-400 hover:text-lcd-bg"
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}

          <div className="ml-auto flex items-center gap-2 px-3 font-pixel text-[8px] sm:text-[9px] text-lcd-amber">
            <span>{badgeText}</span>
          </div>
        </div>

        {/* Conteúdo */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto retro-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
}
