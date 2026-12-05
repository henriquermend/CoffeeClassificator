import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ML_API_DIR = Path(__file__).resolve().parent.parent
if str(ML_API_DIR) not in sys.path:
    sys.path.insert(0, str(ML_API_DIR))

from src.services.inference import CoffeeInferenceService, _extract_tflite_labels


def test_decode_yolo_5_classes():
    service = CoffeeInferenceService(
        labels=["Seco", "Passa", "Cereja", "Semi-maduro", "Verde"],
        conf_threshold=0.25,
    )
    raw = np.zeros((1, 9, 2), dtype=np.float32)
    # Detecção 0: Cereja (idx 2) em [0.5, 0.5, 0.2, 0.2]
    raw[0, :4, 0] = [0.5, 0.5, 0.2, 0.2]
    raw[0, 4 + 2, 0] = 0.91
    # Detecção 1: Verde (idx 4) em [0.2, 0.2, 0.1, 0.1]
    raw[0, :4, 1] = [0.2, 0.2, 0.1, 0.1]
    raw[0, 4 + 4, 1] = 0.84

    detections, mode = service._decode_detections(raw, 640, 640)
    assert mode == "detect"
    assert len(detections) == 2
    labels = {d.label for d in detections}
    assert labels == {"Cereja", "Verde"}

    summary = service._summarize(detections)
    assert summary.total_detections == 2
    assert summary.percentages["Cereja"] == 50.0
    assert summary.percentages["Verde"] == 50.0
    assert 0.0 <= summary.quality_score <= 100.0


def test_decode_classification_fallback():
    service = CoffeeInferenceService(
        labels=["Verde", "Cereja", "Passa", "Seco"],
        conf_threshold=0.25,
    )
    raw = np.array([[0.05, 0.88, 0.04, 0.03]], dtype=np.float32)
    detections, mode = service._decode_detections(raw, 224, 224)

    assert mode == "classification"
    assert len(detections) == 1
    assert detections[0].label == "Cereja"


def test_real_tflite_metadata_and_inference():
    model_path = ML_API_DIR.parent / "app" / "assets" / "best_float32.tflite"
    if not model_path.is_file():
        return

    labels = _extract_tflite_labels(model_path, ["Verde", "Cereja", "Passa", "Seco"])
    assert labels == ["Seco", "Passa", "Cereja", "Semi-maduro", "Verde"]

    buf = io.BytesIO()
    Image.new("RGB", (640, 640), color=(140, 30, 30)).save(buf, format="JPEG")

    service = CoffeeInferenceService(model_path=model_path)
    result = service.analyze_image(buf.getvalue())
    assert result.task_mode == "detect"
    assert result.inference_time_ms >= 0.0
    assert set(result.summary.counts.keys()) == set(labels)
