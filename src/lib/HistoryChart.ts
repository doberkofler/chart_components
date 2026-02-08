// cpu-history.ts

export type HistoryConfig = {
	canvas: HTMLCanvasElement;
	size?: {width: number; height: number} | 'fill';
	/**
	 * Max data points to display (default: 60)
	 */
	maxPoints?: number;
	/**
	 * Background color (default: #000000)
	 */
	backgroundColor?: string;
	/**
	 * Grid color (default: #00ff00)
	 */
	gridColor?: string;
	/**
	 * Line colors for multiple CPUs (default: ['#00ff00', '#ff0000'])
	 */
	lineColors?: string[];
};

export type HistoryDataPoint = {
	timestamp: number;
	value: number; // 0-100
};

export type MultiCPUDataPoint = {
	timestamp: number;
	values: number[]; // Array of CPU values
};

export class HistoryChart {
	private ctx: CanvasRenderingContext2D;
	private config: Required<HistoryConfig>;
	private dataPoints: MultiCPUDataPoint[] = [];
	private resizeObserver?: ResizeObserver;

	/**
	 * @param config - Configuration options
	 */
	constructor(config: HistoryConfig) {
		const ctx = config.canvas.getContext('2d');
		if (!ctx) {
			throw new Error('Failed to get 2D context');
		}
		this.ctx = ctx;
		this.config = {
			canvas: config.canvas,
			size: config.size ?? 'fill',
			maxPoints: config.maxPoints ?? 60,
			backgroundColor: config.backgroundColor ?? '#000000',
			gridColor: config.gridColor ?? '#00ff00',
			lineColors: config.lineColors ?? ['#00ff00', '#ff0000'],
		};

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
			this.resizeObserver.observe(this.config.canvas);
		} else {
			this.config.canvas.width = this.config.size.width;
			this.config.canvas.height = this.config.size.height;
		}
		this.updateCanvasSize();
	}

	private _onResize(): void {
		this.updateCanvasSize();
		this.render();
	}

	private updateCanvasSize(): void {
		const dpr = window.devicePixelRatio || 1;
		if (this.config.size === 'fill') {
			const rect = this.config.canvas.getBoundingClientRect();
			this.config.canvas.width = rect.width * dpr;
			this.config.canvas.height = rect.height * dpr;
		} else {
			this.config.canvas.width = this.config.size.width * dpr;
			this.config.canvas.height = this.config.size.height * dpr;
		}
		this.ctx.scale(dpr, dpr);
	}

	/**
	 * Single CPU update
	 * @param dataPoint - CPU data point
	 */
	public update(dataPoint: HistoryDataPoint): void {
		this.updateMulti({timestamp: dataPoint.timestamp, values: [dataPoint.value]});
	}

	/**
	 * Multi-CPU update
	 * @param dataPoint - Multi-CPU data point
	 */
	public updateMulti(dataPoint: MultiCPUDataPoint): void {
		this.dataPoints.push(dataPoint);
		if (this.dataPoints.length > this.config.maxPoints) {
			this.dataPoints.shift();
		}
		this.render();
	}

	private render(): void {
		const {width, height} = this.config.canvas;
		const ctx = this.ctx;

		// Clear
		ctx.fillStyle = this.config.backgroundColor;
		ctx.fillRect(0, 0, width, height);

		// Draw grid
		this.drawGrid(width, height);

		// Draw lines for each CPU
		const firstPoint = this.dataPoints[0];
		/* v8 ignore next */
		if (this.dataPoints.length < 2 || !firstPoint) return;

		const cpuCount = firstPoint.values.length;
		for (let cpuIndex = 0; cpuIndex < cpuCount; cpuIndex++) {
			this.drawCPULine(cpuIndex, width, height);
		}
	}

	private drawGrid(width: number, height: number): void {
		const ctx = this.ctx;
		ctx.strokeStyle = this.config.gridColor;
		ctx.lineWidth = 1;

		// Horizontal lines (every 25%)
		for (let i = 0; i <= 4; i++) {
			const y = (i / 4) * height;
			ctx.globalAlpha = 0.3;
			ctx.beginPath();
			ctx.moveTo(0, y);
			ctx.lineTo(width, y);
			ctx.stroke();
		}

		// Vertical lines
		const verticalLines = 10;
		for (let i = 0; i <= verticalLines; i++) {
			const x = (i / verticalLines) * width;
			ctx.globalAlpha = 0.2;
			ctx.beginPath();
			ctx.moveTo(x, 0);
			ctx.lineTo(x, height);
			ctx.stroke();
		}

		ctx.globalAlpha = 1;
	}

	private drawCPULine(cpuIndex: number, width: number, height: number): void {
		const ctx = this.ctx;
		const points = this.dataPoints;
		const color = this.config.lineColors[cpuIndex % this.config.lineColors.length] ?? '#00ff00';

		ctx.strokeStyle = color;
		ctx.lineWidth = 2;
		ctx.beginPath();

		for (const [i, point] of points.entries()) {
			const value = point.values[cpuIndex] ?? 0;
			const x = (i / (this.config.maxPoints - 1)) * width;
			const y = height - (value / 100) * height;

			if (i === 0) {
				ctx.moveTo(x, y);
			} else {
				ctx.lineTo(x, y);
			}
		}

		ctx.stroke();
	}

	public destroy(): void {
		this.resizeObserver?.disconnect();
	}
}
