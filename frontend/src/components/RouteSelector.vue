<script setup lang="ts">
import type { Airport } from '../types'

defineProps<{
  mexicoAirports: Airport[]
  chinaAirports: Airport[]
  loading: boolean
}>()

const emit = defineEmits<{
  select: [origin: string, dest: string]
  explore: [month: string]
}>()
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4 md:p-6">
    <h2 class="text-lg font-semibold mb-4">Buscar rutas</h2>
    <div class="flex flex-wrap gap-4 items-end">
      <div>
        <label class="block text-sm text-gray-400 mb-1">Mes</label>
        <input
          type="month"
          :value="new Date().toISOString().slice(0, 7)"
          @change="(e) => emit('explore', (e.target as HTMLInputElement).value)"
          class="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
        />
      </div>
      <button
        @click="emit('explore', new Date().toISOString().slice(0, 7))"
        class="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded font-medium transition-colors"
      >
        Explorar todas las rutas
      </button>
    </div>
    <p v-if="loading" class="text-gray-500 mt-2">Cargando aeropuertos...</p>
  </div>
</template>
