# Dashboard de Vuelos México → China

> Dashboard interactivo para encontrar los vuelos más baratos de 40 aeropuertos mexicanos a 27 ciudades chinas, con análisis histórico de precios, predicciones con Facebook Prophet y recomendaciones de compra.

[![GitHub issues](https://img.shields.io/github/issues/IEVN1001-23002685/dashboard-vuelos-china?style=flat-square)](https://github.com/IEVN1001-23002685/dashboard-vuelos-china/issues)
[![GitHub stars](https://img.shields.io/github/stars/IEVN1001-23002685/dashboard-vuelos-china?style=flat-square)](https://github.com/IEVN1001-23002685/dashboard-vuelos-china/stargazers)
[![GitHub license](https://img.shields.io/github/license/IEVN1001-23002685/dashboard-vuelos-china?style=flat-square)](https://github.com/IEVN1001-23002685/dashboard-vuelos-china/blob/main/LICENSE)
[![Vue.js](https://img.shields.io/badge/Vue-3-4fc08d?logo=vue.js)](https://vuejs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?logo=typescript)](https://www.typescriptlang.org/)

---

## Tabla de contenidos

- [Acerca del proyecto](#acerca-del-proyecto)
- [Características](#características)
- [Arquitectura](#arquitectura)
- [Tecnologías](#tecnologías)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos previos](#requisitos-previos)
- [Instalación](#instalación)
- [Uso](#uso)
- [API Endpoints](#api-endpoints)
- [Base de datos](#base-de-datos)
- [Variables de entorno](#variables-de-entorno)
- [Despliegue](#despliegue)
- [Componentes Frontend](#componentes-frontend)
- [Licencia](#licencia)

---

## Acerca del proyecto

Este dashboard permite explorar precios de vuelos entre **1,080 rutas posibles** (40 aeropuertos mexicanos × 27 aeropuertos chinos). Utiliza scraping de Google Flights para obtener datos en tiempo real y un motor de predicciones basado en Facebook Prophet para recomendar el mejor momento para comprar.

### Funcionalidades principales

- **Exploración de rutas** — Busca precios para todas las combinaciones origen-destino
- **Ranking de rutas más baratas** — Top 20 rutas con mejor precio
- **Histórico de precios** — Gráficas de tendencia por ruta
- **Predicción de precios** — Pronóstico a 30 días con bandas de confianza
- **Recomendación de compra** — "Comprar ahora" o "Esperar" basado en predicciones

---

## Arquitectura

```
dashboard-vuelos-china/
├── package.json          # Monorepo (npm workspaces)
├── frontend/             # Vue 3 + Vite + Tailwind CSS v4
├── backend/              # Express + TypeScript + SQLite
├── data/                 # Base de datos SQLite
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
- **Scheduler:** node-cron (scraping diario a las 3 AM UTC)
- **Predictor:** Python Prophet (con fallback mock)

---

## Tecnologías

| Capa | Tecnología | Versión | Propósito |
|------|------------|---------|-----------|
| Frontend | Vue.js | ^3.4.0 | UI framework |
| Frontend | Vite | ^8.2.2 | Build tool |
| Frontend | Tailwind CSS | ^4.3.3 | Estilos |
| Frontend | Chart.js | ^4.4.0 | Visualización de datos |
| Backend | Express | ^4.21.0 | Framework web |
| Backend | sql.js | ^1.11.0 | SQLite en JavaScript |
| Backend | google-flights-ts | ^1.0.0 | Scraping de Google Flights |
| Backend | node-cron | ^4.6.0 | Scheduler de tareas |
| Predictor | Python Prophet | ≥1.1.6 | Predicción de series temporales |
| Predictor | pandas | ≥2.2.0 | Manipulación de datos |

---

## Estructura del proyecto

```
dashboard-vuelos-china/
├── package.json                    # Monorepo root (workspaces)
├── railway.json                    # Configuración Railway
├── .nvmrc                          # Node.js 20
├── data/
│   └── flights.db                  # Base de datos SQLite
├── frontend/
│   ├── vite.config.ts              # Proxy /api → :3001
│   └── src/
│       ├── App.vue                 # Componente raíz
│       ├── types.ts                # Interfaces TypeScript
│       ├── api/client.ts           # Cliente HTTP (Axios)
│       ├── composables/
│       │   ├── useAirports.ts      # Aeropuertos México/China
│       │   ├── useFlights.ts       # Rutas y exploración
│       │   └── usePredictions.ts   # Historial y predicciones
│       └── components/
│           ├── RouteSelector.vue   # Selector de mes
│           ├── AirportGrid.vue     # Grid interactivo de rutas
│           ├── TopRoutes.vue       # Sidebar top rutas baratas
│           ├── PriceChart.vue      # Gráfica histórico precios
│           ├── PredictionChart.vue # Gráfica predicción
│           └── BestTimeWidget.vue  # Recomendación compra/espera
├── backend/
│   └── src/
│       ├── index.ts                # Express app + rutas
│       ├── config.ts               # Variables de entorno
│       ├── discover-routes.ts      # Descubrimiento top 20 rutas
│       ├── db/
│       │   ├── schema.sql          # DDL: airports, routes, price_snapshots
│       │   ├── seed.ts             # Seeds 40 MX + 27 CN airports
│       │   └── airports-data.ts    # Datos hardcodeados de aeropuertos
│       ├── routes/
│       │   ├── airports.ts         # GET /api/airports/*
│       │   ├── flights.ts          # GET /api/explore, /api/top
│       │   ├── history.ts          # GET /api/history/:routeId
│       │   └── predict.ts          # GET /api/predict/*
│       └── services/
│           ├── google-flights.ts   # Fuente de datos Google Flights
│           ├── predictor.ts        # Predictor Python/mock
│           └── scheduler.ts        # Cron de scraping diario
└── predictor/
    ├── predict.py                  # Script Python Prophet
    └── requirements.txt
```

---

## Desarrollo con Docker

El `docker-compose.yml` levanta el backend (Express + Prophet) y el frontend (Vue + Vite) con recarga en caliente:

```bash
cp .env.example .env   # DATA_SOURCE=mock evita scraping real en desarrollo
docker compose up -d --build

# Frontend: http://localhost:5173
# API:      http://localhost:3000
docker compose logs -f backend frontend
docker compose down
```

La base SQLite (`data/flights.db`) y `node_modules` viven en volúmenes nombrados, por lo que sobreviven a `docker compose down`. La primera compilación instala Node y Prophet y puede tardar varios minutos.

---

## Requisitos previos

- Node.js ≥ 20
- npm ≥ 7
- Python 3.10+ (opcional, para predicciones con Prophet)

---

## Instalación

```bash
# Clonar el repositorio
git clone https://github.com/IEVN1001-23002685/dashboard-vuelos-china.git
cd dashboard-vuelos-china

# Instalar dependencias del monorepo
npm install
```

---

## Uso

### Desarrollo

```bash
# Levantar backend + frontend en paralelo
npm run dev

# Solo backend (puerto 3001)
npm run dev:backend

# Solo frontend (puerto 5173)
npm run dev:frontend
```

### Build

```bash
npm run build            # Ambos paquetes
npm run build:backend    # Solo backend
npm run build:frontend   # Solo frontend
```

### Producción

```bash
npm run start      # Backend en producción (node dist/index.js)
npm run preview    # Preview del frontend
```

---

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/airports/mexico` | Lista de aeropuertos mexicanos |
| `GET` | `/api/airports/china` | Lista de aeropuertos chinos |
| `GET` | `/api/explore?month=YYYY-MM` | Explorar precios por rutas |
| `GET` | `/api/top?limit=10` | Rutas más baratas |
| `GET` | `/api/history/:routeId` | Histórico de precios |
| `GET` | `/api/predict/:routeId` | Predicción de precios (30 días) |
| `GET` | `/api/predict/best-time/:origin` | Mejor momento para comprar |

---

## Base de datos

**SQLite** con 4 tablas principales:

| Tabla | Descripción |
|-------|-------------|
| `airports` | 40 aeropuertos mexicanos + 27 chinos |
| `routes` | 1,080 rutas (40 × 27 combinaciones) |
| `price_snapshots` | Historial de precios por ruta (scraping real) |
| `scrape_config` | Top 20 rutas configuradas para scraping diario |

Al iniciar, `seedDatabase()` crea airports y routes. El scheduler ejecuta un discovery automático para encontrar las 20 rutas más baratas y configura el scraping diario.

---

## Variables de entorno

| Variable | Default | Descripción |
|----------|---------|-------------|
| `PORT` | `3001` | Puerto del backend |
| `DB_PATH` | `data/flights.db` | Ruta de la base de datos SQLite |
| `DATA_SOURCE` | `google_flights` | Fuente de datos |
| `CRON_SCHEDULE` | `0 3 * * *` | Cron de scraping (3 AM UTC) |
| `CORS_ORIGIN` | `*` | Origen permitido |

---

## Despliegue

### Railway

El proyecto incluye `railway.json` para despliegue automático:

- **Build:** Instala dependencias y compila frontend
- **Deploy:** Ejecuta backend en puerto 3001
- **Health check:** `GET /api/health`
- **Cron:** Scraping diario a las 3 AM UTC

---

## Componentes Frontend

| Componente | Descripción |
|------------|-------------|
| `RouteSelector` | Selector de mes + botón explorar todas las rutas |
| `AirportGrid` | Grid interactivo de aeropuertos con precio mínimo a China |
| `TopRoutes` | Sidebar con ranking de rutas más baratas |
| `PriceChart` | Gráfica de histórico de precios (Chart.js) |
| `PredictionChart` | Predicción de precios futuros con bandas de confianza |
| `BestTimeWidget` | Recomendación: comprar ahora o esperar |

---

## Licencia

Distribuido bajo la licencia MIT. Consulta `LICENSE` para más información.

---

**Desarrollado por [Saul Greyna](https://github.com/saul-greyna)**
