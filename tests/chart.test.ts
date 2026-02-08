import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {NTChart} from '../src/cpu-chart.ts';

describe('NTChart', () => {
	let canvas: HTMLCanvasElement;

	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '100px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should initialize and render', () => {
		const chart = new NTChart(canvas);
		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should set and render data', () => {
		const chart = new NTChart(canvas);
		const data = [
			{timestamp: 1000, value: 50},
			{timestamp: 1001, value: 80},
		];
		chart.setData(data);
		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should handle options', () => {
		const chart = new NTChart(canvas, {
			barColor: '#ff0000',
			backgroundColor: '#111111',
			gridLines: false,
			border: false,
		});
		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should handle resize', () => {
		const chart = new NTChart(canvas);
		(chart as unknown as {_resize: () => void})._resize();
		expect(chart).toBeDefined();
		chart.destroy();
	});

	it('should throw error if 2D context is not available', () => {
		const mockCanvas = document.createElement('canvas');
		// eslint-disable-next-line unicorn/no-null
		vi.spyOn(mockCanvas, 'getContext').mockReturnValue(null);

		expect(() => new NTChart(mockCanvas)).toThrow('Failed to get 2D context');
	});
});
