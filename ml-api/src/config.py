import os
from pathlib import Path
from pydantic import BaseModel


BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_MODEL_PATH = (BASE_DIR.parent / "app" / "assets" / "yolo26n.pt").resolve()


class Settings(BaseModel):
    """Configurações centrais do backend de inferência e MLOps da CoffeeDex."""

    app_name: str = os.getenv("APP_NAME", "CoffeeDex ML API")
    app_version: str = os.getenv("APP_VERSION", "0.2.0")
    model_path: str = os.getenv("MODEL_PATH", str(DEFAULT_MODEL_PATH))
    model_version: str = os.getenv("MODEL_VERSION", Path(model_path).name)
    class_labels: list[str] = [
        "Passa",
        "Cereja",
        "Semi-maduro",
        "Verde",
        "Doente",
        "Seco",
    ]
    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    mlflow_enabled: bool = os.getenv("MLFLOW_ENABLED", "false").lower() == "true"
    mlflow_experiment: str = os.getenv("MLFLOW_EXPERIMENT", "coffeedex-inference")

    def resolved_model_path(self) -> Path:
        """Retorna o caminho absoluto resolvido para o arquivo de pesos do modelo."""
        path = Path(self.model_path)
        if not path.is_absolute():
            return (BASE_DIR / path).resolve()
        return path


settings = Settings()
