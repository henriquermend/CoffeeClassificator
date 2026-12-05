from __future__ import annotations

import io
import json
import time
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from src.config import settings


LABEL_TRANSLATIONS: dict[str, str] = {
    "dry": "Seco",
    "overripe": "Passa",
    "ripe": "Cereja",
    "semi_ripe": "Semi-maduro",
    "unripe": "Verde",
}


def _load_tflite_interpreter_cls():
    """Carrega dinamicamente a classe Interpreter compatível com o ambiente."""
    try:
        from ai_edge_litert.interpreter import Interpreter

        return Interpreter
    except ImportError:
        pass

    try:
        from tflite_runtime.interpreter import Interpreter

        return Interpreter
    except ImportError:
        pass

    try:
        from tensorflow.lite.python.interpreter import Interpreter

        return Interpreter
    except ImportError as exc:
        raise RuntimeError(
            "Nenhum runtime TFLite encontrado. Instale 'ai-edge-litert' (recomendado)."
        ) from exc


def _extract_tflite_labels(model_path: Path, fallback_labels: list[str]) -> list[str]:
    """Lê os nomes das classes embutidos no metadata.json do modelo TFLite (Ultralytics)."""
    try:
        with zipfile.ZipFile(model_path, "r") as zf:
            if "metadata.json" not in zf.namelist():
                return fallback_labels
            meta = json.loads(zf.read("metadata.json").decode("utf-8"))
            names = meta.get("names")
            if isinstance(names, dict) and names:
                ordered = [names[str(i)] for i in sorted(int(k) for k in names.keys())]
                return [LABEL_TRANSLATIONS.get(name, name) for name in ordered]
            if isinstance(names, list) and names:
                return [LABEL_TRANSLATIONS.get(str(name), str(name)) for name in names]
    except Exception:
        pass
    return fallback_labels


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


def _compute_iou(box: np.ndarray, boxes: np.ndarray) -> np.ndarray:
    """Calcula IoU entre uma caixa [x1, y1, x2, y2] e um array de caixas."""
    x1 = np.maximum(box[0], boxes[:, 0])
    y1 = np.maximum(box[1], boxes[:, 1])
    x2 = np.minimum(box[2], boxes[:, 2])
    y2 = np.minimum(box[3], boxes[:, 3])

    inter_area = np.maximum(0.0, x2 - x1) * np.maximum(0.0, y2 - y1)
    box_area = max(0.0, (box[2] - box[0]) * (box[3] - box[1]))
    boxes_area = np.maximum(0.0, (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1]))
    union = box_area + boxes_area - inter_area
    return np.where(union > 0, inter_area / union, 0.0)


def _nms(boxes: np.ndarray, scores: np.ndarray, iou_threshold: float = 0.45) -> list[int]:
    """Aplica Non-Maximum Suppression em NumPy puro."""
    if len(boxes) == 0:
        return []

    order = scores.argsort()[::-1]
    keep: list[int] = []

    while order.size > 0:
        idx = int(order[0])
        keep.append(idx)
        if order.size == 1:
            break
        ious = _compute_iou(boxes[idx], boxes[order[1:]])
        remaining = np.where(ious <= iou_threshold)[0]
        order = order[remaining + 1]

    return keep


def _calculate_quality_score(percentages: dict[str, float]) -> float:
    """Calcula nota estimada de qualidade (0-100) ponderada pelo estágio de maturação."""
    weights = {
        "Cereja": 1.0,
        "Passa": 0.72,
        "Semi-maduro": 0.60,
        "Verde": 0.25,
        "Seco": 0.35,
    }
    score = sum(percentages.get(stage, 0.0) * weight for stage, weight in weights.items())
    return round(min(100.0, max(0.0, score)), 1)


def _build_harvest_recommendation(
    counts: dict[str, int], percentages: dict[str, float], total: int
) -> str:
    """Gera recomendação agronômica de colheita com base na distribuição do lote."""
    if total == 0:
        return "Nenhum fruto detectado com confiança suficiente. Tente aproximar a câmera."

    cereja = percentages.get("Cereja", 0.0)
    semi = percentages.get("Semi-maduro", 0.0)
    verde = percentages.get("Verde", 0.0)
    seco = percentages.get("Seco", 0.0)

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
    """Serviço responsável por carregar o modelo TFLite e executar inferências."""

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
        self.model_version = model_version or settings.model_version
        self._interpreter: Any = None
        self._input_details: list[dict[str, Any]] = []
        self._output_details: list[dict[str, Any]] = []

    def reload_model(self, new_path: Path, model_version: str | None = None) -> None:
        """Substitui o modelo ativo em memória por um novo arquivo TFLite."""
        previous_path = self.model_path
        previous_version = self.model_version
        previous_labels = self.labels
        previous_interpreter = self._interpreter
        previous_input = self._input_details
        previous_output = self._output_details

        try:
            self.model_path = new_path
            self.model_version = model_version or new_path.stem
            self._interpreter = None
            self.load_model()
        except Exception:
            self.model_path = previous_path
            self.model_version = previous_version
            self.labels = previous_labels
            self._interpreter = previous_interpreter
            self._input_details = previous_input
            self._output_details = previous_output
            raise

    def load_model(self) -> None:
        """Carrega o modelo TFLite em memória na primeira chamada (lazy loading)."""
        if self._interpreter is not None:
            return
        if not self.model_path.is_file():
            raise FileNotFoundError(f"Arquivo de modelo não encontrado: {self.model_path}")

        self.labels = _extract_tflite_labels(self.model_path, self.labels)
        interpreter_cls = _load_tflite_interpreter_cls()
        self._interpreter = interpreter_cls(model_path=str(self.model_path))
        self._interpreter.allocate_tensors()
        self._input_details = self._interpreter.get_input_details()
        self._output_details = self._interpreter.get_output_details()

    def _preprocess_image(self, image_bytes: bytes) -> tuple[np.ndarray, int, int]:
        """Converte bytes da imagem para o tensor [1, H, W, 3] esperado pelo TFLite."""
        with Image.open(io.BytesIO(image_bytes)) as img:
            rgb_img = img.convert("RGB")
            input_shape = self._input_details[0]["shape"]
            target_h, target_w = int(input_shape[1]), int(input_shape[2])
            resized = rgb_img.resize((target_w, target_h), Image.Resampling.BILINEAR)

            arr = np.asarray(resized, dtype=np.float32) / 255.0
            tensor = np.expand_dims(arr, axis=0)
            return tensor, target_w, target_h

    def _decode_detections(
        self, raw_output: np.ndarray, input_w: int, input_h: int
    ) -> tuple[list[DetectionBox], str]:
        """Decodifica a saída do modelo (detecção YOLO ou classificação simples)."""
        output = np.squeeze(raw_output)
        num_classes = len(self.labels)

        # Caso 1: Classificação global [num_classes]
        if output.ndim == 1 and output.shape[0] == num_classes:
            best_idx = int(np.argmax(output))
            best_conf = float(output[best_idx])
            if best_conf < self.conf_threshold:
                return [], "classification"
            return [
                DetectionBox(
                    x1=0.05,
                    y1=0.05,
                    x2=0.95,
                    y2=0.95,
                    label=self.labels[best_idx],
                    confidence=round(best_conf, 4),
                )
            ], "classification"

        # Caso 2: Detecção YOLO [4 + num_classes, N] ou [N, 4 + num_classes]
        if output.ndim != 2:
            return [], "unknown"

        if output.shape[0] in (4 + num_classes, 5 + num_classes) and output.shape[1] not in (
            4 + num_classes,
            5 + num_classes,
        ):
            output = output.T

        cols = output.shape[1]
        if cols == 4 + num_classes:
            boxes_xywh = output[:, :4]
            class_scores = output[:, 4:]
        elif cols == 5 + num_classes:
            boxes_xywh = output[:, :4]
            obj_conf = output[:, 4:5]
            class_scores = output[:, 5:] * obj_conf
        else:
            return [], "unknown"

        class_ids = np.argmax(class_scores, axis=1)
        confidences = np.max(class_scores, axis=1)

        mask = confidences >= self.conf_threshold
        if not np.any(mask):
            return [], "detect"

        filtered_xywh = boxes_xywh[mask]
        filtered_scores = confidences[mask]
        filtered_classes = class_ids[mask]

        # Normaliza coordenadas caso o modelo exporte em pixels absolutos do input
        if np.max(filtered_xywh) > 2.0:
            filtered_xywh = filtered_xywh.copy()
            filtered_xywh[:, 0] /= float(input_w)
            filtered_xywh[:, 1] /= float(input_h)
            filtered_xywh[:, 2] /= float(input_w)
            filtered_xywh[:, 3] /= float(input_h)

        cx, cy, w, h = (
            filtered_xywh[:, 0],
            filtered_xywh[:, 1],
            filtered_xywh[:, 2],
            filtered_xywh[:, 3],
        )
        xyxy = np.stack([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], axis=1)
        xyxy = np.clip(xyxy, 0.0, 1.0)

        keep_indices = _nms(xyxy, filtered_scores, self.iou_threshold)
        detections: list[DetectionBox] = []
        for idx in keep_indices:
            cls_idx = int(filtered_classes[idx])
            label = self.labels[cls_idx] if cls_idx < num_classes else f"Classe_{cls_idx}"
            detections.append(
                DetectionBox(
                    x1=round(float(xyxy[idx, 0]), 4),
                    y1=round(float(xyxy[idx, 1]), 4),
                    x2=round(float(xyxy[idx, 2]), 4),
                    y2=round(float(xyxy[idx, 3]), 4),
                    label=label,
                    confidence=round(float(filtered_scores[idx]), 4),
                )
            )

        return detections, "detect"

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

        input_tensor, input_w, input_h = self._preprocess_image(image_bytes)

        start = time.perf_counter()
        self._interpreter.set_tensor(self._input_details[0]["index"], input_tensor)
        self._interpreter.invoke()
        raw_output = self._interpreter.get_tensor(self._output_details[0]["index"])
        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)

        detections, task_mode = self._decode_detections(raw_output, input_w, input_h)
        summary = self._summarize(detections)

        return ScanAnalysisResult(
            detections=detections,
            summary=summary,
            inference_time_ms=elapsed_ms,
            model_version=self.model_version,
            task_mode=task_mode,
        )


inference_service = CoffeeInferenceService()
