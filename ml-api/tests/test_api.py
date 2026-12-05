import io
import sys
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image

ML_API_DIR = Path(__file__).resolve().parent.parent
if str(ML_API_DIR) not in sys.path:
    sys.path.insert(0, str(ML_API_DIR))

from src.main import app


client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["service"] == "coffeedex-ml-api"
    assert isinstance(body["model_exists"], bool)


def test_list_cultivars():
    resp = client.get("/api/v1/cultivars")
    assert resp.status_code == 200
    cultivars = resp.json()
    assert len(cultivars) >= 5
    assert cultivars[0]["code"] == "#001"


def test_telemetry_endpoint():
    resp = client.get("/api/v1/telemetry")
    assert resp.status_code == 200
    body = resp.json()
    assert "total_scans" in body
    assert "latency_ms" in body
    assert "drift" in body


def test_scan_endpoint_with_valid_image():
    buf = io.BytesIO()
    Image.new("RGB", (320, 320), color=(34, 139, 34)).save(buf, format="JPEG")
    buf.seek(0)

    before_scans = client.get("/api/v1/telemetry").json()["total_scans"]
    resp = client.post(
        "/api/v1/scan",
        files={"file": ("sample.jpg", buf, "image/jpeg")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert "detections" in body
    assert "summary" in body
    assert body["inference_time_ms"] >= 0.0

    after_scans = client.get("/api/v1/telemetry").json()["total_scans"]
    assert after_scans == before_scans + 1


def test_scan_endpoint_rejects_non_image():
    resp = client.post(
        "/api/v1/scan",
        files={"file": ("notes.txt", io.BytesIO(b"hello"), "text/plain")},
    )
    assert resp.status_code == 400


def test_model_upload_rejects_invalid_extension():
    resp = client.post(
        "/api/v1/models/upload",
        files={"file": ("model.txt", io.BytesIO(b"fake"), "text/plain")},
    )
    assert resp.status_code == 400
