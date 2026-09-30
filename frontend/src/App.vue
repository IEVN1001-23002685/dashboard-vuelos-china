<script setup lang="ts">
import AirportGrid from './components/AirportGrid.vue'
import RouteSelector from './components/RouteSelector.vue'
import TopRoutes from './components/TopRoutes.vue'
import PriceChart from './components/PriceChart.vue'
import PredictionChart from './components/PredictionChart.vue'
import BestTimeWidget from './components/BestTimeWidget.vue'
import { useAirports } from './composables/useAirports'
import { useFlights } from './composables/useFlights'
import { usePredictions } from './composables/usePredictions'
import { ref, onMounted } from 'vue'

const { mexico, china, loading: airportsLoading } = useAirports()
const { exploreResults, topRoutes, explore, loadTop } = useFlights()
const {
  history, prediction, bestTime,
  predictionIsMock, predictionMockReason,
  loadHistory, loadPrediction, loadBestTime,
} = usePredictions()

const selectedOrigin = ref('')
const selectedDest = ref('')
const selectedRouteId = ref<number | null>(null)

async function onRouteSelect(origin: string, dest: string) {
  selectedOrigin.value = origin
  selectedDest.value = dest
  selectedRouteId.value = null
  loadBestTime(origin)
}

function onChartRoute(routeId: number, origin: string, dest: string) {
  selectedOrigin.value = origin
  selectedDest.value = dest
  selectedRouteId.value = routeId
  loadHistory(routeId)
  loadPrediction(routeId)
}

onMounted(() => {
  const currentMonth = new Date().toISOString().slice(0, 7)
  explore(currentMonth)
  loadTop()
})
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-gray-100 p-4 md:p-6">
    <header class="mb-8">
      <h1 class="text-3xl font-bold text-white">Vuelos México → China</h1>
      <p class="text-gray-400 mt-1">Encuentra el aeropuerto más barato para llegar a China</p>
    </header>

    <RouteSelector
      :loading="airportsLoading"
      @select="onRouteSelect"
      @explore="explore"
    />

    <div class="grid grid-cols-1 xl:grid-cols-3 gap-6 mt-6">
      <AirportGrid
        class="xl:col-span-2"
        :explore-results="exploreResults"
        :selected="selectedOrigin"
        @select="onRouteSelect"
      />
      <TopRoutes
        :routes="topRoutes"
        @load="loadTop"
        @select="onChartRoute"
      />
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
      <PriceChart
        v-if="selectedRouteId"
        :history="history"
        :origin="selectedOrigin"
        :dest="selectedDest"
      />
      <div v-else class="bg-gray-900 rounded-lg p-6 flex items-center justify-center text-gray-500">
        Selecciona una ruta del Top para ver su histórico
      </div>
      <div>
        <PredictionChart
          v-if="selectedRouteId && prediction.length > 0"
          :prediction="prediction"
          :is-mock="predictionIsMock"
          :mock-reason="predictionMockReason"
        />
        <BestTimeWidget
          v-if="bestTime"
          :best-time="bestTime"
          class="mt-4"
        />
      </div>
    </div>
  </div>
</template>
