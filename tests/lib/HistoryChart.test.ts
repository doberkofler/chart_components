import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {HistoryChart} from '../../src/lib/HistoryChart.ts';

describe('CPUHistory', () => {
	let canvas: HTMLCanvasElement;

	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '400px';
		canvas.style.height = '200px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should initialize and render grid', () => {
		const history = new HistoryChart(canvas);
		expect(history).toBeDefined();

		const ctx = (history as unknown as {ctx: CanvasRenderingContext2D}).ctx;
		const strokeSpy = vi.spyOn(ctx, 'stroke');

		(history as unknown as {render: () => void}).render();
		expect(strokeSpy).toHaveBeenCalled();
		history.destroy();
	});

	it('should draw lines when data is provided', () => {
		const history = new HistoryChart(canvas, {lineColors: ['#ff0000']});
		const ctx = (history as unknown as {ctx: CanvasRenderingContext2D}).ctx;
		const lineToSpy = vi.spyOn(ctx, 'lineTo');

		history.update({timestamp: 1000, value: 10});
		history.update({timestamp: 1001, value: 20});

		// render is called on update
		expect(lineToSpy).toHaveBeenCalled();
		expect(ctx.strokeStyle).toBe('#ff0000');
		history.destroy();
	});

	it('should support multi-cpu data', () => {
		const history = new HistoryChart(canvas, {
			lineColors: ['#00ff00', '#0000ff'],
		});
		const ctx = (history as unknown as {ctx: CanvasRenderingContext2D}).ctx;
		const strokeSpy = vi.spyOn(ctx, 'stroke');

		history.updateMulti({timestamp: 1000, values: [10, 20]});
		history.updateMulti({timestamp: 1001, values: [15, 25]});

		expect(strokeSpy).toHaveBeenCalled();
		history.destroy();
	});

	it('should respect maxPoints', () => {
		const history = new HistoryChart(canvas, {maxPoints: 2});
		history.update({timestamp: 1000, value: 10});
		history.update({timestamp: 1001, value: 20});
		history.update({timestamp: 1002, value: 30});

		const dataPoints = (history as unknown as {dataPoints: {timestamp: number}[]}).dataPoints;
		expect(dataPoints.length).toBe(2);
		expect(dataPoints[0]?.timestamp).toBe(1001);
		expect(dataPoints[1]?.timestamp).toBe(1002);
		history.destroy();
	});

	it('should handle fixed size', () => {
		const dpr = window.devicePixelRatio || 1;
		const history = new HistoryChart(canvas, {
			size: {width: 500, height: 300},
		});
		expect(canvas.width).toBe(500 * dpr);
		expect(canvas.height).toBe(300 * dpr);
		history.destroy();
	});

	it('should throw error if 2D context is not available', () => {
		const mockCanvas = document.createElement('canvas');
		vi.spyOn(mockCanvas, 'getContext').mockReturnValue(undefined as unknown as CanvasRenderingContext2D);
		expect(() => new HistoryChart(mockCanvas)).toThrow('Failed to get 2D context');
	});

	it('should handle resize when size is fill', () => {
		const history = new HistoryChart(canvas, {
			size: 'fill',
		});
		(history as unknown as {_onResize: () => void})._onResize();
		expect(history).toBeDefined();
		history.destroy();
	});

	it('should initialize with fixed size and call setupCanvas', () => {
		const dpr = window.devicePixelRatio || 1;
		const history = new HistoryChart(canvas, {
			size: {width: 500, height: 300},
		});
		expect(canvas.width).toBe(500 * dpr);
		expect(canvas.height).toBe(300 * dpr);
		history.destroy();
	});

	it('should update with single data point', () => {
		const history = new HistoryChart(canvas);
		const ctx = (history as unknown as {ctx: CanvasRenderingContext2D}).ctx;
		const renderSpy = vi.spyOn(ctx, 'fillRect');

		history.update({timestamp: 1000, value: 50});

		expect(renderSpy).toHaveBeenCalled();
		history.destroy();
	});

	it('should initialize and call setupCanvas with fill size', () => {
		const history = new HistoryChart(canvas, {
			size: 'fill',
		});
		expect(history).toBeDefined();
		history.destroy();
	});

	it('should render grid lines', () => {
		const history = new HistoryChart(canvas, {
			gridColor: '#ff0000',
		});
		const ctx = (history as unknown as {ctx: CanvasRenderingContext2D}).ctx;
		const strokeSpy = vi.spyOn(ctx, 'stroke');

		history.updateMulti({timestamp: 1000, values: [10, 20]});
		history.updateMulti({timestamp: 1001, values: [15, 25]});

		expect(strokeSpy).toHaveBeenCalled();
		history.destroy();
	});

	it('should handle debug mode logging', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {
			/* Mock */
		});
		const history = new HistoryChart(canvas, {debug: true});
		history.update({timestamp: 1000, value: 50});
		expect(consoleSpy).toHaveBeenCalled();
		history.destroy();
	});

	it('should handle multi-cpu data points with single data point values', () => {
		const history = new HistoryChart(canvas);
		const ctx = (history as unknown as {ctx: CanvasRenderingContext2D}).ctx;
		const lineToSpy = vi.spyOn(ctx, 'lineTo');

		history.updateMulti({timestamp: 1000, values: [10]});
		history.updateMulti({timestamp: 1001, values: [20]});

		expect(lineToSpy).toHaveBeenCalled();
		history.destroy();
	});
});
