<script setup lang="ts">
defineProps<{
  bestTime: {
    recommendation: string
    cheapest_route?: { destination: string; current_price: number }
    predicted_best_day?: string
    predicted_best_price?: number
    isMock?: boolean
    mockReason?: string
  }
}>()
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4 md:p-6">
    <h2 class="text-lg font-semibold mb-4">Mejor momento para comprar</h2>
    <div
      v-if="bestTime.isMock"
      class="mb-4 px-3 py-2 rounded-lg bg-amber-900/40 border border-amber-700 text-amber-200 text-sm"
    >
      <strong>Estimación aproximada.</strong>
      <template v-if="bestTime.mockReason"> {{ bestTime.mockReason }}.</template>
      La fecha recomendada no proviene de un modelo entrenado.
    </div>
    <div v-if="bestTime.cheapest_route" class="space-y-3">
      <div class="flex justify-between items-center">
        <span class="text-gray-400">Ruta más barata</span>
        <span class="font-bold">{{ bestTime.cheapest_route.destination }}</span>
      </div>
      <div class="flex justify-between items-center">
        <span class="text-gray-400">Precio actual</span>
        <span class="font-bold text-green-400 text-lg">${{ bestTime.cheapest_route.current_price }}</span>
      </div>
      <div v-if="bestTime.predicted_best_day" class="flex justify-between items-center">
        <span class="text-gray-400">Mejor día (predicción)</span>
        <span class="font-bold text-blue-400">{{ bestTime.predicted_best_day }}</span>
      </div>
      <div v-if="bestTime.predicted_best_price" class="flex justify-between items-center">
        <span class="text-gray-400">Mejor precio estimado</span>
        <span class="font-bold">${{ bestTime.predicted_best_price }}</span>
      </div>
      <div class="mt-4 p-3 bg-gray-800 rounded-lg text-sm">
        {{ bestTime.recommendation }}
      </div>
    </div>
    <div v-else class="text-gray-500">
      {{ bestTime.recommendation || 'No hay datos suficientes' }}
    </div>
  </div>
</template>
