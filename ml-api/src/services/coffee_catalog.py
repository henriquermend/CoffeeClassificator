from __future__ import annotations

from src.data.cultivars import CULTIVARS_CATALOG
from src.schemas import CultivarSchema


class CoffeeCatalogService:
    """Serviço de consulta e busca de cultivares da CoffeeDex."""

    def __init__(self, initial_items: list[CultivarSchema] | None = None) -> None:
        self._items: list[CultivarSchema] = list(initial_items or CULTIVARS_CATALOG)

    def list_cultivars(
        self, query: str | None = None, rarity: str | None = None
    ) -> list[CultivarSchema]:
        """Lista cultivares com filtro opcional por texto (nome/origem/notas) e raridade."""
        results = self._items

        if rarity:
            rarity_norm = rarity.strip().lower()
            results = [c for c in results if c.rarity.lower() == rarity_norm]

        if query:
            q = query.strip().lower()
            results = [
                c
                for c in results
                if q in c.name.lower()
                or q in c.scientific_name.lower()
                or q in c.origin.lower()
                or any(q in note.lower() for note in c.flavor_notes)
            ]

        return results

    def get_by_id(self, cultivar_id: str) -> CultivarSchema | None:
        """Retorna uma cultivar pelo identificador único."""
        target = cultivar_id.strip().lower()
        for item in self._items:
            if item.id.lower() == target:
                return item
        return None


coffee_catalog_service = CoffeeCatalogService()
