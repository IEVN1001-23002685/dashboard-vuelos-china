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
- **Build:** Vite 8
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

### Fuente de datos

| Fuente | Paquete | Estado |
|---|---|---|
| Google Flights | `google-flights-ts` | Activa (HTTP directo, sin API key) |

## Inicio rápido

### Requisitos

- Node.js >= 20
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

**SQLite** con 4 tablas principales:

- `airports` — 40 aeropuertos mexicanos + 27 chinos
- `routes` — 1,080 rutas (40 × 27 combinaciones)
- `price_snapshots` — Historial de precios por ruta (scraping real de Google Flights)
- `scrape_config` — Top 20 rutas más baratas seleccionadas por discovery automático

Al iniciar, se ejecuta `seedDatabase()` que crea airports y routes. El scheduler ejecuta un discovery automático para encontrar las 20 rutas más baratas y configura el scraping diario.

## Despliegue

### Railway

El proyecto incluye `railway.json` para despliegue automático:

```bash
# Build: instala dependencias y compila frontend
# Deploy: ejecuta el backend en puerto 3001
# Health check: GET /api/health
# Cron: scraping diario a las 3 AM UTC
```

### Variables de entorno (backend)

| Variable | Default | Descripción |
|---|---|---|
| `PORT` | `3001` | Puerto del backend |
| `DATA_SOURCE` | `google_flights` | Fuente de datos |
| `CRON_SCHEDULE` | `0 3 * * *` | Cron de scraping (3 AM UTC) |
| `CORS_ORIGIN` | `*` | Origen permitido |

## Componentes Frontend

| Componente | Descripción |
|---|---|
| `RouteSelector` | Selector de mes + botón explorar |
| `AirportGrid` | Grid interactivo de rutas con precios |
| `TopRoutes` | Sidebar con las rutas más baratas |
| `PriceChart` | Gráfica de histórico de precios |
| `PredictionChart` | Predicción de precios futuros |
| `BestTimeWidget` | Recomendación: comprar ahora o esperar |

## Licencia

MIT
