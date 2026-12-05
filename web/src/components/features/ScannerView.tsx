"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, RotateCcw } from "lucide-react";
import { DexLedStatus } from "@/types/coffeedex";

interface ScannerViewProps {
  onStatusChange: (status: DexLedStatus) => void;
}

export function ScannerView({ onStatusChange }: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedImageUrl, setCapturedImageUrl] = useState<string | null>(null);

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
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Navegador sem suporte a câmera (getUserMedia).");
      onStatusChange("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCapturedImageUrl(null);
      setCameraActive(true);
      onStatusChange("idle");
    } catch {
      setCameraError("Permissão de câmera negada ou dispositivo não encontrado.");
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
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setCapturedImageUrl(dataUrl);
    stopCamera();
    onStatusChange("ready");
  };

  const resetPreview = () => {
    setCapturedImageUrl(null);
    setCameraError(null);
    onStatusChange("idle");
  };

  return (
    <div className="space-y-3">
      {/* Visor de câmera / prévia */}
      <div className="relative border-2 border-lcd-dark rounded bg-lcd-dark/90 overflow-hidden aspect-video flex items-center justify-center">
        {cameraActive ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {/* Mira retrô no visor */}
            <div className="pointer-events-none absolute inset-4 border-2 border-dashed border-lcd-bg/60 rounded" />
          </>
        ) : capturedImageUrl ? (
          <img
            src={capturedImageUrl}
            alt="Frame capturado pela câmera"
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="p-4 text-center space-y-2 text-lcd-bg">
            <Camera className="w-8 h-8 mx-auto opacity-80" />
            <p className="font-pixel text-[9px]">VISOR ÓPTICO PRONTO</p>
            <p className="text-[11px] opacity-80">
              Abra a câmera para capturar um lote de frutos de café.
            </p>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="border-2 border-lcd-dark bg-lcd-surface/70 px-3 py-2 rounded text-xs font-bold">
          ! {cameraError}
        </div>
      )}

      {/* Controles do Scanner */}
      <div className="flex flex-wrap gap-2">
        {!cameraActive ? (
          <button
            type="button"
            onClick={startCamera}
            className="flex items-center gap-1.5 px-3 py-2 rounded border-2 border-lcd-dark bg-lcd-dark text-lcd-bg font-pixel text-[9px] hover:opacity-90 active:translate-y-0.5"
          >
            <Camera className="w-3.5 h-3.5" />
            ABRIR CÂMERA
          </button>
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

        {capturedImageUrl && !cameraActive && (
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
    </div>
  );
}
