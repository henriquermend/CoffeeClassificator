from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

from src.config import settings
from src.services.inference import ScanAnalysisResult


@dataclass
class TelemetryEvent:
    """Registro resumido de uma inferência para auditoria e monitoramento de drift."""

    timestamp: str
    model_version: str
    inference_time_ms: float
    avg_confidence: float
    total_detections: int
    dominant_stage: str


class TelemetryService:
    """Coleta métricas de inferência, latência, confiança média e drift de classes."""

    def __init__(self, max_history: int = 200) -> None:
        self.total_scans: int = 0
        self.active_model_version: str = settings.model_version
        self._latencies_ms: deque[float] = deque(maxlen=max_history)
        self._confidences: deque[float] = deque(maxlen=max_history)
        self._events: deque[TelemetryEvent] = deque(maxlen=30)
        self._class_counts: dict[str, int] = {label: 0 for label in settings.class_labels}
        self._baseline_dist: dict[str, float] = {
            label: 1.0 / len(settings.class_labels) for label in settings.class_labels
        }

    def set_active_model(self, model_version: str) -> None:
        """Atualiza o identificador da versão do modelo ativo na telemetria."""
        self.active_model_version = model_version

    def _compute_psi(self) -> float:
        """Calcula PSI (Population Stability Index) simplificado para monitorar drift."""
        total = sum(self._class_counts.values())
        if total < 10:
            return 0.0

        eps = 1e-4
        psi = 0.0
        for label, expected in self._baseline_dist.items():
            actual = max(self._class_counts.get(label, 0) / total, eps)
            exp = max(expected, eps)
            psi += (actual - exp) * math.log(actual / exp)
        return round(abs(psi), 4)

    def _drift_status(self, psi: float) -> str:
        if psi >= 0.25:
            return "Drift Detectado"
        if psi >= 0.10:
            return "Atenção"
        return "Estável"

    def _log_to_mlflow(self, result: ScanAnalysisResult) -> None:
        """Registra métricas no MLflow quando habilitado via configuração."""
        if not settings.mlflow_enabled:
            return
        try:
            import mlflow

            mlflow.set_experiment(settings.mlflow_experiment)
            with mlflow.start_run(run_name=f"scan-{self.total_scans}"):
                mlflow.log_param("model_version", result.model_version)
                mlflow.log_param("task_mode", result.task_mode)
                mlflow.log_metric("inference_time_ms", result.inference_time_ms)
                mlflow.log_metric("avg_confidence", result.summary.avg_confidence)
                mlflow.log_metric("quality_score", result.summary.quality_score)
                mlflow.log_metric("total_detections", result.summary.total_detections)
        except Exception:
            # Telemetria não deve interromper o fluxo de inferência
            pass

    def record_scan(self, result: ScanAnalysisResult) -> None:
        """Armazena métricas de uma análise concluída."""
        self.total_scans += 1
        self.active_model_version = result.model_version
        self._latencies_ms.append(result.inference_time_ms)
        self._confidences.append(result.summary.avg_confidence)

        for label, count in result.summary.counts.items():
            self._class_counts[label] = self._class_counts.get(label, 0) + count

        self._events.appendleft(
            TelemetryEvent(
                timestamp=datetime.now(timezone.utc).isoformat(),
                model_version=result.model_version,
                inference_time_ms=result.inference_time_ms,
                avg_confidence=result.summary.avg_confidence,
                total_detections=result.summary.total_detections,
                dominant_stage=result.summary.dominant_stage,
            )
        )
        self._log_to_mlflow(result)

    def get_snapshot(self) -> dict[str, Any]:
        """Retorna um retrato consolidado da telemetria MLOps para a API."""
        latencies = list(self._latencies_ms)
        confidences = list(self._confidences)

        avg_latency = round(sum(latencies) / len(latencies), 2) if latencies else 0.0
        p95_latency = (
            round(sorted(latencies)[int(0.95 * (len(latencies) - 1))], 2) if latencies else 0.0
        )
        last_latency = latencies[-1] if latencies else 0.0
        avg_conf = round(sum(confidences) / len(confidences), 4) if confidences else 0.0
        psi = self._compute_psi()

        return {
            "model_version": self.active_model_version,
            "total_scans": self.total_scans,
            "latency_ms": {
                "last": last_latency,
                "avg": avg_latency,
                "p95": p95_latency,
                "history": latencies[-20:],
            },
            "avg_confidence": avg_conf,
            "drift": {
                "psi": psi,
                "status": self._drift_status(psi),
                "class_distribution": dict(self._class_counts),
            },
            "recent_logs": [
                {
                    "timestamp": e.timestamp,
                    "model_version": e.model_version,
                    "inference_time_ms": e.inference_time_ms,
                    "avg_confidence": e.avg_confidence,
                    "total_detections": e.total_detections,
                    "dominant_stage": e.dominant_stage,
                }
                for e in list(self._events)[:10]
            ],
        }


telemetry_service = TelemetryService()
