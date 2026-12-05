"use client";

import React, { useState } from "react";
import { Activity, BookOpen, Camera } from "lucide-react";
import { PokedexShell } from "@/components/dex/PokedexShell";
import { DexLedStatus, DexTab } from "@/types/coffeedex";

const LED_CYCLE: DexLedStatus[] = ["idle", "scanning", "ready", "error"];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<DexTab>("scanner");
  const [status, setStatus] = useState<DexLedStatus>("idle");
  const [scanlinesEnabled, setScanlinesEnabled] = useState(true);

  const cycleLedStatus = () => {
    const idx = LED_CYCLE.indexOf(status);
    setStatus(LED_CYCLE[(idx + 1) % LED_CYCLE.length]);
  };

  return (
    <main className="min-h-screen bg-neutral-950 py-6 px-3 sm:py-10 sm:px-6 flex items-center justify-center">
      <PokedexShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        status={status}
        scanlinesEnabled={scanlinesEnabled}
        onToggleScanlines={() => setScanlinesEnabled((prev) => !prev)}
        onCycleStatus={cycleLedStatus}
      >
        {activeTab === "scanner" && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-lcd-dark rounded p-6 text-center space-y-3 bg-lcd-surface/40">
              <Camera className="w-10 h-10 mx-auto text-lcd-dark" />
              <h2 className="font-pixel text-[11px]">SCANNER DE LOTE YOLO</h2>
              <p className="text-xs leading-relaxed">
                Área preparada para upload de foto ou câmera do navegador com
                detecção de bounding boxes em tempo real.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {["VERDE", "CEREJA", "PASSA", "SECO"].map((stage) => (
                <div
                  key={stage}
                  className="border-2 border-lcd-dark bg-lcd-surface/50 p-2 rounded"
                >
                  <div className="font-pixel text-[8px]">{stage}</div>
                  <div className="font-retro text-2xl leading-none mt-1">
                    00%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "catalog" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b-2 border-lcd-dark pb-2">
              <BookOpen className="w-4 h-4" />
              <h2 className="font-pixel text-[10px]">
                REGISTROS COFFEEDEX (#001...)
              </h2>
            </div>
            <div className="border-2 border-lcd-dark p-3 rounded bg-lcd-surface/40 space-y-1">
              <div className="flex justify-between font-pixel text-[9px]">
                <span>#001 LOTE DEMO</span>
                <span>NOTA 86/100</span>
              </div>
              <p className="text-xs">
                Catálogo aguardando análises salvas do Scanner.
              </p>
            </div>
          </div>
        )}

        {activeTab === "telemetry" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b-2 border-lcd-dark pb-2">
              <Activity className="w-4 h-4" />
              <h2 className="font-pixel text-[10px]">
                DIAGNÓSTICO DE HARDWARE / MLOPS
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="border-2 border-lcd-dark p-2.5 rounded bg-lcd-surface/40">
                <div className="font-pixel text-[8px]">MODELO ATIVO</div>
                <div className="font-bold mt-1">yolo-coffee-v1.0</div>
              </div>
              <div className="border-2 border-lcd-dark p-2.5 rounded bg-lcd-surface/40">
                <div className="font-pixel text-[8px]">LATÊNCIA MÉDIA</div>
                <div className="font-bold mt-1">-- ms</div>
              </div>
            </div>
            <p className="text-xs">
              Pronto para conectar ao endpoint /api/v1/telemetry da ml-api.
            </p>
          </div>
        )}
      </PokedexShell>
    </main>
  );
}
