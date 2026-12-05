from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.config import settings


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="API de inferência YOLO/TFLite e telemetria MLOps para a CoffeeDex.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Sistema"])
def health_check() -> dict:
    """Verifica a saúde da API e a disponibilidade do modelo em disco."""
    model_file = settings.resolved_model_path()
    return {
        "status": "ok",
        "service": "coffeedex-ml-api",
        "app_version": settings.app_version,
        "model_version": settings.model_version,
        "model_path": str(model_file),
        "model_exists": model_file.is_file(),
        "classes": settings.class_labels,
    }
