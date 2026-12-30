<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onBeforeUnmount, onMounted, ref } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);
const chartType = ref<'bar' | 'line'>('line');
let rendering = false;
let unmounted = false;

const seriesData = [
  {
    data: [
      111, 2000, 6000, 16_000, 33_333, 55_555, 64_000, 33_333, 18_000,
      36_000, 70_000, 42_444, 23_222, 13_000, 8000, 4000, 1200, 333, 222,
      111,
    ],
    itemStyle: { color: '#5ab1ef' },
  },
  {
    data: [
      33, 66, 88, 333, 3333, 6200, 20_000, 3000, 1200, 13_000, 22_000,
      11_000, 2221, 1201, 390, 198, 60, 30, 22, 11,
    ],
    itemStyle: { color: '#019680' },
  },
];

async function renderChart() {
  if (rendering || unmounted) return;
  rendering = true;
  try {
    let drawnType: 'bar' | 'line';
    do {
      drawnType = chartType.value;
      const isLine = drawnType === 'line';
      await renderEcharts({
        grid: {
          bottom: 0,
          containLabel: true,
          left: '1%',
          right: '1%',
          top: '2 %',
        },
        series: seriesData.map((series) =>
          isLine
            ? { ...series, areaStyle: {}, smooth: true, type: 'line' as const }
            : { ...series, barMinHeight: 2, type: 'bar' as const },
        ),
        tooltip: {
          axisPointer: {
            lineStyle: {
              color: '#019680',
              width: 1,
            },
          },
          trigger: 'axis',
        },
        xAxis: {
          axisTick: {
            show: false,
          },
          boundaryGap: !isLine,
          data: Array.from({ length: 18 }).map((_item, index) => `${index + 6}:00`),
          max: seriesData[0]!.data.length - 1,
          min: 0,
          splitLine: {
            lineStyle: {
              type: 'solid',
              width: 1,
            },
            show: true,
          },
          type: 'category',
        },
        yAxis: [
          {
            axisTick: {
              show: false,
            },
            max: 80_000,
            splitArea: {
              show: true,
            },
            splitNumber: 4,
            type: 'value',
          },
        ],
      }, true);
    } while (!unmounted && chartType.value !== drawnType);
  } finally {
    rendering = false;
  }
}

function selectChartType(type: 'bar' | 'line') {
  if (chartType.value !== type) {
    chartType.value = type;
    void renderChart();
  }
}

onMounted(() => void renderChart());
onBeforeUnmount(() => {
  unmounted = true;
});
</script>

<template>
  <div>
    <div class="mb-2 flex flex-wrap gap-2" role="group" aria-label="流量趋势图表类型">
      <button
        type="button"
        data-testid="trend-line"
        :aria-pressed="chartType === 'line'"
        class="rounded border px-3 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        :class="chartType === 'line' ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-400 dark:bg-blue-400 dark:text-gray-950' : 'border-gray-500 bg-white text-gray-900 dark:border-gray-400 dark:bg-gray-900 dark:text-white'"
        @click="selectChartType('line')"
      >
        折线图
      </button>
      <button
        type="button"
        data-testid="trend-bar"
        :aria-pressed="chartType === 'bar'"
        class="rounded border px-3 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        :class="chartType === 'bar' ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-400 dark:bg-blue-400 dark:text-gray-950' : 'border-gray-500 bg-white text-gray-900 dark:border-gray-400 dark:bg-gray-900 dark:text-white'"
        @click="selectChartType('bar')"
      >
        柱状图
      </button>
    </div>
    <EchartsUI ref="chartRef" />
  </div>
</template>
