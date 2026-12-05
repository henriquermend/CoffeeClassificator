"use client";

import React from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import { DEX_TABS, DexLedStatus, DexTab } from "@/types/coffeedex";
import { LcdScreen } from "./LcdScreen";

interface PokedexShellProps {
  activeTab: DexTab;
  onTabChange: (tab: DexTab) => void;
  status: DexLedStatus;
  scanlinesEnabled: boolean;
  onToggleScanlines: () => void;
  onCycleStatus?: () => void;
  onActionA?: () => void;
  onActionB?: () => void;
  children: React.ReactNode;
}

export function PokedexShell({
  activeTab,
  onTabChange,
  status,
  scanlinesEnabled,
  onToggleScanlines,
  onCycleStatus,
  onActionA,
  onActionB,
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
    <div className="w-full max-w-3xl mx-auto">
      {/* Carcaça principal estilo Pokédex */}
      <div className="relative bg-dex-red border-4 border-dex-chassis rounded-3xl shadow-dex-shell p-4 sm:p-6">
        {/* Parafusos decorativos nos cantos */}
        <span className="hidden sm:block absolute top-3 left-3 w-2.5 h-2.5 rounded-full bg-dex-red-dark border border-dex-chassis" />
        <span className="hidden sm:block absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-dex-red-dark border border-dex-chassis" />

        {/* Cabeçalho com lente óptica e LEDs reativos */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b-4 border-dex-red-dark">
          <div className="flex items-center gap-4">
            {/* Lente azul clássica */}
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white border-4 border-dex-chassis flex items-center justify-center shadow-md">
              <div
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-dex-chassis bg-led-blue relative overflow-hidden ${
                  status === "scanning"
                    ? "animate-pulse shadow-[0_0_16px_#28AAFD]"
                    : "shadow-inner"
                }`}
              >
                <span className="absolute top-1.5 left-2 w-3 h-3 rounded-full bg-white/80" />
              </div>
            </div>

            {/* 3 LEDs de status (Vermelho / Amarelo / Verde) */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span
                  title="LED Erro"
                  className={`w-4 h-4 rounded-full border-2 border-dex-chassis transition-all ${
                    status === "error"
                      ? "bg-led-red shadow-[0_0_10px_#EF4444] scale-110"
                      : "bg-red-950/60"
                  }`}
                />
                <span
                  title="LED Analisando"
                  className={`w-4 h-4 rounded-full border-2 border-dex-chassis transition-all ${
                    status === "scanning"
                      ? "bg-led-yellow shadow-[0_0_10px_#FACC15] animate-pulse scale-110"
                      : "bg-yellow-950/60"
                  }`}
                />
                <span
                  title="LED Pronto"
                  className={`w-4 h-4 rounded-full border-2 border-dex-chassis transition-all ${
                    status === "ready" || status === "idle"
                      ? "bg-led-green shadow-[0_0_10px_#4ADE80]"
                      : "bg-green-950/60"
                  }`}
                />
              </div>
              <span className="font-pixel text-[9px] sm:text-[10px] text-white drop-shadow-[1px_1px_0_#262626]">
                COFFEEDEX // AGRO-01
              </span>
            </div>
          </div>

          {/* Seletor de abas estilo cartucho */}
          <nav
            aria-label="Navegação da CoffeeDex"
            className="flex flex-wrap gap-1.5"
          >
            {DEX_TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md border-2 border-dex-chassis font-pixel text-[9px] transition-all ${
                    isActive
                      ? "bg-lcd-bg text-lcd-dark translate-y-0.5 shadow-dex-btn-active"
                      : "bg-dex-chassis text-neutral-200 shadow-dex-btn hover:bg-neutral-700"
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Tela LCD Central */}
        <LcdScreen
          activeTab={activeTab}
          status={status}
          scanlinesEnabled={scanlinesEnabled}
        >
          {children}
        </LcdScreen>

        {/* Painel de controles físicos inferiores */}
        <footer className="mt-5 pt-2 flex flex-wrap items-center justify-between gap-6">
          {/* D-Pad direcional */}
          <div className="flex items-center gap-4">
            <div
              className="grid grid-cols-3 grid-rows-3 w-24 h-24 select-none"
              aria-label="Botão direcional D-Pad"
            >
              <div />
              <button
                type="button"
                aria-label="Cima"
                className="bg-dex-chassis border-2 border-black rounded-t-md flex items-center justify-center text-neutral-300 hover:bg-neutral-700 active:translate-y-0.5"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <div />

              <button
                type="button"
                aria-label="Aba anterior"
                onClick={goPrevTab}
                title="Aba anterior"
                className="bg-dex-chassis border-2 border-black rounded-l-md flex items-center justify-center text-neutral-300 hover:bg-neutral-700 active:translate-y-0.5"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="bg-dex-chassis flex items-center justify-center">
                <span className="w-3 h-3 rounded-full bg-neutral-800 border border-neutral-950" />
              </div>
              <button
                type="button"
                aria-label="Próxima aba"
                onClick={goNextTab}
                title="Próxima aba"
                className="bg-dex-chassis border-2 border-black rounded-r-md flex items-center justify-center text-neutral-300 hover:bg-neutral-700 active:translate-y-0.5"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div />
              <button
                type="button"
                aria-label="Baixo"
                className="bg-dex-chassis border-2 border-black rounded-b-md flex items-center justify-center text-neutral-300 hover:bg-neutral-700 active:translate-y-0.5"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <div />
            </div>

            {/* Botões SELECT / START */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onToggleScanlines}
                className="px-3 py-1 rounded-full bg-dex-chassis border-2 border-black font-pixel text-[8px] text-neutral-200 shadow-dex-btn active:translate-y-0.5 active:shadow-dex-btn-active"
              >
                CRT {scanlinesEnabled ? "ON" : "OFF"}
              </button>
              {onCycleStatus && (
                <button
                  type="button"
                  onClick={onCycleStatus}
                  className="px-3 py-1 rounded-full bg-dex-chassis border-2 border-black font-pixel text-[8px] text-neutral-200 shadow-dex-btn active:translate-y-0.5 active:shadow-dex-btn-active"
                >
                  TEST LED
                </button>
              )}
            </div>
          </div>

          {/* Botões A / B e saída de áudio */}
          <div className="flex items-center gap-6 ml-auto">
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center gap-1 mt-4">
                <button
                  type="button"
                  onClick={onActionB ?? goPrevTab}
                  className="w-11 h-11 rounded-full bg-dex-chassis border-2 border-black text-white font-pixel text-xs shadow-dex-btn active:translate-y-0.5 active:shadow-dex-btn-active hover:bg-neutral-700"
                >
                  B
                </button>
                <span className="font-pixel text-[8px] text-white/90">VOLTAR</span>
              </div>
              <div className="flex flex-col items-center gap-1 -mt-2">
                <button
                  type="button"
                  onClick={onActionA ?? goNextTab}
                  className="w-11 h-11 rounded-full bg-dex-chassis border-2 border-black text-white font-pixel text-xs shadow-dex-btn active:translate-y-0.5 active:shadow-dex-btn-active hover:bg-neutral-700"
                >
                  A
                </button>
                <span className="font-pixel text-[8px] text-white/90">AÇÃO</span>
              </div>
            </div>

            {/* Grade do alto-falante */}
            <div
              className="hidden sm:flex flex-col gap-1.5 -rotate-12"
              aria-hidden="true"
            >
              <span className="w-12 h-1.5 rounded-full bg-dex-red-dark border border-dex-chassis" />
              <span className="w-12 h-1.5 rounded-full bg-dex-red-dark border border-dex-chassis" />
              <span className="w-12 h-1.5 rounded-full bg-dex-red-dark border border-dex-chassis" />
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
