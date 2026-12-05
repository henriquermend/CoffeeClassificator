"use client";

import React from "react";
import { DexLedStatus, DexTab, DEX_TABS } from "@/types/coffeedex";

interface LcdScreenProps {
  activeTab: DexTab;
  status: DexLedStatus;
  scanlinesEnabled: boolean;
  children: React.ReactNode;
}

const STATUS_TEXT: Record<DexLedStatus, string> = {
  idle: "PRONTO",
  scanning: "ANALISANDO...",
  ready: "CONCLUÍDO",
  error: "ERRO_SYS",
};

export function LcdScreen({
  activeTab,
  status,
  scanlinesEnabled,
  children,
}: LcdScreenProps) {
  const currentTab = DEX_TABS.find((t) => t.id === activeTab) ?? DEX_TABS[0];

  return (
    <div className="bg-dex-bezel rounded-xl rounded-bl-[2.25rem] p-3 sm:p-4 border-4 border-dex-chassis shadow-inner">
      {/* Moldura superior da tela LCD */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full border border-neutral-900 ${
              status === "error"
                ? "bg-led-red animate-pulse"
                : "bg-red-600 shadow-[0_0_6px_#dc2626]"
            }`}
          />
          <span className="font-pixel text-[8px] sm:text-[9px] text-neutral-700 tracking-tight">
            OPTIC-LCD MATRIX
          </span>
        </div>
        <span className="font-mono text-[10px] font-bold text-neutral-600">
          BAT 98%
        </span>
      </div>

      {/* Visor LCD */}
      <div className="relative bg-lcd-bg text-lcd-dark border-4 border-lcd-dark rounded-md shadow-lcd-inset overflow-hidden min-h-[340px] sm:min-h-[390px] flex flex-col">
        {/* Efeitos visuais retrô */}
        {scanlinesEnabled && (
          <div className="pointer-events-none absolute inset-0 lcd-scanlines lcd-pixel-grid z-20 opacity-60" />
        )}

        {/* Barra de status interna do LCD */}
        <div className="relative z-10 flex items-center justify-between px-3 py-1.5 bg-lcd-dark text-lcd-bg border-b-2 border-lcd-dark">
          <span className="font-pixel text-[9px] sm:text-[10px] tracking-wide">
            [{currentTab.code}] {currentTab.label}
          </span>
          <span className="font-mono text-[11px] font-bold">
            ● {STATUS_TEXT[status]}
          </span>
        </div>

        {/* Conteúdo da aba */}
        <div className="relative z-10 flex-1 p-3 sm:p-4 overflow-y-auto retro-scrollbar">
          {children}
        </div>
      </div>

      {/* Rodapé da moldura */}
      <div className="mt-2 flex items-center justify-between px-3">
        <span className="font-pixel text-[8px] text-neutral-600">
          COFFEEDEX™
        </span>
        <div className="flex gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" />
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" />
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" />
        </div>
      </div>
    </div>
  );
}
