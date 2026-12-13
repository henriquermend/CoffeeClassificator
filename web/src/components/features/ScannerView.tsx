"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Camera,
  CameraOff,
  RotateCcw,
  ScanSearch,
  Upload,
} from "lucide-react";
import { scanCoffeeBatch } from "@/services/api";
import { DetectionBox, DexLedStatus, ScanResponse } from "@/types/coffeedex";

interface ScannerViewProps {
  onStatusChange: (status: DexLedStatus) => void;
  onSaveBatch: (result: ScanResponse) => void;
}

const STAGE_COLORS: Record<string, string> = {
  Verde: "#8BE06B",
  "Semi-maduro": "#FFC24D",
  Cereja: "#FF6A5B",
  Passa: "#D9A6FF",
  Seco: "#E3A21A",
  Doente: "#F43F5E",
};

function drawBoxesOnCanvas(
  canvas: HTMLCanvasElement,
  imageSrc: string,
  detections: DetectionBox[]
) {
  const img = new Image();
  img.onload = () => {
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const lineWidth = Math.max(2, Math.round(canvas.width / 220));
    const fontSize = Math.max(12, Math.round(canvas.width / 38));
    ctx.font = `bold ${fontSize}px monospace`;

    for (const box of detections) {
      const x = box.x1 * canvas.width;
      const y = box.y1 * canvas.height;
      const w = (box.x2 - box.x1) * canvas.width;
      const h = (box.y2 - box.y1) * canvas.height;
      const color = STAGE_COLORS[box.label] ?? "#FFC24D";

      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(x, y, w, h);

      const text = `${box.label} ${Math.round(box.confidence * 100)}%`;
      const textWidth = ctx.measureText(text).width;
      const tagHeight = fontSize + 6;
      const tagY = Math.max(0, y - tagHeight);

      ctx.fillStyle = "rgba(30, 38, 28, 0.9)";
      ctx.fillRect(x, tagY, textWidth + 10, tagHeight);

      ctx.fillStyle = color;
      ctx.fillText(text, x + 5, tagY + fontSize);
    }
  };
  img.src = imageSrc;
}

export function ScannerView({ onStatusChange, onSaveBatch }: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResponse | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  useEffect(() => {
    if (scanResult && previewUrl && overlayCanvasRef.current) {
      drawBoxesOnCanvas(
        overlayCanvasRef.current,
        previewUrl,
        scanResult.detections
      );
    }
  }, [scanResult, previewUrl]);

  const setImageFromFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Envie uma imagem válida (JPG, PNG ou WebP).");
      onStatusChange("error");
      return;
    }
    stopCamera();
    setErrorMessage(null);
    setScanResult(null);
    setSavedNotice(false);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    onStatusChange("ready");
  };

  const startCamera = async () => {
    setErrorMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Navegador sem suporte à câmera.");
      onStatusChange("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setSelectedFile(null);
      setPreviewUrl(null);
      setScanResult(null);
      setSavedNotice(false);
      setCameraActive(true);
      onStatusChange("idle");
    } catch {
      setErrorMessage("Câmera indisponível ou permissão negada.");
      onStatusChange("error");
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `camera-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        setImageFromFile(captured);
      },
      "image/jpeg",
      0.92
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setImageFromFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) setImageFromFile(file);
  };

  const handleScan = async () => {
    if (!selectedFile || isScanning) return;
    setErrorMessage(null);
    setSavedNotice(false);
    setIsScanning(true);
    onStatusChange("scanning");

    try {
      const result = await scanCoffeeBatch(selectedFile);
      setScanResult(result);
      onStatusChange("ready");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Erro ao analisar amostra."
      );
      onStatusChange("error");
    } finally {
      setIsScanning(false);
    }
  };

  const handleSave = () => {
    if (!scanResult || savedNotice) return;
    onSaveBatch(scanResult);
    setSavedNotice(true);
  };

  const resetPreview = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setScanResult(null);
    setSavedNotice(false);
    setErrorMessage(null);
    onStatusChange("idle");
  };

  return (
    <div className="p-3 sm:p-4 grid grid-cols-1 md:grid-cols-[1fr_210px] gap-3 h-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Esquerda: visor + botões */}
      <div className="flex flex-col gap-2.5 min-w-0">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative border-2 bg-[#17241A] overflow-hidden aspect-[4/3] max-h-[270px] flex items-center justify-center ${
            isDragging ? "border-lcd-amber" : "border-lcd-dark"
          }`}
        >
          {cameraActive ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-3 border-2 border-dashed border-lcd-bg/60" />
            </>
          ) : scanResult && previewUrl ? (
            <canvas
              ref={overlayCanvasRef}
              className="w-full h-full object-contain"
            />
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="Amostra selecionada"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="p-4 text-center space-y-1.5 text-lcd-bg">
              <Camera className="w-7 h-7 mx-auto opacity-80" />
              <p className="font-pixel text-[8px]">PRONTO PARA CAPTURA</p>
              <p className="font-retro text-lg opacity-80">
                Use a câmera ou envie uma foto do lote.
              </p>
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="border-2 border-lcd-dark bg-lcd-surface px-2.5 py-1.5 font-retro text-lg leading-tight">
            ! {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-auto">
          {!cameraActive ? (
            <>
              <button
                type="button"
                onClick={startCamera}
                className="flex items-center gap-1.5 px-3 py-2 bg-lcd-dark text-lcd-bg font-pixel text-[8px] shadow-[2px_2px_0_#4A2E1B] active:translate-y-0.5"
              >
                <Camera className="w-3.5 h-3.5" />
                CÂMERA
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-2 bg-lcd-surface text-lcd-dark border-2 border-lcd-dark font-pixel text-[8px] active:translate-y-0.5"
              >
                <Upload className="w-3.5 h-3.5" />
                ENVIAR FOTO
              </button>

              {selectedFile && (
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={handleScan}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 px-3 py-2 bg-lcd-cherry text-lcd-bg font-pixel text-[8px] shadow-[2px_2px_0_#4A2E1B] active:translate-y-0.5 disabled:opacity-50"
                >
                  <ScanSearch className="w-3.5 h-3.5" />
                  {isScanning ? "ANALISANDO..." : "ESCANEAR"}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={captureFrame}
                className="flex items-center gap-1.5 px-3 py-2 bg-lcd-cherry text-lcd-bg font-pixel text-[8px] shadow-[2px_2px_0_#4A2E1B] active:translate-y-0.5"
              >
                <Camera className="w-3.5 h-3.5" />
                CAPTURAR
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="flex items-center gap-1.5 px-3 py-2 bg-lcd-surface text-lcd-dark border-2 border-lcd-dark font-pixel text-[8px] active:translate-y-0.5"
              >
                <CameraOff className="w-3.5 h-3.5" />
                FECHAR
              </button>
            </>
          )}

          {previewUrl && !cameraActive && (
            <button
              type="button"
              onClick={resetPreview}
              aria-label="Limpar imagem"
              className="flex items-center gap-1 px-2.5 py-2 bg-lcd-surface text-lcd-dark border-2 border-lcd-dark font-pixel text-[8px] active:translate-y-0.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Direita: distribuição e resumo */}
      <aside className="md:border-l-2 border-t-2 md:border-t-0 border-lcd-dark pt-2 md:pt-0 md:pl-3 flex flex-col gap-2">
        <div className="font-pixel text-[8px] border-b border-lcd-dark pb-1">
          MATURAÇÃO DO LOTE
        </div>

        <div className="space-y-1.5">
          {Object.entries(
            scanResult?.summary.percentages ?? {
              Cereja: 0,
              "Semi-maduro": 0,
              Verde: 0,
              Passa: 0,
              Seco: 0,
              Doente: 0,
            }
          ).map(([stage, pct]) => (
            <div
              key={stage}
              className="grid grid-cols-[74px_1fr_34px] items-center gap-1.5 text-sm leading-none"
            >
              <span className="font-retro text-base truncate">{stage}</span>
              <span className="h-2.5 border border-lcd-dark bg-white/30 block">
                <span
                  className="block h-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: STAGE_COLORS[stage] ?? "#4A2E1B",
                  }}
                />
              </span>
              <span className="font-retro text-base text-right">{pct}%</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <div className="border-2 border-lcd-dark p-1.5">
            <div className="font-retro text-sm leading-none opacity-75">
              Frutos
            </div>
            <div className="font-retro text-2xl leading-none mt-0.5">
              {scanResult?.summary.total_detections ?? 0}
            </div>
          </div>
          <div className="border-2 border-lcd-dark p-1.5">
            <div className="font-retro text-sm leading-none opacity-75">
              Nota
            </div>
            <div className="font-retro text-2xl leading-none mt-0.5">
              {scanResult ? `${scanResult.summary.quality_score}` : "--"}
            </div>
          </div>
        </div>

        {scanResult && (
          <p className="border border-lcd-dark bg-white/40 p-1.5 font-retro text-base leading-tight">
            {scanResult.summary.harvest_recommendation}
          </p>
        )}

        <button
          type="button"
          disabled={!scanResult || savedNotice}
          onClick={handleSave}
          className="mt-auto flex items-center justify-center gap-1.5 px-2.5 py-2 bg-lcd-dark text-lcd-bg font-pixel text-[8px] shadow-[2px_2px_0_#4A2E1B] disabled:opacity-40 disabled:shadow-none"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          {savedNotice ? "SALVO NA COFFEEDEX" : "SALVAR NA COFFEEDEX"}
        </button>
      </aside>
    </div>
  );
}
