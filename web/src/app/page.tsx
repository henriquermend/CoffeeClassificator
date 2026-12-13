"use client";

import React, { useEffect, useState } from "react";
import { PokedexShell } from "@/components/dex/PokedexShell";
import { CatalogView } from "@/components/features/CatalogView";
import { ScannerView } from "@/components/features/ScannerView";
import { TelemetryView } from "@/components/features/TelemetryView";
import {
  DexLedStatus,
  DexTab,
  SavedBatchEntry,
  ScanResponse,
} from "@/types/coffeedex";

const STORAGE_KEY = "coffeedex_saved_batches_v1";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<DexTab>("scanner");
  const [, setStatus] = useState<DexLedStatus>("idle");
  const [savedBatches, setSavedBatches] = useState<SavedBatchEntry[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setSavedBatches(JSON.parse(raw) as SavedBatchEntry[]);
      }
    } catch {
      // ignora armazenamento inválido
    }
  }, []);

  const handleSaveBatch = (result: ScanResponse) => {
    const nextNumber = savedBatches.length + 1;
    const entry: SavedBatchEntry = {
      id: `${Date.now()}`,
      code: `#${String(nextNumber).padStart(3, "0")}`,
      createdAt: new Date().toISOString(),
      qualityScore: result.summary.quality_score,
      dominantStage: result.summary.dominant_stage,
      totalDetections: result.summary.total_detections,
      recommendation: result.summary.harvest_recommendation,
    };
    const updated = [entry, ...savedBatches];
    setSavedBatches(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignora quota excedida
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(110%_80%_at_50%_0%,#5A3820_0%,#2A1A0F_62%,#1B100A_100%)] py-4 px-3 sm:py-8 sm:px-5 flex items-center justify-center">
      <PokedexShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        badgeText={`${savedBatches.length} LOTES`}
      >
        {activeTab === "catalog" && (
          <CatalogView savedBatches={savedBatches} />
        )}
        {activeTab === "scanner" && (
          <ScannerView
            onStatusChange={setStatus}
            onSaveBatch={handleSaveBatch}
          />
        )}
        {activeTab === "telemetry" && <TelemetryView />}
      </PokedexShell>
    </main>
  );
}
