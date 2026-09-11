<script setup lang="ts">
import { computed } from 'vue'
import type { ExploreResult } from '../types'

const props = defineProps<{
  exploreResults: ExploreResult[]
  selected: string
}>()

const emit = defineEmits<{
  select: [origin: string, dest: string]
}>()

const byOrigin = computed(() => {
  const map = new Map<string, { origin: string; best: ExploreResult | null }>()
  for (const r of props.exploreResults) {
    if (!r.price) continue
    const existing = map.get(r.origin)
    if (!existing || r.price < (existing.best?.price ?? Infinity)) {
      map.set(r.origin, { origin: r.origin, best: r })
    }
  }
  return Array.from(map.values()).sort((a, b) => (a.best?.price ?? Infinity) - (b.best?.price ?? Infinity))
})

const minPrice = computed(() => {
  for (const item of byOrigin.value) {
    if (item.best?.price) return item.best.price
  }
  return 0
})
  const priceColor = (price: number, min: number) => {
  if (!min) return 'text-gray-400'
  const ratio = price / min
  if (ratio < 1.1) return 'text-green-400'
  if (ratio < 1.3) return 'text-yellow-400'
  return 'text-red-400'
}
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4 md:p-6">
    <h2 class="text-lg font-semibold mb-4">
      Precio mínimo a China desde cada aeropuerto
      <span class="text-sm text-gray-500 font-normal">(selecciona uno para ver detalles)</span>
    </h2>
    <div v-if="byOrigin.length === 0" class="text-gray-500 text-center py-8">
      Presiona "Explorar todas las rutas" para cargar datos
    </div>
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
      <button
        v-for="item in byOrigin"
        :key="item.origin"
        @click="item.best && emit('select', item.origin, item.best.destination)"
        :class="[
          'border rounded-lg p-3 text-left transition-colors',
          selected === item.origin
            ? 'border-blue-500 bg-blue-900/30'
            : 'border-gray-800 hover:border-gray-600 bg-gray-800/50'
        ]"
      >
        <div class="text-sm font-bold">{{ item.origin }}</div>
        <div class="text-xs text-gray-400 truncate">{{ item.best?.destination || '—' }}</div>
        <div
          v-if="item.best && item.best.price != null"
          :class="['text-lg font-bold mt-1', priceColor(item.best.price!, minPrice)]"
        >
          ${{ item.best.price!.toLocaleString() }} MXN
        </div>
        <div v-else class="text-gray-600 mt-1">Sin datos</div>
      </button>
    </div>
  </div>
</template>
