import sys
from pathlib import Path

ML_API_DIR = Path(__file__).resolve().parent.parent
if str(ML_API_DIR) not in sys.path:
    sys.path.insert(0, str(ML_API_DIR))

from src.services.coffee_catalog import coffee_catalog_service


def test_list_all_cultivars():
    items = coffee_catalog_service.list_cultivars()
    assert len(items) == 8
    assert items[0].code == "#001"
    assert items[0].price_estimate
    assert len(items[0].flavor_notes) >= 2


def test_filter_cultivars_by_query_and_rarity():
    geisha_results = coffee_catalog_service.list_cultivars(query="geisha")
    assert len(geisha_results) == 1
    assert geisha_results[0].id == "geisha"

    rare_results = coffee_catalog_service.list_cultivars(rarity="Rara")
    assert len(rare_results) >= 2
    assert all(c.rarity == "Rara" for c in rare_results)


def test_get_cultivar_by_id():
    bourbon = coffee_catalog_service.get_by_id("bourbon-amarelo")
    assert bourbon is not None
    assert bourbon.name == "Bourbon Amarelo"
    assert coffee_catalog_service.get_by_id("nao-existe") is None
