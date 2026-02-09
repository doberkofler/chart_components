// cpu-gauge.ts

export type RealTimeGaugeOptions = {
	/**
	 * Fixed dimensions or 'fill' to match canvas element size
	 */
	size?: {width: number; height: number} | 'fill';
	/**
	 * Background color (default: #000000)
	 */
	backgroundColor?: string;
	/**
	 * Text color (default: #00ff00)
	 */
	textColor?: string;
	/**
	 * Color thresholds from low to high usage
	 * Default: [{threshold: 70, color: '#00ff00'}, {threshold: 85, color: '#ffff00'}, {threshold: 100, color: '#ff0000'}]
	 */
	colorThresholds?: {threshold: number; color: string}[];
	/**
	 * Bar orientation (default: 'vertical')
	 */
	orientation?: 'vertical' | 'horizontal';
	/**
	 * Bar height/width in pixels (default: auto-calculated)
	 */
	barSize?: number;
	/**
	 * Show percentage text (default: true)
	 */
	showPercentage?: boolean;
	/**
	 * Enable debug logging to console
	 */
	debug?: boolean;
};

// Kept for backward compatibility if needed, though we are refactoring
export type RealTimeGaugeConfig = RealTimeGaugeOptions & {canvas: HTMLCanvasElement};

export class RealTimeGauge {
	private ctx: CanvasRenderingContext2D;
	private canvas: HTMLCanvasElement;
	private config: Required<Omit<RealTimeGaugeOptions, 'colorThresholds' | 'barSize'>> & {
		colorThresholds: {threshold: number; color: string}[];
		barSize: number | undefined;
	};
	private currentValue = 0;
	private resizeObserver?: ResizeObserver;

	/**
	 * @param canvas - Canvas element to render into
	 * @param options - Configuration options
	 */
	constructor(canvas: HTMLCanvasElement, options: RealTimeGaugeOptions = {}) {
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new Error('Failed to get 2D context');
		}
		this.ctx = ctx;
		this.canvas = canvas;

		const defaultThresholds = [
			{threshold: 70, color: '#00ff00'},
			{threshold: 85, color: '#ffff00'},
			{threshold: 100, color: '#ff0000'},
		];

		this.config = {
			size: options.size ?? 'fill',
			backgroundColor: options.backgroundColor ?? '#000000',
			textColor: options.textColor ?? '#00ff00',
			colorThresholds: options.colorThresholds ?? defaultThresholds,
			orientation: options.orientation ?? 'vertical',
			barSize: options.barSize,
			showPercentage: options.showPercentage ?? true,
			debug: options.debug ?? false,
		};

		this.config.colorThresholds.sort((a, b) => a.threshold - b.threshold);

		this.setupCanvas();
		this.render();
	}

	private setupCanvas(): void {
		if (this.config.size === 'fill') {
			/* istanbul ignore next -- callback is hard to test */
			this.resizeObserver = new ResizeObserver(
				/* istanbul ignore next */ () => {
					this._onResize();
				},
			);
			this.resizeObserver.observe(this.canvas);
		} else {
			this.canvas.width = this.config.size.width;
			this.canvas.height = this.config.size.height;
		}
		this.updateCanvasSize();
	}

	/* istanbul ignore next */
	private _onResize(): void {
		this.updateCanvasSize();
		this.render();
	}

	/* istanbul ignore next */
	private updateCanvasSize(): void {
		const dpr = window.devicePixelRatio || 1;
		if (this.config.debug) {
			console.log(`║ RealTimeGauge.updateCanvasSize() dpr=${dpr}`);
		}
		if (this.config.size === 'fill') {
			const rect = this.canvas.getBoundingClientRect();
			this.canvas.width = rect.width * dpr;
			this.canvas.height = rect.height * dpr;
			if (this.config.debug) {
				console.log(`║   size='fill', rect=${rect.width}x${rect.height}, canvas=${this.canvas.width}x${this.canvas.height}`);
			}
		} else {
			this.canvas.width = this.config.size.width * dpr;
			this.canvas.height = this.config.size.height * dpr;
			if (this.config.debug) {
				console.log(`║   size=fixed, config=${this.config.size.width}x${this.config.size.height}, canvas=${this.canvas.width}x${this.canvas.height}`);
			}
		}
		this.ctx.scale(dpr, dpr);
	}

	/**
	 * Update with single value (0-100)
	 * @param value - CPU usage percentage
	 */
	public update(value: number): void {
		this.currentValue = Math.max(0, Math.min(100, value));
		this.render();
	}

	private getColorForValue(value: number): string {
		const thresholds = this.config.colorThresholds;

		for (const threshold of thresholds) {
			if (value <= threshold.threshold) {
				return threshold.color;
			}
		}
		/* v8 ignore next */
		return thresholds.at(-1)?.color ?? '#ff0000';
	}

	private render(): void {
		const {width, height} = this.canvas;
		const ctx = this.ctx;

		ctx.fillStyle = this.config.backgroundColor;
		ctx.fillRect(0, 0, width, height);

		if (this.config.orientation === 'vertical') {
			this.renderVertical(width, height);
		} else {
			this.renderHorizontal(width, height);
		}
	}

	private renderVertical(width: number, height: number): void {
		const ctx = this.ctx;
		let barCount = 10; // Default for auto-size
		const gapRatio = 0.15;

		const barWidth = width * 0.7;
		const barX = (width - barWidth) / 2;

		let barHeight: number;
		let gapHeight: number;
		let barAreaTop: number;
		let textY: number;

		if (this.config.barSize === undefined) {
			// Auto-calculate bar size to fill height
			const textHeight = this.config.showPercentage ? height * 0.15 : 0;
			const availableHeight = height - textHeight;
			const totalBarUnit = barCount + (barCount - 1) * gapRatio;
			const barUnit = availableHeight / totalBarUnit;
			barHeight = barUnit;
			gapHeight = barUnit * gapRatio;
			barAreaTop = 0;
			textY = availableHeight + textHeight / 2;
		} else {
			// Fixed bar size: Calculate barCount to fill height
			barHeight = this.config.barSize;
			gapHeight = barHeight * gapRatio;

			const textHeight = this.config.showPercentage ? height * 0.15 : 0;
			const availableHeight = height - textHeight;

			// available = count * bar + (count - 1) * gap
			// available = count * (bar + gap) - gap
			// available + gap = count * (bar + gap)
			// count = (available + gap) / (bar + gap)
			barCount = Math.floor((availableHeight + gapHeight) / (barHeight + gapHeight));
			barCount = Math.max(1, barCount); // Ensure at least 1 bar

			const totalBarsHeight = barCount * barHeight + (barCount - 1) * gapHeight;
			const remainingSpace = height - totalBarsHeight - textHeight;

			// Center the stack of bars in the available space
			barAreaTop = remainingSpace / 2;
			textY = barAreaTop + totalBarsHeight + textHeight / 2;
		}

		if (this.config.debug) {
			console.log('╔══════════════════════════════════════════════════════════');
			console.log('║ RealTimeGauge.renderVertical()');
			console.log(`║ canvas width=${width}, height=${height}`);
			console.log(`║ barCount=${barCount} (Calculated), gapRatio=${gapRatio}`);
			console.log(`║ barWidth=${barWidth.toFixed(2)}, barX=${barX.toFixed(2)}`);
			console.log(`║ barSize (config)=${this.config.barSize}`);
			console.log(`║ Calculated: barHeight=${barHeight.toFixed(2)}, gapHeight=${gapHeight.toFixed(2)}`);
			console.log(`║ barAreaTop=${barAreaTop.toFixed(2)}, textY=${textY.toFixed(2)}`);
			console.log(`║ showPercentage=${this.config.showPercentage}`);
		}

		const fillRatio = this.currentValue / 100;
		const barsToFill = fillRatio * barCount;

		for (let i = 0; i < barCount; i++) {
			const barIndex = barCount - 1 - i;
			const y = barAreaTop + i * (barHeight + gapHeight);

			if (this.config.debug) {
				console.log(`║   [${i}] barIndex=${barIndex}, y=${y.toFixed(2)}, fill=${barIndex < barsToFill}`);
			}

			if (barIndex < barsToFill) {
				const barValue = ((barIndex + 1) / barCount) * 100;
				const color = this.getColorForValue(barValue);

				ctx.fillStyle = color;
				ctx.fillRect(barX, y, barWidth, barHeight);
			}
		}

		if (this.config.debug) {
			console.log('╚══════════════════════════════════════════════════════════');
		}

		if (this.config.showPercentage) {
			this.drawPercentageText(width, height, width / 2, textY);
		}
	}

	private renderHorizontal(width: number, height: number): void {
		const ctx = this.ctx;
		let barCount = 10; // Default for auto-size
		const gapRatio = 0.15;

		const barHeight = height * 0.7;
		const barY = (height - barHeight) / 2;

		let barWidth: number;
		let gapWidth: number;
		let barAreaLeft: number;
		let textX: number;

		if (this.config.barSize === undefined) {
			// Auto-calculate bar size to fill width
			const textWidth = this.config.showPercentage ? width * 0.2 : 0;
			const availableWidth = width - textWidth;
			const totalBarUnit = barCount + (barCount - 1) * gapRatio;
			const barUnit = availableWidth / totalBarUnit;
			barWidth = barUnit;
			gapWidth = barUnit * gapRatio;
			barAreaLeft = 0;
			textX = availableWidth + textWidth / 2;
		} else {
			// Fixed bar size
			barWidth = this.config.barSize;
			gapWidth = barWidth * gapRatio;

			const textWidth = this.config.showPercentage ? width * 0.2 : 0;
			const availableWidth = width - textWidth;

			// Calculate max bars that fit
			barCount = Math.floor((availableWidth + gapWidth) / (barWidth + gapWidth));
			barCount = Math.max(1, barCount);

			const totalBarsWidth = barCount * barWidth + (barCount - 1) * gapWidth;
			const remainingSpace = width - totalBarsWidth - textWidth;

			barAreaLeft = remainingSpace / 2;
			textX = barAreaLeft + totalBarsWidth + textWidth / 2;
		}

		if (this.config.debug) {
			console.log('╔══════════════════════════════════════════════════════════');
			console.log('║ RealTimeGauge.renderHorizontal()');
			console.log(`║ canvas width=${width}, height=${height}`);
			console.log(`║ barCount=${barCount} (Calculated), gapRatio=${gapRatio}`);
			console.log(`║ barHeight=${barHeight.toFixed(2)}, barY=${barY.toFixed(2)}`);
			console.log(`║ barSize (config)=${this.config.barSize}`);
			console.log(`║ Calculated: barWidth=${barWidth.toFixed(2)}, gapWidth=${gapWidth.toFixed(2)}`);
			console.log(`║ barAreaLeft=${barAreaLeft.toFixed(2)}, textX=${textX.toFixed(2)}`);
		}

		const fillRatio = this.currentValue / 100;
		const barsToFill = fillRatio * barCount;

		for (let i = 0; i < barCount; i++) {
			const x = barAreaLeft + i * (barWidth + gapWidth);

			if (this.config.debug) {
				console.log(`║   [${i}] x=${x.toFixed(2)}, fill=${i < barsToFill}`);
			}

			if (i < barsToFill) {
				const barValue = ((i + 1) / barCount) * 100;
				const color = this.getColorForValue(barValue);

				ctx.fillStyle = color;
				ctx.fillRect(x, barY, barWidth, barHeight);
			}
		}

		if (this.config.debug) {
			console.log('╚══════════════════════════════════════════════════════════');
		}

		if (this.config.showPercentage) {
			this.drawPercentageText(width, height, textX, height / 2);
		}
	}

	private drawPercentageText(width: number, height: number, x: number, y: number): void {
		const ctx = this.ctx;
		const fontSize = Math.min(width, height) * 0.15;

		ctx.fillStyle = this.config.textColor;
		ctx.font = `bold ${fontSize}px monospace`;
		ctx.textAlign = this.config.orientation === 'vertical' ? 'center' : 'left';
		ctx.textBaseline = 'middle';

		ctx.fillText(`${Math.round(this.currentValue)}%`, x, y);
	}

	public destroy(): void {
		this.resizeObserver?.disconnect();
	}
}
