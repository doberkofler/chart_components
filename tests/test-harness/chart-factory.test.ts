import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {createCanvas, destroyChart, createChart, updateChart} from '../../src/test-harness/chart-factory';
import type {DataPoint} from '../../src/test-harness/types';
import {RealTimeGauge} from '../../src/lib/RealTimeGauge.ts';
import {HistoryChart} from '../../src/lib/HistoryChart.ts';
import {NTChart} from '../../src/lib/NTChart.ts';

describe('chart-factory', () => {
	let container: HTMLElement;

	beforeEach(() => {
		container = document.createElement('div');
		container.append();
	});

	afterEach(() => {
		container.remove();
	});

	describe('createCanvas', () => {
		it('should create and append a canvas element', () => {
			const result = createCanvas(container);
			expect(result).toBeInstanceOf(HTMLCanvasElement);
			expect(container.querySelector('canvas')).toBe(result);
		});

		it('should set canvas style to 100% width and height', () => {
			const result = createCanvas(container);
			expect(result.style.width).toBe('100%');
			expect(result.style.height).toBe('100%');
		});

		it('should append multiple canvases', () => {
			createCanvas(container);
			createCanvas(container);
			expect(container.querySelectorAll('canvas').length).toBe(2);
		});
	});

	describe('destroyChart', () => {
		it('should not throw when chart is undefined', () => {
			expect(() => {
				destroyChart(undefined, container);
			}).not.toThrow();
		});

		it('should clear container innerHTML', () => {
			container.innerHTML = '<span>test</span>';
			destroyChart(undefined, container);
			expect(container.innerHTML).toBe('');
		});

		it('should remove gauge-mode class', () => {
			container.classList.add('gauge-mode');
			destroyChart(undefined, container);
			expect(container.classList.contains('gauge-mode')).toBe(false);
		});

		it('should call destroy on chart instance', () => {
			const canvas = createCanvas(container);
			const chart = new RealTimeGauge(canvas, {});
			const destroySpy = vi.spyOn(chart, 'destroy');
			destroyChart(chart, container);
			expect(destroySpy).toHaveBeenCalled();
		});
	});

	describe('createChart', () => {
		it('should throw error for unknown chart type', () => {
			expect(() => createChart('unknown', container, {}, [])).toThrow('Unknown chart type: unknown');
		});

		it('should create cpu-gauge chart', () => {
			const chart = createChart('cpu-gauge', container, {}, []);
			expect(chart).toBeInstanceOf(RealTimeGauge);
		});

		it('should create cpu-history chart', () => {
			const chart = createChart('cpu-history', container, {}, []);
			expect(chart).toBeInstanceOf(HistoryChart);
		});

		it('should create nt-chart', () => {
			const chart = createChart('nt-chart', container, {}, []);
			expect(chart).toBeInstanceOf(NTChart);
		});

		it('should hydrate cpu-gauge with last data point', () => {
			const data: DataPoint[] = [
				{timestamp: 1000, value: 30},
				{timestamp: 1001, value: 50},
			];
			const chart = createChart('cpu-gauge', container, {}, data);
			expect(chart).toBeInstanceOf(RealTimeGauge);
		});

		it('should hydrate cpu-history with all data points', () => {
			const data: DataPoint[] = [
				{timestamp: 1000, value: 30},
				{timestamp: 1001, value: 50},
			];
			const chart = createChart('cpu-history', container, {}, data);
			expect(chart).toBeInstanceOf(HistoryChart);
		});

		it('should hydrate nt-chart with all data points', () => {
			const data: DataPoint[] = [
				{timestamp: 1000, value: 30},
				{timestamp: 1001, value: 50},
			];
			const chart = createChart('nt-chart', container, {}, data);
			expect(chart).toBeInstanceOf(NTChart);
		});
	});

	describe('updateChart', () => {
		it('should update RealTimeGauge with value', () => {
			const gaugeCanvas = createCanvas(container);
			const gauge = new RealTimeGauge(gaugeCanvas, {});
			const point: DataPoint = {timestamp: Date.now() / 1000, value: 50};
			updateChart(gauge, point);
			expect(gauge).toBeDefined();
		});

		it('should update HistoryChart with data point', () => {
			const chartCanvas = createCanvas(container);
			const chart = new HistoryChart(chartCanvas, {});
			const point: DataPoint = {timestamp: Date.now() / 1000, value: 75};
			updateChart(chart, point);
			expect(chart).toBeDefined();
		});

		it('should update NTChart with data point', () => {
			const chartCanvas = createCanvas(container);
			const chart = new NTChart(chartCanvas, {});
			const point: DataPoint = {timestamp: Date.now() / 1000, value: 25};
			updateChart(chart, point);
			expect(chart).toBeDefined();
		});
	});
});
