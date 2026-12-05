"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, RotateCcw, Upload } from "lucide-react";
import { DexLedStatus } from "@/types/coffeedex";

interface ScannerViewProps {
  onStatusChange: (status: DexLedStatus) => void;
}

export function ScannerView({ onStatusChange }: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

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

  const setImageFromFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setCameraError("Arquivo inválido. Selecione uma imagem (JPG, PNG ou WebP).");
      onStatusChange("error");
      return;
    }
    stopCamera();
    setCameraError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    onStatusChange("ready");
  };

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
      setSelectedFile(null);
      setPreviewUrl(null);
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

  const resetPreview = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setCameraError(null);
    onStatusChange("idle");
  };

  return (
    <div className="space-y-3">
      {/* Input oculto de upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Visor de câmera / upload / prévia */}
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

      {cameraError && (
        <div className="border-2 border-lcd-dark bg-lcd-surface/70 px-3 py-2 rounded text-xs font-bold">
          ! {cameraError}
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
    </div>
  );
}
