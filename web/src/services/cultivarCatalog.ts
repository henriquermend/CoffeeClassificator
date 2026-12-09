import { CULTIVARS_DATA, CatalogEntry, FruitTone } from "@/data/cultivars.data";
import { fetchCultivars } from "@/services/api";
import { CultivarItem } from "@/types/coffeedex";

export interface SpritePalette {
  cherry?: string;
  shade?: string;
  hl?: string;
}

const PALETTES_BY_TONE: Record<FruitTone, SpritePalette> = {
  red: {}, 
  yellow: {
    cherry: "#E8B820",
    shade: "#A87A0C",
    hl: "#FFE27A",
  },
  exotic: {
    cherry: "#A02040",
    shade: "#661226",
    hl: "#E46A86",
  },
};

export class CultivarCatalog {
  private entries: CatalogEntry[];

  constructor(initialEntries: CatalogEntry[] = CULTIVARS_DATA) {
    this.entries = initialEntries;
  }

  getAll(): CultivarItem[] {
    return this.entries;
  }

  getById(id: string): CultivarItem | undefined {
    return this.entries.find((item) => item.id === id);
  }

  getSpritePalette(id: string): SpritePalette {
    const found = this.entries.find((item) => item.id === id);
    if (!found) return PALETTES_BY_TONE.red;
    return PALETTES_BY_TONE[found.fruitTone] ?? PALETTES_BY_TONE.red;
  }

  async loadWithRemoteFallback(): Promise<CultivarItem[]> {
    try {
      const remoteItems = await fetchCultivars();
      if (!Array.isArray(remoteItems) || remoteItems.length === 0) {
        return this.getAll();
      }

      const localMap = new Map(this.entries.map((entry) => [entry.id, entry]));
      const merged: CatalogEntry[] = remoteItems.map((item) => {
        const local = localMap.get(item.id);
        return {
          ...local,
          ...item,
          fruitTone: local?.fruitTone ?? "red",
        };
      });

      this.entries = merged;
      return this.getAll();
    } catch {
      return this.getAll();
    }
  }
}

export const cultivarCatalog = new CultivarCatalog();