from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_MODEL_PATH = (BASE_DIR.parent / "app" / "assets" / "best_float32.tflite").resolve()


class Settings(BaseSettings):
    """Configurações centrais do backend de inferência e MLOps da CoffeeDex."""

    app_name: str = "CoffeeDex ML API"
    app_version: str = "0.1.0"
    model_version: str = "yolo-coffee-v1.0-tflite"
    model_path: str = str(DEFAULT_MODEL_PATH)
    class_labels: list[str] = ["Verde", "Cereja", "Passa", "Seco"]
    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    mlflow_enabled: bool = False
    mlflow_experiment: str = "coffeedex-inference"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def resolved_model_path(self) -> Path:
        """Retorna o caminho absoluto resolvido para o arquivo de pesos do modelo."""
        path = Path(self.model_path)
        if not path.is_absolute():
            return (BASE_DIR / path).resolve()
        return path


settings = Settings()
