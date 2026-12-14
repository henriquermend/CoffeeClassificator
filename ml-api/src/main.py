from dataclasses import asdict
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from src.config import BASE_DIR, settings
from src.schemas import (
    CultivarSchema,
    ModelUploadResponseSchema,
    ScanResponseSchema,
)
from src.services.coffee_catalog import coffee_catalog_service
from src.services.inference import inference_service
from src.services.telemetry import telemetry_service


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="API de inferência YOLO (.pt), catálogo de cultivares e telemetria MLOps para a CoffeeDex.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=settings.cors_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Sistema"])
def health_check() -> dict:
    """Verifica a saúde da API e a disponibilidade do modelo em disco."""
    model_file = inference_service.model_path
    return {
        "status": "ok",
        "service": "coffeedex-ml-api",
        "app_version": settings.app_version,
        "model_version": inference_service.model_version,
        "model_path": str(model_file),
        "model_exists": model_file.is_file(),
        "classes": inference_service.labels,
    }


@app.post("/api/v1/scan", response_model=ScanResponseSchema, tags=["Scanner"])
async def scan_coffee_batch(file: UploadFile = File(...)) -> ScanResponseSchema:
    """Recebe uma imagem (upload ou webcam), executa inferência e retorna métricas."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Arquivo inválido. Envie uma imagem (JPEG, PNG ou WebP).",
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Imagem vazia.")

    try:
        result = inference_service.analyze_image(image_bytes)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Falha ao processar inferência: {exc}",
        ) from exc

    telemetry_service.record_scan(result)

    return ScanResponseSchema(
        detections=[asdict(d) for d in result.detections],
        summary=asdict(result.summary),
        inference_time_ms=result.inference_time_ms,
        model_version=result.model_version,
        task_mode=result.task_mode,
    )


@app.get("/api/v1/telemetry", tags=["MLOps"])
def get_telemetry() -> dict:
    """Retorna métricas consolidadas de latência, confiança média e drift."""
    return telemetry_service.get_snapshot()


@app.post(
    "/api/v1/models/upload",
    response_model=ModelUploadResponseSchema,
    tags=["MLOps"],
)
async def upload_custom_model(file: UploadFile = File(...)) -> ModelUploadResponseSchema:
    """Permite subir um modelo YOLO (.pt) customizado de café e ativá-lo em memória."""
    filename = Path(file.filename or "").name
    if not filename.lower().endswith(".pt"):
        raise HTTPException(
            status_code=400,
            detail="Formato não suportado. Envie um arquivo .pt do YOLO.",
        )

    model_bytes = await file.read()
    if not model_bytes:
        raise HTTPException(status_code=400, detail="Arquivo de modelo vazio.")

    models_dir = BASE_DIR / "models"
    models_dir.mkdir(parents=True, exist_ok=True)
    target_path = models_dir / filename
    target_path.write_bytes(model_bytes)

    try:
        inference_service.reload_model(target_path, model_version=filename)
        telemetry_service.set_active_model(inference_service.model_version)
    except Exception as exc:
        target_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail=f"Não foi possível carregar o modelo enviado: {exc}",
        ) from exc

    return ModelUploadResponseSchema(
        status="loaded",
        model_version=inference_service.model_version,
        model_path=str(target_path),
        message=f"Modelo '{filename}' carregado e ativado com sucesso.",
    )


@app.get("/api/v1/cultivars", response_model=list[CultivarSchema], tags=["Catálogo"])
def list_cultivars(
    q: str | None = None,
    rarity: str | None = None,
) -> list[CultivarSchema]:
    """Retorna o catálogo de cultivares de café com filtro opcional por busca ou raridade."""
    return coffee_catalog_service.list_cultivars(query=q, rarity=rarity)


@app.get(
    "/api/v1/cultivars/{cultivar_id}",
    response_model=CultivarSchema,
    tags=["Catálogo"],
)
def get_cultivar_detail(cultivar_id: str) -> CultivarSchema:
    """Retorna os detalhes completos de uma cultivar pelo ID."""
    item = coffee_catalog_service.get_by_id(cultivar_id)
    if not item:
        raise HTTPException(status_code=404, detail="Cultivar não encontrada.")
    return item
