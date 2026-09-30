import axios from 'axios'

const http = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

export async function getMexicoAirports() {
  const { data } = await http.get('/airports/mexico')
  return data as { code: string; name: string; city: string; region: string | null }[]
}

export async function getChinaAirports() {
  const { data } = await http.get('/airports/china')
  return data as { code: string; name: string; city: string; region: string | null }[]
}

export async function exploreRoutes(month: string) {
  const { data } = await http.get('/explore', { params: { month } })
  return data as {
    month: string
    filteredByMonth: boolean
    results: { origin: string; destination: string; price: number | null; currency: string; flight_date: string }[]
  }
}

export async function getTopRoutes(limit = 20) {
  const { data } = await http.get('/top', { params: { limit } })
  return data as {
    limit: number
    results: { route_id: number; origin: string; destination: string; price: number; currency: string; scraped_at: string; flight_date: string }[]
  }
}

export async function getRouteHistory(routeId: number) {
  const { data } = await http.get(`/history/${routeId}`)
  return data as { route_id: number; snapshots: { scraped_at: string; price: number; currency: string }[] }
}

export async function getPrediction(routeId: number, days = 30) {
  const { data } = await http.get(`/predict/${routeId}`, { params: { days } })
  return data as {
    route_id: number
    origin: string
    destination: string
    days: number
    prediction: { ds: string; yhat: number; yhat_lower: number; yhat_upper: number }[]
    // true cuando la proyeccion no viene de Prophet sino del fallback aproximado.
    isMock: boolean
    mockReason?: string
  }
}

export async function getBestTime(origin: string) {
  const { data } = await http.get(`/predict/best-time/${origin}`)
  return data as {
    origin: string
    recommendation: string
    cheapest_route?: { destination: string; current_price: number }
    predicted_best_day?: string
    predicted_best_price?: number
    isMock?: boolean
    mockReason?: string
  }
}
