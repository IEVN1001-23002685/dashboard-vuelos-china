import { ref } from 'vue'
import { getRouteHistory, getPrediction, getBestTime } from '../api/client'
import type { PriceSnapshot, PredictionPoint } from '../types'

export function usePredictions() {
  const history = ref<PriceSnapshot[]>([])
  const prediction = ref<PredictionPoint[]>([])
  const bestTime = ref<{ recommendation: string; cheapest_route?: { destination: string; current_price: number }; predicted_best_day?: string } | null>(null)
  const loading = ref(false)

  async function loadHistory(routeId: number) {
    loading.value = true
    try {
      const data = await getRouteHistory(routeId)
      history.value = data.snapshots
    } finally {
      loading.value = false
    }
  }

  async function loadPrediction(routeId: number, days = 30) {
    try {
      const data = await getPrediction(routeId, days)
      prediction.value = data.prediction
    } catch {
      prediction.value = []
    }
  }

  async function loadBestTime(origin: string) {
    try {
      bestTime.value = await getBestTime(origin)
    } catch {
      bestTime.value = null
    }
  }

  return { history, prediction, bestTime, loadHistory, loadPrediction, loadBestTime }
}
