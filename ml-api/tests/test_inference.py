import io
import sys
from pathlib import Path

from PIL import Image

ML_API_DIR = Path(__file__).resolve().parent.parent
if str(ML_API_DIR) not in sys.path:
    sys.path.insert(0, str(ML_API_DIR))

from src.services.inference import (
    CoffeeInferenceService,
    DetectionBox,
    _build_harvest_recommendation,
    _calculate_quality_score,
    _translate_names,
)


def test_translate_6_classes():
    raw_names = {
        0: "overripe",
        1: "ripe",
        2: "semi_ripe",
        3: "unripe",
        4: "diseased",
        5: "dry",
    }
    translated = _translate_names(raw_names, [])
    assert translated == ["Passa", "Cereja", "Semi-maduro", "Verde", "Doente", "Seco"]


def test_quality_score_and_diseased_recommendation():
    percentages = {
        "Cereja": 60.0,
        "Passa": 10.0,
        "Semi-maduro": 10.0,
        "Verde": 0.0,
        "Seco": 0.0,
        "Doente": 20.0,
    }
    score = _calculate_quality_score(percentages)
    assert score == 73.2

    rec = _build_harvest_recommendation(
        {"Cereja": 6, "Doente": 2}, percentages, total=10
    )
    assert "fitossanitário" in rec.lower()


def test_summarize_6_classes():
    service = CoffeeInferenceService(
        labels=["Passa", "Cereja", "Semi-maduro", "Verde", "Doente", "Seco"]
    )
    detections = [
        DetectionBox(x1=0.1, y1=0.1, x2=0.2, y2=0.2, label="Cereja", confidence=0.9),
        DetectionBox(x1=0.3, y1=0.3, x2=0.4, y2=0.4, label="Doente", confidence=0.8),
    ]
    summary = service._summarize(detections)
    assert summary.total_detections == 2
    assert summary.counts["Cereja"] == 1
    assert summary.counts["Doente"] == 1
    assert summary.percentages["Cereja"] == 50.0
    assert summary.percentages["Doente"] == 50.0


def test_real_yolo_pt_inference():
    model_path = ML_API_DIR.parent / "app" / "assets" / "yolo26n.pt"
    if not model_path.is_file():
        return

    buf = io.BytesIO()
    Image.new("RGB", (640, 640), color=(140, 30, 30)).save(buf, format="JPEG")

    service = CoffeeInferenceService(model_path=model_path)
    result = service.analyze_image(buf.getvalue())
    assert result.task_mode == "detect"
    assert result.model_version == "yolo26n.pt"
    assert result.inference_time_ms >= 0.0
    assert set(result.summary.counts.keys()) == {
        "Passa",
        "Cereja",
        "Semi-maduro",
        "Verde",
        "Doente",
        "Seco",
    }
