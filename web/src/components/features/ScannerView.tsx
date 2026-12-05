"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, RotateCcw, ScanSearch, Upload } from "lucide-react";
import { scanCoffeeBatch } from "@/services/api";
import { DetectionBox, DexLedStatus, ScanResponse } from "@/types/coffeedex";

interface ScannerViewProps {
  onStatusChange: (status: DexLedStatus) => void;
}

const STAGE_COLORS: Record<string, string> = {
  Verde: "#4ADE80",
  "Semi-maduro": "#FACC15",
  Cereja: "#EF4444",
  Passa: "#A855F7",
  Seco: "#F59E0B",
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
      const color = STAGE_COLORS[box.label] ?? "#FACC15";

      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(x, y, w, h);

      const text = `${box.label} ${Math.round(box.confidence * 100)}%`;
      const textWidth = ctx.measureText(text).width;
      const tagHeight = fontSize + 6;
      const tagY = Math.max(0, y - tagHeight);

      ctx.fillStyle = "rgba(15, 56, 15, 0.88)";
      ctx.fillRect(x, tagY, textWidth + 10, tagHeight);

      ctx.fillStyle = color;
      ctx.fillText(text, x + 5, tagY + fontSize);
    }
  };
  img.src = imageSrc;
}

export function ScannerView({ onStatusChange }: ScannerViewProps) {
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
      setErrorMessage(
        "Arquivo inválido. Selecione uma imagem (JPG, PNG ou WebP)."
      );
      onStatusChange("error");
      return;
    }
    stopCamera();
    setErrorMessage(null);
    setScanResult(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    onStatusChange("ready");
  };

  const startCamera = async () => {
    setErrorMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Navegador sem suporte a câmera (getUserMedia).");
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
      setCameraActive(true);
      onStatusChange("idle");
    } catch {
      setErrorMessage("Permissão de câmera negada ou dispositivo não encontrado.");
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
        const captured = new File([blob], `webcam-${Date.now()}.jpg`, {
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
    if (file) {
      setImageFromFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setImageFromFile(file);
    }
  };

  const handleScan = async () => {
    if (!selectedFile || isScanning) return;
    setErrorMessage(null);
    setIsScanning(true);
    onStatusChange("scanning");

    try {
      const result = await scanCoffeeBatch(selectedFile);
      setScanResult(result);
      onStatusChange("ready");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erro inesperado ao analisar lote.";
      setErrorMessage(msg);
      onStatusChange("error");
    } finally {
      setIsScanning(false);
    }
  };

  const resetPreview = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setScanResult(null);
    setErrorMessage(null);
    onStatusChange("idle");
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Visor de câmera / upload / bounding boxes */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border-2 rounded bg-lcd-dark/90 overflow-hidden aspect-video flex items-center justify-center transition-colors ${
          isDragging ? "border-led-yellow bg-lcd-dark" : "border-lcd-dark"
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
            <div className="pointer-events-none absolute inset-4 border-2 border-dashed border-lcd-bg/60 rounded" />
          </>
        ) : scanResult && previewUrl ? (
          <canvas
            ref={overlayCanvasRef}
            className="w-full h-full object-contain"
          />
        ) : previewUrl ? (
          <img
            src={previewUrl}
            alt="Prévia do lote de café"
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="p-4 text-center space-y-2 text-lcd-bg">
            <Camera className="w-8 h-8 mx-auto opacity-80" />
            <p className="font-pixel text-[9px]">VISOR ÓPTICO PRONTO</p>
            <p className="text-[11px] opacity-80">
              Abra a câmera, envie uma foto ou arraste a imagem para cá.
            </p>
          </div>
        )}
      </div>

      {selectedFile && !cameraActive && (
        <div className="flex items-center justify-between text-[11px] px-1">
          <span className="truncate font-bold">
            ARQUIVO: {selectedFile.name}
          </span>
          <span className="opacity-80">
            {(selectedFile.size / 1024).toFixed(0)} KB
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="border-2 border-lcd-dark bg-lcd-surface/70 px-3 py-2 rounded text-xs font-bold">
          ! {errorMessage}
        </div>
      )}

      {/* Controles do Scanner */}
      <div className="flex flex-wrap gap-2">
        {!cameraActive ? (
          <>
            <button
              type="button"
              onClick={startCamera}
              className="flex items-center gap-1.5 px-3 py-2 rounded border-2 border-lcd-dark bg-lcd-dark text-lcd-bg font-pixel text-[9px] hover:opacity-90 active:translate-y-0.5"
            >
              <Camera className="w-3.5 h-3.5" />
              ABRIR CÂMERA
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 rounded border-2 border-lcd-dark bg-lcd-surface text-lcd-dark font-pixel text-[9px] hover:opacity-90 active:translate-y-0.5"
            >
              <Upload className="w-3.5 h-3.5" />
              ENVIAR FOTO
            </button>

            {selectedFile && (
              <button
                type="button"
                disabled={isScanning}
                onClick={handleScan}
                className="flex items-center gap-1.5 px-3 py-2 rounded border-2 border-lcd-dark bg-dex-red text-white font-pixel text-[9px] hover:opacity-95 active:translate-y-0.5 disabled:opacity-50"
              >
                <ScanSearch className="w-3.5 h-3.5" />
                {isScanning ? "ANALISANDO..." : "ESCANEAR LOTE"}
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={captureFrame}
              className="flex items-center gap-1.5 px-3 py-2 rounded border-2 border-lcd-dark bg-dex-red text-white font-pixel text-[9px] hover:opacity-95 active:translate-y-0.5"
            >
              <Camera className="w-3.5 h-3.5" />
              CAPTURAR FRAME
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="flex items-center gap-1.5 px-3 py-2 rounded border-2 border-lcd-dark bg-lcd-surface text-lcd-dark font-pixel text-[9px] hover:opacity-90 active:translate-y-0.5"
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
            className="flex items-center gap-1.5 px-3 py-2 rounded border-2 border-lcd-dark bg-lcd-surface text-lcd-dark font-pixel text-[9px] hover:opacity-90 active:translate-y-0.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            LIMPAR
          </button>
        )}
      </div>

      {/* Resultado da análise */}
      {scanResult && (
        <div className="space-y-2 pt-1 border-t-2 border-lcd-dark">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            {Object.keys(scanResult.summary.percentages).map((stage) => {
              const pct = scanResult.summary.percentages[stage] ?? 0;
              const count = scanResult.summary.counts[stage] ?? 0;
              return (
                <div
                  key={stage}
                  className="border-2 border-lcd-dark bg-lcd-surface/60 p-2 rounded"
                >
                  <div className="font-pixel text-[8px] truncate" title={stage}>
                    {stage.toUpperCase()}
                  </div>
                  <div className="font-retro text-2xl leading-none mt-1">
                    {pct}%
                  </div>
                  <div className="text-[10px] opacity-80">{count} un.</div>
                </div>
              );
            })}
          </div>

          <div className="border-2 border-lcd-dark bg-lcd-surface/50 p-2.5 rounded text-xs space-y-1">
            <div className="flex flex-wrap justify-between gap-2 font-bold">
              <span>NOTA: {scanResult.summary.quality_score}/100</span>
              <span>DETECÇÕES: {scanResult.summary.total_detections}</span>
              <span>LATÊNCIA: {scanResult.inference_time_ms} ms</span>
            </div>
            <p className="leading-snug">
              {scanResult.summary.harvest_recommendation}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
