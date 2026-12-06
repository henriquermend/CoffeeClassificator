export type DexTab = "catalog" | "scanner" | "telemetry";

export type DexLedStatus = "idle" | "scanning" | "ready" | "error";

export interface DexTabMeta {
  id: DexTab;
  label: string;
  shortLabel: string;
}

export const DEX_TABS: DexTabMeta[] = [
  { id: "catalog", label: "CoffeeDex", shortLabel: "CoffeeDex" },
  { id: "scanner", label: "Scanner", shortLabel: "Scanner" },
  { id: "telemetry", label: "Configurações", shortLabel: "Config" },
];

export interface DetectionBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  confidence: number;
}

export interface MaturationSummary {
  counts: Record<string, number>;
  percentages: Record<string, number>;
  total_detections: number;
  dominant_stage: string;
  avg_confidence: number;
  quality_score: number;
  harvest_recommendation: string;
}

export interface ScanResponse {
  detections: DetectionBox[];
  summary: MaturationSummary;
  inference_time_ms: number;
  model_version: string;
  task_mode: string;
}

export interface CultivarItem {
  id: string;
  code: string;
  name: string;
  scientific_name: string;
  origin: string;
  altitude: string;
  caffeine: string;
  rarity: string;
  acidity: number;
  body: number;
  sweetness: number;
  notes: string;
}

export interface SavedBatchEntry {
  id: string;
  code: string;
  createdAt: string;
  qualityScore: number;
  dominantStage: string;
  totalDetections: number;
  recommendation: string;
}

export interface TelemetrySnapshot {
  model_version: string;
  total_scans: number;
  latency_ms: {
    last: number;
    avg: number;
    p95: number;
    history: number[];
  };
  avg_confidence: number;
  drift: {
    psi: number;
    status: string;
    class_distribution: Record<string, number>;
  };
}
