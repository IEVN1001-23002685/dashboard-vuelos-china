<script setup lang="ts">
import type { TopRoute } from '../types'

defineProps<{
  routes: TopRoute[]
}>()

const emit = defineEmits<{
  load: []
  select: [routeId: number, origin: string, dest: string]
}>()
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4 md:p-6">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-semibold">Top rutas más baratas</h2>
      <button
        @click="emit('load')"
        class="text-sm text-blue-400 hover:text-blue-300 transition-colors"
      >
        Actualizar
      </button>
    </div>
    <div v-if="routes.length === 0" class="text-gray-500 text-center py-8">
      Explora primero para ver el ranking
    </div>
    <div v-else class="space-y-2">
      <div
        v-for="(route, i) in routes.slice(0, 10)"
        :key="`${route.origin}-${route.destination}`"
        @click="emit('select', route.route_id, route.origin, route.destination)"
        class="flex items-center justify-between bg-gray-800/50 hover:bg-gray-800 rounded-lg px-4 py-3 cursor-pointer transition-colors"
      >
        <div class="flex items-center gap-3">
          <span class="text-gray-500 font-mono w-6">#{{ i + 1 }}</span>
          <div>
            <span class="font-semibold">{{ route.origin }}</span>
            <span class="text-gray-500 mx-1">→</span>
            <span class="font-semibold">{{ route.destination }}</span>
          </div>
        </div>
        <div class="text-green-400 font-bold text-lg">${{ route.price.toLocaleString() }} MXN</div>
      </div>
    </div>
  </div>
</template>
