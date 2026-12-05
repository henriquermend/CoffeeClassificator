import { ScanResponse } from "@/types/coffeedex";

const ML_API_BASE_URL =
  process.env.NEXT_PUBLIC_ML_API_URL ?? "http://localhost:8000";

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
      `Não foi possível conectar à ml-api (${ML_API_BASE_URL}). Verifique se o servidor FastAPI está rodando.`
    );
  }

  if (!response.ok) {
    let detail = `Erro HTTP ${response.status}`;
    try {
      const errBody = await response.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // mantém mensagem padrão
    }
    throw new Error(detail);
  }

  return (await response.json()) as ScanResponse;
}
