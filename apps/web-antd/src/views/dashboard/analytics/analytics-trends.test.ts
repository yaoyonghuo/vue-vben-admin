import { createApp, defineComponent, h, nextTick } from 'vue';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AnalyticsTrends from './analytics-trends.vue';

const mocks = vi.hoisted(() => ({
  renderEcharts: vi.fn((_options: unknown, _clear?: boolean): Promise<null> => Promise.resolve(null)),
}));

vi.mock('@vben/plugins/echarts', () => ({
  EchartsUI: defineComponent({
    render: () => h('div', { 'data-testid': 'chart' }),
  }),
  useEcharts: () => ({ renderEcharts: mocks.renderEcharts }),
}));

type ChartOptions = {
  series: Array<{
    areaStyle?: object;
    barMinHeight?: number;
    data: number[];
    itemStyle: { color: string };
    smooth?: boolean;
    stack?: string;
    type: string;
  }>;
  tooltip: {
    axisPointer: { lineStyle: { color: string; width: number } };
    trigger: string;
  };
  xAxis: { boundaryGap: boolean; data: string[]; max: number; min: number };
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

let unmount: (() => void) | undefined;

beforeEach(() => {
  mocks.renderEcharts.mockReset();
  mocks.renderEcharts.mockResolvedValue(null);
});

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

function mountChart() {
  const container = document.createElement('div');
  document.body.append(container);
  const app = createApp(AnalyticsTrends);
  app.mount(container);
  unmount = () => {
    app.unmount();
    container.remove();
  };
  return {
    container,
    lineButton: container.querySelector<HTMLButtonElement>('[data-testid="trend-line"]')!,
    barButton: container.querySelector<HTMLButtonElement>('[data-testid="trend-bar"]')!,
  };
}

function checkButtons(lineButton: HTMLButtonElement, barButton: HTMLButtonElement, type: 'bar' | 'line') {
  expect(lineButton.getAttribute('aria-pressed')).toBe(String(type === 'line'));
  expect(barButton.getAttribute('aria-pressed')).toBe(String(type === 'bar'));
}

describe('流量趋势图表类型', () => {
  it('默认显示折线图，并可两次往返切换而保留数据和配置', async () => {
    const { container, lineButton, barButton } = mountChart();
    await nextTick();

    const chart = container.querySelector('[data-testid="chart"]');
    expect(lineButton).not.toBeNull();
    expect(barButton).not.toBeNull();
    expect(chart).not.toBeNull();
    expect(lineButton.textContent).toContain('折线图');
    expect(barButton.textContent).toContain('柱状图');
    expect(chart!.contains(lineButton)).toBe(false);
    expect(chart!.contains(barButton)).toBe(false);

    function checkRender(type: 'bar' | 'line', callCount: number) {
      expect(mocks.renderEcharts).toHaveBeenCalledTimes(callCount);
      const call = mocks.renderEcharts.mock.calls[callCount - 1]!;
      expect(call[1]).toBe(true);
      const options = call[0] as ChartOptions;
      expect(options.xAxis).toMatchObject({
        boundaryGap: type === 'bar',
        data: Array.from({ length: 18 }, (_item, index) => `${index + 6}:00`),
        max: 19,
        min: 0,
      });
      expect(options.tooltip).toEqual({
        axisPointer: { lineStyle: { color: '#019680', width: 1 } },
        trigger: 'axis',
      });
      expect(options.series).toHaveLength(2);
      for (const [index, series] of options.series.entries()) {
        expect(series.type).toBe(type);
        expect(series.data).toEqual(expectedData[index]);
        expect(series.itemStyle.color).toBe(['#5ab1ef', '#019680'][index]);
        expect(series.stack).toBeUndefined();
        if (type === 'line') {
          expect(series.areaStyle).toEqual({});
          expect(series.smooth).toBe(true);
          expect(series.barMinHeight).toBeUndefined();
        } else {
          expect(series.barMinHeight).toBe(2);
          expect(series.areaStyle).toBeUndefined();
          expect(series.smooth).toBeUndefined();
        }
      }
      checkButtons(lineButton, barButton, type);
    }

    checkRender('line', 1);
    for (let iteration = 0; iteration < 2; iteration++) {
      barButton.click();
      await nextTick();
      checkRender('bar', iteration * 2 + 2);
      lineButton.click();
      await nextTick();
      checkRender('line', iteration * 2 + 3);
    }
  });

  it.each([
    { clicks: ['bar', 'line'] as const, finalType: 'line' as const, calls: 2 },
    { clicks: ['bar', 'line', 'bar'] as const, finalType: 'bar' as const, calls: 1 },
  ])('延迟绘制期间连续切换，最终显示 $finalType', async ({ clicks, finalType, calls }) => {
    let release!: (value: null) => void;
    const pending = new Promise<null>((resolve) => {
      release = resolve;
    });
    let displayedType = '';
    mocks.renderEcharts.mockImplementation((_options: unknown) => {
      const options = _options as ChartOptions;
      const type = options.series[0]!.type;
      if (mocks.renderEcharts.mock.calls.length === 2) {
        return pending.then(() => {
          displayedType = type;
          return null;
        });
      }
      displayedType = type;
      return Promise.resolve(null);
    });

    const { lineButton, barButton } = mountChart();
    await nextTick();
    expect(displayedType).toBe('line');

    barButton.click();
    await nextTick();
    expect(mocks.renderEcharts).toHaveBeenCalledTimes(2);
    for (const type of clicks) {
      (type === 'line' ? lineButton : barButton).click();
    }
    await nextTick();
    checkButtons(lineButton, barButton, finalType);
    expect(mocks.renderEcharts).toHaveBeenCalledTimes(2);
    expect(displayedType).toBe('line');

    release(null);
    await pending;
    await nextTick();
    await nextTick();
    expect(mocks.renderEcharts).toHaveBeenCalledTimes(1 + calls);
    expect(displayedType).toBe(finalType);
    checkButtons(lineButton, barButton, finalType);
    const lastCall = mocks.renderEcharts.mock.calls.at(-1)!;
    expect(lastCall[1]).toBe(true);
    expect((lastCall[0] as ChartOptions).series.map((series) => series.type)).toEqual([finalType, finalType]);
  });

  it('卸载后等待中的绘制完成时不再排队', async () => {
    let release!: (value: null) => void;
    const pending = new Promise<null>((resolve) => {
      release = resolve;
    });
    mocks.renderEcharts.mockReturnValueOnce(pending);
    const { barButton } = mountChart();
    barButton.click();
    await nextTick();
    expect(mocks.renderEcharts).toHaveBeenCalledTimes(1);
    unmount?.();
    unmount = undefined;
    release(null);
    await pending;
    await nextTick();
    expect(mocks.renderEcharts).toHaveBeenCalledTimes(1);
  });
});
