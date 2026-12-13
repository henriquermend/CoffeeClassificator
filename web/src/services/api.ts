import {
  CultivarItem,
  ScanResponse,
  TelemetrySnapshot,
} from "@/types/coffeedex";

const ML_API_BASE_URL =
  process.env.NEXT_PUBLIC_ML_API_URL ?? "http://localhost:8000";

async function parseError(response: Response): Promise<string> {
  let detail = `Erro HTTP ${response.status}`;
  try {
    const body = await response.json();
    if (body?.detail) detail = String(body.detail);
  } catch {
    // mantém mensagem padrão
  }
  return detail;
}

export async function scanCoffeeBatch(file: File): Promise<ScanResponse> {
  const formData = new FormData();
  formData.append("file", file);

  let response: Response;
  try {
    response = await fetch(`${ML_API_BASE_URL}/api/v1/scan`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      `Servidor offline (${ML_API_BASE_URL}). Inicie o backend para escanear.`
    );
  }

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as ScanResponse;
}

export async function fetchCultivars(): Promise<CultivarItem[]> {
  const response = await fetch(`${ML_API_BASE_URL}/api/v1/cultivars`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return (await response.json()) as CultivarItem[];
}

export async function fetchTelemetry(): Promise<TelemetrySnapshot> {
  const response = await fetch(`${ML_API_BASE_URL}/api/v1/telemetry`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return (await response.json()) as TelemetrySnapshot;
}

export async function uploadCustomModel(
  file: File
): Promise<{ status: string; model_version: string; message: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${ML_API_BASE_URL}/api/v1/models/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as {
    status: string;
    model_version: string;
    message: string;
  };
}
