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
