"use client";

import React, { useEffect, useState } from "react";
import { CoffeeSprite } from "@/components/dex/CoffeeSprite";
import { fetchCultivars } from "@/services/api";
import { CultivarItem, SavedBatchEntry } from "@/types/coffeedex";

interface CatalogViewProps {
  savedBatches: SavedBatchEntry[];
}

const FALLBACK_CULTIVARS: CultivarItem[] = [
  {
    id: "arabica-typica",
    code: "#001",
    name: "Arábica (Típica)",
    scientific_name: "Coffea arabica cv. Typica",
    origin: "Etiópia / América Latina",
    altitude: "1200–1800 m",
    caffeine: "~1,2%",
    rarity: "Comum",
    acidity: 7,
    body: 6,
    sweetness: 8,
    notes: "Doçura limpa, acidez equilibrada e notas florais suaves.",
  },
  {
    id: "bourbon-amarelo",
    code: "#002",
    name: "Bourbon Amarelo",
    scientific_name: "Coffea arabica cv. Yellow Bourbon",
    origin: "Brasil (Sul de Minas)",
    altitude: "1000–1400 m",
    caffeine: "~1,1%",
    rarity: "Incomum",
    acidity: 6,
    body: 7,
    sweetness: 9,
    notes: "Fruto amarelo vibrante, caramelo, mel e chocolate ao leite.",
  },
  {
    id: "catuai-vermelho",
    code: "#003",
    name: "Catuaí Vermelho",
    scientific_name: "Coffea arabica cv. Catuaí",
    origin: "Brasil (IAC Campinas)",
    altitude: "800–1300 m",
    caffeine: "~1,2%",
    rarity: "Comum",
    acidity: 6,
    body: 7,
    sweetness: 7,
    notes: "Corpo cremoso, notas de nozes e cacau.",
  },
  {
    id: "canephora-conilon",
    code: "#004",
    name: "Canephora (Conilon)",
    scientific_name: "Coffea canephora",
    origin: "Espírito Santo (BR)",
    altitude: "100–600 m",
    caffeine: "~2,2%",
    rarity: "Comum",
    acidity: 3,
    body: 9,
    sweetness: 4,
    notes: "Alto teor de cafeína e crema densa para espressos.",
  },
  {
    id: "mundo-novo",
    code: "#005",
    name: "Mundo Novo",
    scientific_name: "Coffea arabica cv. Mundo Novo",
    origin: "Brasil (São Paulo)",
    altitude: "900–1400 m",
    caffeine: "~1,2%",
    rarity: "Comum",
    acidity: 6,
    body: 8,
    sweetness: 7,
    notes: "Excelente vigor produtivo, chocolate e castanha.",
  },
  {
    id: "geisha",
    code: "#006",
    name: "Geisha (Gesha)",
    scientific_name: "Coffea arabica cv. Gesha",
    origin: "Etiópia e Panamá",
    altitude: "1400–2000 m",
    caffeine: "~1,1%",
    rarity: "Rara",
    acidity: 9,
    body: 4,
    sweetness: 8,
    notes: "Notas florais de jasmim, bergamota e acidez cítrica.",
  },
];

const SPRITE_COLORS: Record<string, { cherry: string; shade: string; hl: string }> = {
  "bourbon-amarelo": { cherry: "#E8B820", shade: "#A87A0C", hl: "#FFE27A" },
  geisha: { cherry: "#A02040", shade: "#661226", hl: "#E46A86" },
  "canephora-conilon": { cherry: "#8C2A2A", shade: "#541212", hl: "#C46B5F" },
};

function StatSegments({
  label,
  value,
  color,
  displayText,
}: {
  label: string;
  value: number;
  color: string;
  displayText: string;
}) {
  return (
    <div className="grid grid-cols-[64px_1fr_54px] items-center gap-2 text-sm sm:text-base leading-none">
      <span className="font-retro text-lg">{label}</span>
      <div className="grid grid-cols-10 gap-0.5 h-2.5">
        {Array.from({ length: 10 }, (_, idx) => (
          <span
            key={idx}
            className="block h-full"
            style={{
              backgroundColor: idx < value ? color : "rgba(30,38,28,0.14)",
            }}
          />
        ))}
      </div>
      <span className="font-retro text-lg text-right">{displayText}</span>
    </div>
  );
}

export function CatalogView({ savedBatches }: CatalogViewProps) {
  const [cultivars, setCultivars] = useState<CultivarItem[]>(FALLBACK_CULTIVARS);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [mode, setMode] = useState<"cultivars" | "batches">("cultivars");

  useEffect(() => {
    let active = true;
    fetchCultivars()
      .then((items) => {
        if (active && items.length > 0) setCultivars(items);
      })
      .catch(() => {
        // mantém catálogo local se API estiver offline
      });
    return () => {
      active = false;
    };
  }, []);

  const current = cultivars[selectedIdx] ?? cultivars[0];
  const palette = SPRITE_COLORS[current.id];

  return (
    <div className="h-full grid grid-cols-1 sm:grid-cols-[195px_1fr]">
      {/* Coluna esquerda: lista */}
      <div className="border-b-2 sm:border-b-0 sm:border-r-2 border-lcd-dark bg-lcd-dark/5 flex flex-col min-h-0">
        <div className="flex border-b-2 border-lcd-dark">
          <button
            type="button"
            onClick={() => setMode("cultivars")}
            className={`flex-1 py-2 font-pixel text-[8px] ${
              mode === "cultivars"
                ? "bg-lcd-dark text-lcd-bg"
                : "text-lcd-dark hover:bg-lcd-dark/10"
            }`}
          >
            CULTIVARES
          </button>
          <button
            type="button"
            onClick={() => setMode("batches")}
            className={`flex-1 py-2 font-pixel text-[8px] border-l-2 border-lcd-dark ${
              mode === "batches"
                ? "bg-lcd-dark text-lcd-bg"
                : "text-lcd-dark hover:bg-lcd-dark/10"
            }`}
          >
            LOTES ({savedBatches.length})
          </button>
        </div>

        {mode === "cultivars" ? (
          <div className="flex-1 overflow-y-auto retro-scrollbar divide-y divide-dotted divide-lcd-dark/30">
            {cultivars.map((item, idx) => {
              const isSelected = idx === selectedIdx;
              const pal = SPRITE_COLORS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-full px-2.5 py-2 flex items-center gap-2 text-left transition-colors ${
                    isSelected
                      ? "bg-lcd-dark text-lcd-bg"
                      : "hover:bg-lcd-dark/10"
                  }`}
                >
                  <span className="font-pixel text-[8px] shrink-0">
                    {item.code}
                  </span>
                  <span className="font-retro text-lg leading-none truncate flex-1">
                    {item.name}
                  </span>
                  <span className="w-5 h-5 shrink-0">
                    <CoffeeSprite
                      cherryColor={pal?.cherry}
                      shadeColor={pal?.shade}
                      highlightColor={pal?.hl}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto retro-scrollbar p-2 space-y-2">
            {savedBatches.length === 0 ? (
              <p className="font-retro text-lg p-2 opacity-75">
                Nenhum lote salvo ainda. Escaneie uma amostra e salve aqui.
              </p>
            ) : (
              savedBatches.map((batch) => (
                <div
                  key={batch.id}
                  className="border-2 border-lcd-dark bg-lcd-surface/70 p-2 rounded-sm space-y-0.5"
                >
                  <div className="flex justify-between font-pixel text-[8px]">
                    <span>{batch.code}</span>
                    <span>{batch.qualityScore}/100</span>
                  </div>
                  <div className="font-retro text-lg leading-tight">
                    Predomina: {batch.dominantStage} ({batch.totalDetections} un.)
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Coluna direita: ficha da cultivar */}
      <div className="p-3 sm:p-4 flex flex-col gap-2.5 overflow-y-auto retro-scrollbar">
        <div className="flex items-center gap-2.5">
          <span className="bg-lcd-dark text-lcd-bg px-2 py-1 font-pixel text-[9px]">
            {current.code}
          </span>
          <h2 className="font-retro text-2xl sm:text-3xl leading-none truncate">
            {current.name}
          </h2>
        </div>

        <div className="flex gap-3 items-start">
          <div className="w-24 h-24 shrink-0 border-2 border-lcd-dark bg-lcd-surface p-2 flex flex-col items-center justify-between">
            <CoffeeSprite
              cherryColor={palette?.cherry}
              shadeColor={palette?.shade}
              highlightColor={palette?.hl}
              className="w-16 h-16"
            />
            <span className="font-pixel text-[7px] bg-lcd-mid text-lcd-bg px-1.5 py-0.5 w-full text-center">
              {current.rarity.toUpperCase()}
            </span>
          </div>

          <dl className="space-y-1 text-sm flex-1 min-w-0">
            <div>
              <dt className="font-retro text-base leading-none opacity-65">
                Espécie
              </dt>
              <dd className="font-retro text-xl leading-tight italic truncate">
                {current.scientific_name}
              </dd>
            </div>
            <div>
              <dt className="font-retro text-base leading-none opacity-65">
                Origem
              </dt>
              <dd className="font-retro text-xl leading-tight">
                {current.origin}
              </dd>
            </div>
            <div>
              <dt className="font-retro text-base leading-none opacity-65">
                Altitude · Cafeína
              </dt>
              <dd className="font-retro text-xl leading-tight">
                {current.altitude} · {current.caffeine}
              </dd>
            </div>
          </dl>
        </div>

        <div className="space-y-1 pt-1">
          <StatSegments
            label="Acidez"
            value={current.acidity}
            color="#E3A21A"
            displayText={`${current.acidity}/10`}
          />
          <StatSegments
            label="Corpo"
            value={current.body}
            color="#4A2E1B"
            displayText={`${current.body}/10`}
          />
          <StatSegments
            label="Doçura"
            value={current.sweetness}
            color="#9E1B32"
            displayText={`${current.sweetness}/10`}
          />
        </div>

        <p className="border-2 border-lcd-dark bg-white/40 p-2 font-retro text-lg leading-tight mt-auto">
          {current.notes}
        </p>
      </div>
    </div>
  );
}
