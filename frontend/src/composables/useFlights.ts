import { ref } from 'vue'
import { exploreRoutes, getTopRoutes } from '../api/client'
import type { ExploreResult, TopRoute } from '../types'

export function useFlights() {
  const exploreResults = ref<ExploreResult[]>([])
  const topRoutes = ref<TopRoute[]>([])
  const loading = ref(false)

  async function explore(month: string) {
    loading.value = true
    try {
      const data = await exploreRoutes(month)
      exploreResults.value = data.results
    } finally {
      loading.value = false
    }
  }

  async function loadTop(limit = 20) {
    loading.value = true
    try {
      topRoutes.value = await getTopRoutes(limit)
    } finally {
      loading.value = false
    }
  }

  return { exploreResults, topRoutes, explore, loadTop }
}
