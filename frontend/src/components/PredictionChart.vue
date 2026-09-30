<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Filler,
} from 'chart.js'
import type { PredictionPoint } from '../types'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler)

const props = defineProps<{
  prediction: PredictionPoint[]
  isMock?: boolean
  mockReason?: string
}>()

const chartData = computed(() => ({
  labels: props.prediction.map(p => {
    const d = new Date(p.ds)
    return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
  }),
  datasets: [
    {
      label: 'Predicción',
      data: props.prediction.map(p => p.yhat),
      borderColor: '#22c55e',
      backgroundColor: 'rgba(34, 197, 94, 0.1)',
      fill: false,
      tension: 0.3,
      pointRadius: 2,
    },
    {
      label: 'Límite superior',
      data: props.prediction.map(p => p.yhat_upper),
      borderColor: '#22c55e',
      borderDash: [5, 5],
      backgroundColor: 'rgba(34, 197, 94, 0.05)',
      fill: '+2',
      pointRadius: 0,
    },
    {
      label: 'Límite inferior',
      data: props.prediction.map(p => p.yhat_lower),
      borderColor: '#22c55e',
      borderDash: [5, 5],
      backgroundColor: 'rgba(34, 197, 94, 0.05)',
      fill: false,
      pointRadius: 0,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#9ca3af', boxWidth: 10, padding: 8 } },
    tooltip: { callbacks: { label: (ctx: any) => `$${ctx.parsed.y}` } },
  },
  scales: {
    x: { ticks: { color: '#9ca3af', maxTicksLimit: 8 }, grid: { color: '#1f2937' } },
    y: { ticks: { color: '#9ca3af', callback: (v: any) => `$${v}` }, grid: { color: '#1f2937' } },
  },
}
</script>

<template>
  <div class="bg-gray-900 rounded-lg p-4 md:p-6">
    <h2 class="text-lg font-semibold mb-4">Predicción de precios</h2>
    <div
      v-if="isMock"
      class="mb-4 px-3 py-2 rounded-lg bg-amber-900/40 border border-amber-700 text-amber-200 text-sm"
    >
      <strong>Predicción aproximada.</strong>
      No se calculó con Prophet
      <template v-if="mockReason"> ({{ mockReason }})</template>.
      No la tomes como una previsión fiable.
    </div>
    <div class="h-64">
      <Line v-if="prediction.length > 0" :data="chartData" :options="chartOptions" />
      <div v-else class="flex items-center justify-center h-full text-gray-500">
        Sin datos suficientes para predecir
      </div>
    </div>
  </div>
</template>
