<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { onMounted, ref } from 'vue';

import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);
const chartType = ref<'bar' | 'line'>('line');

const seriesData = [
  [
    111, 2000, 6000, 16_000, 33_333, 55_555, 64_000, 33_333, 18_000,
    36_000, 70_000, 42_444, 23_222, 13_000, 8000, 4000, 1200, 333, 222,
    111,
  ],
  [
    33, 66, 88, 333, 3333, 6200, 20_000, 3000, 1200, 13_000, 22_000,
    11_000, 2221, 1201, 390, 198, 60, 30, 22, 11,
  ],
];
const labels = Array.from({ length: 18 }).map(
  (_item, index) => `${index + 6}:00`,
);

function renderChart() {
  const isLine = chartType.value === 'line';
  void renderEcharts(
    {
      grid: {
        bottom: 0,
        containLabel: true,
        left: '1%',
        right: '1%',
        top: '2 %',
      },
      series: seriesData.map((data, index) => ({
        data,
        itemStyle: {
          color: index === 0 ? '#5ab1ef' : '#019680',
        },
        ...(isLine
          ? { areaStyle: {}, smooth: true, type: 'line' as const }
          : { barMinHeight: 2, type: 'bar' as const }),
      })),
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
        data: labels,
        min: 0,
        max: seriesData[0]!.length - 1,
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
    },
    true,
  );
}

function selectChartType(type: 'bar' | 'line') {
  if (chartType.value === type) return;
  chartType.value = type;
  renderChart();
}

onMounted(renderChart);
</script>

<template>
  <div>
    <div class="mb-2 flex flex-wrap gap-2" role="group" aria-label="图表类型">
      <button
        type="button"
        data-testid="trend-line"
        class="rounded border px-3 py-1"
        :class="chartType === 'line' ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background text-foreground'"
        :aria-pressed="chartType === 'line'"
        @click="selectChartType('line')"
      >
        折线图
      </button>
      <button
        type="button"
        data-testid="trend-bar"
        class="rounded border px-3 py-1"
        :class="chartType === 'bar' ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background text-foreground'"
        :aria-pressed="chartType === 'bar'"
        @click="selectChartType('bar')"
      >
        柱状图
      </button>
    </div>
    <EchartsUI ref="chartRef" />
  </div>
</template>
