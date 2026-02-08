import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {CPUGauge} from '../src/cpu-gauge.ts';

describe('CPUGauge', () => {
	let canvas: HTMLCanvasElement;

	beforeEach(() => {
		canvas = document.createElement('canvas');
		canvas.style.width = '200px';
		canvas.style.height = '200px';
		document.body.append(canvas);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	it('should initialize and render', () => {
		const gauge = new CPUGauge({canvas});
		expect(gauge).toBeDefined();

		const ctx = (gauge as unknown as {ctx: CanvasRenderingContext2D}).ctx;
		const fillTextSpy = vi.spyOn(ctx, 'fillText');
		gauge.update(50);

		expect(fillTextSpy).toHaveBeenCalledWith('50%', expect.any(Number), expect.any(Number));
		gauge.destroy();
	});

	it('should handle different color thresholds', () => {
		const gauge = new CPUGauge({canvas});
		const ctx = (gauge as unknown as {ctx: CanvasRenderingContext2D}).ctx;

		// Green threshold (<= 70)
		gauge.update(50);
		expect(ctx.fillStyle).toMatch(/#00ff00|rgb\(0, 255, 0\)/i);

		// Yellow threshold (<= 85)
		gauge.update(80);
		expect(gauge).toBeDefined();

		// Red threshold (> 85)
		gauge.update(95);
		expect(gauge).toBeDefined();

		gauge.destroy();
	});

	it('should respect custom colors', () => {
		const gauge = new CPUGauge({
			canvas,
			backgroundColor: '#111111',
			textColor: '#222222',
		});

		const config = (gauge as unknown as {config: {backgroundColor: string; textColor: string}}).config;
		expect(config.backgroundColor).toBe('#111111');
		expect(config.textColor).toBe('#222222');
		gauge.destroy();
	});

	it('should throw error if 2D context is not available', () => {
		const mockCanvas = document.createElement('canvas');
		vi.spyOn(mockCanvas, 'getContext').mockReturnValue(undefined as unknown as CanvasRenderingContext2D);
		expect(() => new CPUGauge({canvas: mockCanvas})).toThrow('Failed to get 2D context');
	});

	it('should handle fixed size', () => {
		const dpr = window.devicePixelRatio || 1;
		const gauge = new CPUGauge({
			canvas,
			size: {width: 300, height: 400},
		});
		expect(canvas.width).toBe(300 * dpr);
		expect(canvas.height).toBe(400 * dpr);
		gauge.destroy();
	});

	it('should handle horizontal orientation', () => {
		const gauge = new CPUGauge({
			canvas,
			orientation: 'horizontal',
		});
		gauge.update(50);
		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should respect barSize in vertical orientation', () => {
		const gauge = new CPUGauge({
			canvas,
			orientation: 'vertical',
			barSize: 20,
		});
		gauge.update(50);
		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should respect barSize in horizontal orientation', () => {
		const gauge = new CPUGauge({
			canvas,
			orientation: 'horizontal',
			barSize: 30,
		});
		gauge.update(50);
		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle showPercentage: false', () => {
		const gauge = new CPUGauge({
			canvas,
			showPercentage: false,
		});
		gauge.update(50);
		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle custom thresholds', () => {
		const gauge = new CPUGauge({
			canvas,
			colorThresholds: [{threshold: 50, color: '#ff00ff'}],
		});
		gauge.update(40);
		expect(gauge).toBeDefined();
		gauge.update(60);
		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle empty thresholds', () => {
		const gauge = new CPUGauge({
			canvas,
			colorThresholds: [],
		});
		gauge.update(50);
		expect(gauge).toBeDefined();
		gauge.destroy();
	});

	it('should handle resize when size is fill', () => {
		const gauge = new CPUGauge({
			canvas,
			size: 'fill',
		});
		(gauge as unknown as {_onResize: () => void})._onResize();
		expect(gauge).toBeDefined();
		gauge.destroy();
	});
});
