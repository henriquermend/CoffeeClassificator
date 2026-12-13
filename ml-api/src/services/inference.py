from __future__ import annotations

import io
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from PIL import Image

from src.config import settings


LABEL_TRANSLATIONS: dict[str, str] = {
    "overripe": "Passa",
    "ripe": "Cereja",
    "semi_ripe": "Semi-maduro",
    "unripe": "Verde",
    "diseased": "Doente",
    "dry": "Seco",
}


@dataclass
class DetectionBox:
    """Representa uma detecção normalizada (0..1) na imagem analisada."""

    x1: float
    y1: float
    x2: float
    y2: float
    label: str
    confidence: float


@dataclass
class MaturationSummary:
    """Resumo agronômico e estatístico do lote analisado."""

    counts: dict[str, int]
    percentages: dict[str, float]
    total_detections: int
    dominant_stage: str
    avg_confidence: float
    quality_score: float
    harvest_recommendation: str


@dataclass
class ScanAnalysisResult:
    """Resultado completo da inferência de um lote."""

    detections: list[DetectionBox]
    summary: MaturationSummary
    inference_time_ms: float
    model_version: str
    task_mode: str


def _translate_names(raw_names: dict[int, str] | list[str] | None, fallback: list[str]) -> list[str]:
    """Extrai e traduz os nomes das classes de um modelo YOLO."""
    if isinstance(raw_names, dict) and raw_names:
        ordered = [str(raw_names[k]) for k in sorted(raw_names.keys())]
        return [LABEL_TRANSLATIONS.get(name, name) for name in ordered]
    if isinstance(raw_names, list) and raw_names:
        return [LABEL_TRANSLATIONS.get(str(name), str(name)) for name in raw_names]
    return fallback


def _calculate_quality_score(percentages: dict[str, float]) -> float:
    """Calcula nota estimada de qualidade (0-100) ponderada pelo estágio de maturação."""
    weights = {
        "Cereja": 1.0,
        "Passa": 0.72,
        "Semi-maduro": 0.60,
        "Seco": 0.35,
        "Verde": 0.25,
        "Doente": 0.0,
    }
    score = sum(percentages.get(stage, 0.0) * weight for stage, weight in weights.items())
    return round(min(100.0, max(0.0, score)), 1)


def _build_harvest_recommendation(
    counts: dict[str, int], percentages: dict[str, float], total: int
) -> str:
    """Gera recomendação agronômica de colheita com base na distribuição do lote."""
    if total == 0:
        return "Nenhum fruto detectado com confiança suficiente. Tente aproximar a câmera."

    doente = percentages.get("Doente", 0.0)
    cereja = percentages.get("Cereja", 0.0)
    semi = percentages.get("Semi-maduro", 0.0)
    verde = percentages.get("Verde", 0.0)
    seco = percentages.get("Seco", 0.0)

    if doente >= 15.0:
        return "Alerta fitossanitário: elevada presença de frutos Doentes (avaliar manejo)."
    if cereja >= 60.0:
        return "Ponto ideal de colheita: alta concentração de frutos Cereja."
    if cereja + semi >= 65.0:
        return "Janela próxima da colheita ideal: maioria entre Cereja e Semi-maduro."
    if verde >= 45.0:
        return "Colheita precoce: aguardar maturação (alto índice de frutos Verdes)."
    if seco >= 40.0:
        return "Atenção pós-maturação: elevada presença de frutos Secos/Boia."
    if cereja + percentages.get("Passa", 0.0) >= 60.0:
        return "Janela favorável de colheita: boa proporção entre Cereja e Passa."
    return "Lote heterogêneo: recomenda-se colheita seletiva ou repasse."


class CoffeeInferenceService:
    """Serviço responsável por carregar o modelo YOLO (.pt) e executar inferências."""

    def __init__(
        self,
        model_path: Path | None = None,
        labels: list[str] | None = None,
        conf_threshold: float = 0.25,
        iou_threshold: float = 0.45,
        model_version: str | None = None,
    ) -> None:
        self.model_path = model_path or settings.resolved_model_path()
        self.labels = labels or settings.class_labels
        self.conf_threshold = conf_threshold
        self.iou_threshold = iou_threshold
        self.model_version = model_version or self.model_path.name
        self._model: Any = None

    def reload_model(self, new_path: Path, model_version: str | None = None) -> None:
        """Substitui o modelo ativo em memória por um novo arquivo .pt."""
        previous_path = self.model_path
        previous_version = self.model_version
        previous_labels = self.labels
        previous_model = self._model

        try:
            self.model_path = new_path
            self.model_version = model_version or new_path.name
            self._model = None
            self.load_model()
        except Exception:
            self.model_path = previous_path
            self.model_version = previous_version
            self.labels = previous_labels
            self._model = previous_model
            raise

    def load_model(self) -> None:
        """Carrega o modelo YOLO (.pt) em memória na primeira chamada (lazy loading)."""
        if self._model is not None:
            return
        if not self.model_path.is_file():
            raise FileNotFoundError(f"Arquivo de modelo não encontrado: {self.model_path}")

        from ultralytics import YOLO

        model = YOLO(str(self.model_path))
        self._model = model
        self.labels = _translate_names(getattr(model, "names", None), self.labels)

    def _extract_detections(self, result: Any) -> tuple[list[DetectionBox], str]:
        """Extrai bounding boxes (ou classificação) do objeto Results da Ultralytics."""
        boxes = getattr(result, "boxes", None)
        if boxes is not None:
            detections: list[DetectionBox] = []
            xyxyn_list = boxes.xyxyn.cpu().tolist()
            cls_list = boxes.cls.cpu().tolist()
            conf_list = boxes.conf.cpu().tolist()

            for coords, cls_id, conf in zip(xyxyn_list, cls_list, conf_list):
                idx = int(cls_id)
                label = self.labels[idx] if idx < len(self.labels) else f"Classe_{idx}"
                detections.append(
                    DetectionBox(
                        x1=round(max(0.0, min(1.0, float(coords[0]))), 4),
                        y1=round(max(0.0, min(1.0, float(coords[1]))), 4),
                        x2=round(max(0.0, min(1.0, float(coords[2]))), 4),
                        y2=round(max(0.0, min(1.0, float(coords[3]))), 4),
                        label=label,
                        confidence=round(float(conf), 4),
                    )
                )
            return detections, "detect"

        probs = getattr(result, "probs", None)
        if probs is not None:
            top_idx = int(probs.top1)
            top_conf = float(probs.top1conf)
            if top_conf < self.conf_threshold:
                return [], "classification"
            label = self.labels[top_idx] if top_idx < len(self.labels) else f"Classe_{top_idx}"
            return [
                DetectionBox(
                    x1=0.05,
                    y1=0.05,
                    x2=0.95,
                    y2=0.95,
                    label=label,
                    confidence=round(top_conf, 4),
                )
            ], "classification"

        return [], "unknown"

    def _summarize(self, detections: list[DetectionBox]) -> MaturationSummary:
        """Agrega contagens, porcentagens, nota e recomendação de colheita."""
        counts: dict[str, int] = {label: 0 for label in self.labels}
        for det in detections:
            counts[det.label] = counts.get(det.label, 0) + 1

        total = len(detections)
        percentages: dict[str, float] = {
            label: round((count / total) * 100.0, 1) if total > 0 else 0.0
            for label, count in counts.items()
        }

        dominant_stage = max(counts, key=lambda k: counts[k]) if total > 0 else "Indefinido"
        avg_confidence = (
            round(sum(d.confidence for d in detections) / total, 4) if total > 0 else 0.0
        )
        quality_score = _calculate_quality_score(percentages)
        recommendation = _build_harvest_recommendation(counts, percentages, total)

        return MaturationSummary(
            counts=counts,
            percentages=percentages,
            total_detections=total,
            dominant_stage=dominant_stage,
            avg_confidence=avg_confidence,
            quality_score=quality_score,
            harvest_recommendation=recommendation,
        )

    def analyze_image(self, image_bytes: bytes) -> ScanAnalysisResult:
        """Executa a inferência completa e mede a latência em milissegundos."""
        self.load_model()

        with Image.open(io.BytesIO(image_bytes)) as img:
            rgb_img = img.convert("RGB")
            start = time.perf_counter()
            results = self._model.predict(
                rgb_img,
                conf=self.conf_threshold,
                iou=self.iou_threshold,
                verbose=False,
            )
            elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)

        detections, task_mode = self._extract_detections(results[0])
        summary = self._summarize(detections)

        return ScanAnalysisResult(
            detections=detections,
            summary=summary,
            inference_time_ms=elapsed_ms,
            model_version=self.model_version,
            task_mode=task_mode,
        )


inference_service = CoffeeInferenceService()
