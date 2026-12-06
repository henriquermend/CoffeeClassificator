"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Upload } from "lucide-react";
import { fetchTelemetry, uploadCustomModel } from "@/services/api";
import { TelemetrySnapshot } from "@/types/coffeedex";

export function TelemetryView() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [data, setData] = useState<TelemetrySnapshot | null>(null);
  const [online, setOnline] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await fetchTelemetry();
      setData(snap);
      setOnline(true);
    } catch {
      setOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleModelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadMsg("Carregando modelo...");
    try {
      const res = await uploadCustomModel(file);
      setUploadMsg(res.message);
      await load();
    } catch (err) {
      setUploadMsg(
        err instanceof Error ? err.message : "Erro ao enviar modelo."
      );
    }
  };

  return (
    <div className="h-full bg-lcd-dark text-lcd-bg p-3.5 sm:p-5 flex flex-col gap-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".tflite"
        onChange={handleModelUpload}
        className="hidden"
      />

      {/* Cabeçalho */}
      <div className="flex items-center justify-between border-b border-neutral-700 pb-2.5">
        <div>
          <h2 className="font-pixel text-[10px] text-lcd-amber">
            CONFIGURAÇÕES
          </h2>
          <p className="font-retro text-lg leading-none text-neutral-300 mt-1">
            {online ? "Servidor conectado" : "Servidor offline (localhost:8000)"}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-lcd-bg text-lcd-dark font-pixel text-[8px] shadow-[2px_2px_0_#000] active:translate-y-0.5 disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          ATUALIZAR
        </button>
      </div>

      {/* Modelo ativo + troca */}
      <div className="border border-neutral-600 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-pixel text-[8px] text-lcd-amber">
              MODELO ATIVO
            </div>
            <div className="font-retro text-2xl leading-tight mt-0.5">
              {data?.model_version ?? "yolo-coffee-v1.0-tflite"}
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 bg-lcd-amber text-lcd-dark font-pixel text-[8px] shadow-[2px_2px_0_#000] active:translate-y-0.5"
          >
            <Upload className="w-3.5 h-3.5" />
            TROCAR MODELO (.TFLITE)
          </button>
        </div>

        {uploadMsg && (
          <p className="font-retro text-lg text-led-green leading-tight">
            &gt; {uploadMsg}
          </p>
        )}
      </div>

      {/* Resumo discreto */}
      <div className="mt-auto flex flex-wrap gap-4 text-neutral-300 font-retro text-lg border-t border-neutral-700 pt-2">
        <span>Varreduras: {data?.total_scans ?? 0}</span>
        <span>Latência: {data ? `${data.latency_ms.avg}ms` : "--"}</span>
        <span>
          Confiança média:{" "}
          {data ? `${(data.avg_confidence * 100).toFixed(1)}%` : "--"}
        </span>
      </div>
    </div>
  );
}
