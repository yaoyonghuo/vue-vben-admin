import { createApp, nextTick } from 'vue';

import { afterEach, describe, expect, it, vi } from 'vitest';

import AnalyticsTrends from './analytics-trends.vue';

const { renderEcharts } = vi.hoisted(() => ({
  renderEcharts: vi.fn<
    (options: unknown, clear?: boolean) => Promise<null>
  >().mockResolvedValue(null),
}));

vi.mock('@vben/plugins/echarts', async () => {
  const { defineComponent, h } = await import('vue');
  return {
    EchartsUI: defineComponent({
      setup: () => () => h('div', { 'data-testid': 'chart' }),
    }),
    useEcharts: () => ({ renderEcharts }),
  };
});

type ChartOptions = {
  series: Array<{
    areaStyle?: object;
    barMinHeight?: number;
    data: number[];
    itemStyle: { color: string };
    smooth?: boolean;
    type: string;
  }>;
  tooltip: { axisPointer: { lineStyle: { color: string; width: number } }; trigger: string };
  xAxis: { boundaryGap: boolean; data: string[]; min: number; max: number };
};

const expectedData = [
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

let cleanup: (() => void) | undefined;

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  renderEcharts.mockClear();
});

describe('流量趋势图表类型', () => {
  it('默认显示折线，并可多次往返切换且保留数据和配置', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const app = createApp(AnalyticsTrends);
    app.mount(container);
    cleanup = () => {
      app.unmount();
      container.remove();
    };
    await nextTick();

    const line = container.querySelector<HTMLButtonElement>('[data-testid="trend-line"]');
    const bar = container.querySelector<HTMLButtonElement>('[data-testid="trend-bar"]');
    const chart = container.querySelector('[data-testid="chart"]');
    expect(line).not.toBeNull();
    expect(bar).not.toBeNull();
    expect(chart).not.toBeNull();
    expect(line!.textContent).toContain('折线图');
    expect(bar!.textContent).toContain('柱状图');
    expect(chart!.contains(line!)).toBe(false);
    expect(chart!.contains(bar!)).toBe(false);

    const check = (type: 'bar' | 'line') => {
      const call = renderEcharts.mock.lastCall;
      expect(call).toBeDefined();
      expect(call![1]).toBe(true);
      const options = call![0] as ChartOptions;
      expect(options.series).toHaveLength(2);
      expect(options.series.map((series) => series.data)).toEqual(expectedData);
      expect(options.series.map((series) => series.data.length)).toEqual([20, 20]);
      expect(options.series.map((series) => series.itemStyle.color)).toEqual([
        '#5ab1ef',
        '#019680',
      ]);
      for (const series of options.series) {
        expect(series.type).toBe(type);
        if (type === 'line') {
          expect(series.areaStyle).toEqual({});
          expect(series.smooth).toBe(true);
          expect(series).not.toHaveProperty('barMinHeight');
        } else {
          expect(series).not.toHaveProperty('areaStyle');
          expect(series).not.toHaveProperty('smooth');
          expect(series.barMinHeight).toBe(2);
        }
      }
      expect(options.xAxis.boundaryGap).toBe(type === 'bar');
      expect(options.xAxis.min).toBe(0);
      expect(options.xAxis.max).toBe(19);
      expect(options.xAxis.data).toEqual(
        Array.from({ length: 18 }, (_, index) => `${index + 6}:00`),
      );
      expect(options.tooltip).toEqual({
        axisPointer: { lineStyle: { color: '#019680', width: 1 } },
        trigger: 'axis',
      });
      expect(line!.getAttribute('aria-pressed')).toBe(String(type === 'line'));
      expect(bar!.getAttribute('aria-pressed')).toBe(String(type === 'bar'));
      expect(line!.classList.contains('bg-primary')).toBe(type === 'line');
      expect(bar!.classList.contains('bg-primary')).toBe(type === 'bar');
    };

    expect(renderEcharts).toHaveBeenCalledTimes(1);
    check('line');
    for (let iteration = 0; iteration < 2; iteration++) {
      bar!.click();
      await nextTick();
      check('bar');
      line!.click();
      await nextTick();
      check('line');
    }
    expect(renderEcharts).toHaveBeenCalledTimes(5);
  });
});
