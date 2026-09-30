import { ref } from 'vue'
import { getRouteHistory, getPrediction, getBestTime } from '../api/client'
import type { PriceSnapshot, PredictionPoint } from '../types'

export function usePredictions() {
  const history = ref<PriceSnapshot[]>([])
  const prediction = ref<PredictionPoint[]>([])
  const bestTime = ref<{ recommendation: string; cheapest_route?: { destination: string; current_price: number }; predicted_best_day?: string; isMock?: boolean; mockReason?: string } | null>(null)
  const loading = ref(false)
  // La proyeccion puede ser aproximada; hay que distinguirla de la de Prophet.
  const predictionIsMock = ref(false)
  const predictionMockReason = ref<string | undefined>(undefined)
  const bestTimeIsMock = ref(false)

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
      predictionIsMock.value = data.isMock
      predictionMockReason.value = data.mockReason
    } catch {
      prediction.value = []
      predictionIsMock.value = true
      predictionMockReason.value = 'No se pudo obtener la prediccion'
    }
  }

  async function loadBestTime(origin: string) {
    try {
      const data = await getBestTime(origin)
      bestTime.value = data
      bestTimeIsMock.value = Boolean(data.isMock)
    } catch {
      bestTime.value = null
      bestTimeIsMock.value = false
    }
  }

  return {
    history, prediction, bestTime,
    predictionIsMock, predictionMockReason, bestTimeIsMock,
    loadHistory, loadPrediction, loadBestTime,
  }
}
