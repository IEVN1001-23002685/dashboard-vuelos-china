import { ref, onMounted } from 'vue'
import { getMexicoAirports, getChinaAirports } from '../api/client'
import type { Airport } from '../types'

export function useAirports() {
  const mexico = ref<Airport[]>([])
  const china = ref<Airport[]>([])
  const loading = ref(true)

  onMounted(async () => {
    try {
      const [mx, cn] = await Promise.all([getMexicoAirports(), getChinaAirports()])
      mexico.value = mx
      china.value = cn
    } finally {
      loading.value = false
    }
  })

  return { mexico, china, loading }
}
