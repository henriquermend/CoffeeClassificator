export type DexTab = "scanner" | "catalog" | "telemetry";

export type DexLedStatus = "idle" | "scanning" | "ready" | "error";

export interface DexTabMeta {
  id: DexTab;
  code: string;
  label: string;
  shortLabel: string;
}

export const DEX_TABS: DexTabMeta[] = [
  { id: "scanner", code: "01", label: "SCANNER DE LOTE", shortLabel: "SCAN" },
  { id: "catalog", code: "02", label: "CATÁLOGO DEX", shortLabel: "DEX" },
  { id: "telemetry", code: "03", label: "STATUS DO SISTEMA", shortLabel: "SYS" },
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
