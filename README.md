# Dashboard de Vuelos desde México → China

Dashboard interactivo para encontrar los vuelos más baratos de aeropuertos mexicanos a ciudades chinas, con análisis histórico de precios, predicciones y recomendaciones de compra.

## Arquitectura

```
dashboard-vuelos-china/
├── package.json          # Configuración monorepo (workspaces)
├── frontend/             # Vue 3 + Vite + Tailwind CSS v4
├── backend/              # Express + TypeScript + SQLite
├── data/                 # Almacenamiento de la base de datos
└── railway.json          # Configuración de despliegue
```

### Frontend

- **Framework:** Vue 3 (Composition API + `<script setup>`)
- **Build:** Vite 5
- **Estilos:** Tailwind CSS v4
- **Gráficas:** Chart.js + vue-chartjs
- **HTTP Client:** Axios
- **Puerto:** 5173 (dev) — proxy `/api` al backend

### Backend

- **Runtime:** Node.js + Express + TypeScript
- **Base de datos:** SQLite (sql.js)
- **Scheduler:** node-cron (scraping diario)
- **Predictor:** Python Prophet (con fallback mock)
- **Puerto:** 3001

### Fuentes de datos

| Fuente | Paquete | Estado |
|---|---|---|
| Google Flights | `google-flights-ts` | Configurable vía `.env` |
| Sky Scrapper | RapidAPI | Configurable vía `.env` |
| SerpAPI | Google Flights engine | Configurable vía `.env` |
| Mock (fallback) | — | Disponible sin API key |

## Inicio rápido

### Requisitos

- Node.js >= 18
- npm >= 7
- Python 3.10+ (opcional, para predicciones con Prophet)

### Instalación

```bash
# Clonar el repositorio
git clone <url-del-repositorio>
cd dashboard-vuelos-china

# Instalar dependencias del monorepo
npm install
```

### Desarrollo

```bash
# Levantar backend + frontend en paralelo
npm run dev

# Solo backend
npm run dev:backend

# Solo frontend
npm run dev:frontend
```

### Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Levanta backend + frontend en paralelo |
| `npm run dev:backend` | Solo el backend (puerto 3001) |
| `npm run dev:frontend` | Solo el frontend (puerto 5173) |
| `npm run build` | Construye ambos paquetes |
| `npm run build:backend` | Solo backend |
| `npm run build:frontend` | Solo frontend |
| `npm run start` | Ejecuta backend en producción |
| `npm run preview` | Vista previa del frontend |
| `npm run db:init` | Inicializa la base de datos |

## API Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/airports/mexico` | Lista de aeropuertos mexicanos |
| `GET` | `/api/airports/china` | Lista de aeropuertos chinos |
| `GET` | `/api/explore?month=YYYY-MM` | Explorar precios por rutas |
| `GET` | `/api/top?limit=10` | Rutas más baratas |
| `GET` | `/api/history/:routeId` | Histórico de precios |
| `GET` | `/api/predict/:routeId` | Predicción de precios |
| `GET` | `/api/predict/best-time/:origin` | Mejor momento para comprar |

## Base de datos

**SQLite** con 3 tablas principales:

- `airports` — 40 aeropuertos mexicanos + 27 chinos
- `routes` — 1,080 rutas (40 × 27 combinaciones)
- `price_snapshots` — Historial de precios por ruta

Al iniciar, se ejecuta `seedDatabase()` que crea la estructura y datos iniciales si la base no existe.

## Despliegue

### Railway

El proyecto incluye `railway.json` para despliegue automático:

```bash
# Build: instala dependencias y compila frontend
# Deploy: ejecuta el backend en puerto 3001
# Health check: GET /api/health
```

### Variables de entorno (backend)

Crear `backend/.env`:

```env
PORT=3001
CORS_ORIGIN=http://localhost:5173
DATA_SOURCE=google_flights

# Opcionales (según fuente de datos elegida)
GOOGLE_FLIGHTS_API_KEY=
SKY_SCRAPPER_API_KEY=
SERPAPI_KEY=
```

## Componentes Frontend

| Componente | Descripción |
|---|---|
| `RouteSelector` | Selector de origen/destino + mes de búsqueda |
| `AirportGrid` | Grid interactivo de rutas con precios |
| `TopRoutes` | Sidebar con las rutas más baratas |
| `PriceChart` | Gráfica de histórico de precios |
| `PredictionChart` | Predicción de precios futuros |
| `BestTimeWidget` | Recomendación: comprar ahora o esperar |

## Licencia

MIT
