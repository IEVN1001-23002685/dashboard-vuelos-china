<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Filler,
} from 'chart.js'
import type { PriceSnapshot } from '../types'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler)

const props = defineProps<{
  history: PriceSnapshot[]
  origin: string
  dest: string
}>()

const chartData = computed(() => ({
  labels: props.history.map(s => new Date(s.scraped_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })),
  datasets: [
    {
      label: 'Precio',
      data: props.history.map(s => s.price),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true,
      tension: 0.3,
      pointRadius: 3,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx: any) => `$${ctx.parsed.y}`,
      },
    },
  },
  scales: {
    x: { ticks: { color: '#9ca3af', maxTicksLimit: 10 }, grid: { color: '#1f2937' } },
    y: { ticks: { color: '#9ca3af', callback: (v: any) => `$${v}` }, grid: { color: '#1f2937' } },
  },
}
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4 md:p-6">
    <h2 class="text-lg font-semibold mb-4">
      Historial de precios: {{ origin }} → {{ dest }}
    </h2>
    <div class="h-64">
      <Line v-if="history.length > 0" :data="chartData" :options="chartOptions" />
      <div v-else class="flex items-center justify-center h-full text-gray-500">
        Sin datos históricos aún
      </div>
    </div>
  </div>
</template>
