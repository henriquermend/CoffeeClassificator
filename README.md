# CoffeeDex

Plataforma de visão computacional e catálogo para análise de maturação de frutos de café com YOLO, evoluída a partir de projeto de Iniciação Científica.

**[Acessar CoffeeDex Web]()**

> **Aplicativo Mobile (`/app`):** a versão mobile em Flutter está passando por atualização para integração com o novo modelo e será publicada em breve.

## Navegação

- [Visão geral e pipeline](#visão-geral-e-pipeline)
- [Classes e avaliação do lote](#classes-e-avaliação-do-lote)
- [Tecnologias](#tecnologias)
- [Instalação e execução](#instalação-e-execução)
- [Arquitetura e API](#arquitetura-e-api)
- [Testes](#testes)
- [Continuous Integration](#continuous-integration)
- [Estrutura do projeto](#estrutura-do-projeto)

## Visão geral e pipeline

A CoffeeDex reúne um scanner de lotes por visão computacional e um catálogo interativo de cultivares em interface web responsiva. O usuário envia uma foto ou captura um frame pela webcam do navegador; a API executa o modelo YOLO (`yolo26n.pt`, treinado sobre 3 datasets unificados com `mAP@50: 0.7878`), retorna as *bounding boxes* normalizadas e calcula a distribuição de maturação e a recomendação de colheita.

```text
imagem (upload ou webcam)
  -> FastAPI (/api/v1/scan)
  -> Ultralytics YOLO (yolo26n.pt, 6 classes)
  -> extração de bounding boxes normalizadas (0..1)
  -> resumo de maturação + nota de qualidade (0-100) + recomendação
  -> registro em telemetria (latência, confiança média e drift)
```

Na aba **Configurações**, é possível acompanhar as métricas do servidor e enviar um modelo `.pt` customizado (`POST /api/v1/models/upload`) para troca dinâmica em memória.

## Classes e avaliação do lote

O modelo ativo (`app/assets/yolo26n.pt`) detecta 6 estágios dos frutos de café:

| Classe no modelo | Exibição | Peso na nota |
| --- | --- | --- |
| `ripe` | Cereja | 1.00 |
| `overripe` | Passa | 0.72 |
| `semi_ripe` | Semi-maduro | 0.60 |
| `dry` | Seco | 0.35 |
| `unripe` | Verde | 0.25 |
| `diseased` | Doente | 0.00 |

A nota estimada (0 a 100) pondera a proporção de cada estágio detectado no lote. Quando há incidência de frutos `Doente` igual ou superior a 15%, a API emite alerta fitossanitário na recomendação.

## Tecnologias

- **Frontend Web (`/web`):** Next.js 15, React 19, TypeScript, Tailwind CSS e Lucide Icons
- **Backend ML API (`/ml-api`):** Python, FastAPI, Uvicorn, Ultralytics YOLO (`yolo26n.pt`), Pillow, Pydantic e MLflow (opcional)
- **App Mobile (`/app`):** Flutter (legado preservado, em atualização)
- **Testes e CI:** Pytest, FastAPI TestClient (`httpx`), TypeScript (`tsc`) e GitHub Actions

## Instalação e execução

Requisitos: Python 3.12+ e Node.js 22+.

### 1. Backend (`/ml-api`)

```powershell
cd ml-api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn src.main:app --reload --port 8000
```

A documentação interativa (Swagger) fica disponível em `http://127.0.0.1:8000/docs`.

### 2. Frontend Web (`/web`)

Em outro terminal:

```powershell
cd web
npm install
npm run dev
```

Abra `http://localhost:3000`. Por padrão, o frontend consome a API em `http://localhost:8000` (configurável via `NEXT_PUBLIC_ML_API_URL`).

## Arquitetura e API

| Método e rota | Responsabilidade |
| --- | --- |
| `GET /health` | Saúde da API, caminho e versão do modelo ativo (`yolo26n.pt`) |
| `POST /api/v1/scan` | Recebe imagem (`multipart/form-data`), retorna detecções, resumo e latência |
| `GET /api/v1/cultivars` | Lista cultivares da CoffeeDex com filtro opcional (`?q=` e `?rarity=`) |
| `GET /api/v1/cultivars/{id}` | Detalhes de uma cultivar específica |
| `GET /api/v1/telemetry` | Total de varreduras, latência (`last`, `avg`, `p95`), confiança e PSI de drift |
| `POST /api/v1/models/upload` | Carrega e ativa dinamicamente um novo arquivo `.pt` em memória |

## Testes

### Backend (`/ml-api`)

```powershell
pip install -r ml-api/requirements-dev.txt
python -m pytest ml-api/tests -v
```

Os testes cobrem decodificação das 6 classes, cálculo de nota e alerta fitossanitário, inferência com `yolo26n.pt`, catálogo de cultivares e contratos dos endpoints HTTP.

### Frontend (`/web`)

```powershell
cd web
npx tsc --noEmit
npm run build
```

## Continuous Integration

O workflow `.github/workflows/ci.yml` executa automaticamente em `push` (`main` e `feat/**`) e `pull_request` (`main`):

- **`ml-api-ci` (Python 3.12):** instala `ml-api/requirements-dev.txt` e executa `pytest tests -v`.
- **`web-ci` (Node 22):** executa `npm ci`, `npx tsc --noEmit` e `npm run build` em `web/`.

## Estrutura do projeto

```text
agrograin-ai/
├── .github/workflows/
│   └── ci.yml                  # Esteira de CI (ml-api + web)
├── app/                        # Aplicativo Flutter (em atualização)
│   ├── assets/
│   │   ├── yolo26n.pt          # Modelo YOLO ativo (6 classes)
│   │   └── best_float32.tflite # Modelo legado TFLite
│   └── lib/
├── ml-api/                     # API de inferência, catálogo e telemetria
│   ├── models/                 # Modelos customizados enviados em runtime
│   ├── src/
│   │   ├── data/cultivars.py
│   │   ├── services/
│   │   │   ├── coffee_catalog.py
│   │   │   ├── inference.py
│   │   │   └── telemetry.py
│   │   ├── config.py
│   │   ├── main.py
│   │   └── schemas.py
│   ├── tests/
│   ├── requirements.txt
│   └── requirements-dev.txt
├── web/                        # Interface Web CoffeeDex (Next.js)
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── services/api.ts
│   │   └── types/coffeedex.ts
│   └── package.json
└── README.md
```
