/**
 * Windows NT style CPU usage chart component
 * Renders time series data as green bars scrolling right-to-left
 */

/**
 * Data point in time series
 */
type DataPoint = {
	/** Unix timestamp in seconds */
	timestamp: number;
	/** Measurement value */
	value: number;
};

/**
 * Y-axis range configuration
 * Can be a fixed number or 'auto' for automatic scaling
 */
type YAxisRange = number | 'auto';

/**
 * Y-axis label position
 */
type YAxisPosition = 'left' | 'right';

/**
 * Plot area dimensions and coordinates
 */
type PlotArea = {
	/** X coordinate of plot area origin */
	plotX: number;
	/** Y coordinate of plot area origin */
	plotY: number;
	/** Width of plot area in pixels */
	plotWidth: number;
	/** Height of plot area in pixels */
	plotHeight: number;
};

/**
 * Complete chart configuration options
 */
type ChartOptions = {
	/** Show border around chart */
	border: boolean;
	/** Show grid lines */
	gridLines: boolean;
	/** X-axis label text */
	xAxisLabel: string;
	/** Y-axis maximum value or 'auto' for auto-scaling */
	yMax: YAxisRange;
	/** Y-axis minimum value */
	yMin: number;
	/** Bar width in pixels */
	barWidth: number;
	/** Gap between bars in pixels */
	gapWidth: number;
	/** Time window in seconds - data older than this is not displayed */
	timeWindow: number;
	/** Grid line color (hex/rgb/rgba) */
	gridColor: string;
	/** Grid line width in pixels */
	gridLineWidth: number;
	/** Border color (hex/rgb/rgba) */
	borderColor: string;
	/** Border width in pixels */
	borderWidth: number;
	/** Y-axis label text */
	yAxisLabel: string;
	/** Y-axis label position (left or right side) */
	yAxisPosition: YAxisPosition;
	/** Fixed width in pixels (undefined = use canvas width) */
	width: number | undefined;
	/** Fixed height in pixels (undefined = use canvas height) */
	height: number | undefined;
	/** Bar color (hex/rgb/rgba) */
	barColor: string;
	/** Background color (hex/rgb/rgba) */
	backgroundColor: string;
	/** Enable debug logging to console */
	debug: boolean;
};

type PartialChartOptions = Partial<ChartOptions>;

/**
 * NT-style time series chart component
 * Mimics Windows NT Task Manager CPU usage chart with scrolling green bars
 *
 * @public
 */
export class NTChart {
	private ctx: CanvasRenderingContext2D;
	private canvas: HTMLCanvasElement;
	private options: ChartOptions;
	private data: DataPoint[] = [];
	private width = 0;
	private height = 0;
	private resizeObserver?: ResizeObserver;

	/**
	 * Default chart options
	 *
	 * @private
	 */
	private readonly defaultOptions: ChartOptions = {
		border: true,
		gridLines: true,
		xAxisLabel: '',
		yMax: 'auto',
		yMin: 0,
		barWidth: 4,
		gapWidth: 2,
		timeWindow: 60,
		gridColor: '#008000',
		gridLineWidth: 1,
		borderColor: '#ffffff',
		borderWidth: 1,
		yAxisLabel: '',
		yAxisPosition: 'left',
		width: undefined,
		height: undefined,
		barColor: '#00ff00',
		backgroundColor: '#000000',
		debug: false,
	};

	/**
	 * Create a new NTChart instance
	 *
	 * @param canvas - The HTML5 canvas element to render onto
	 * @param options - Optional configuration to override defaults
	 * @throws {Error} if canvas context cannot be acquired
	 */
	public constructor(canvas: HTMLCanvasElement, options: PartialChartOptions = {}) {
		this.canvas = canvas;
		const context = canvas.getContext('2d');
		if (!context) {
			throw new Error('Failed to get 2D context');
		}
		this.ctx = context;

		this.options = {...this.defaultOptions, ...options};

		this._init();
	}

	/**
	 * Initialize the chart, setup resize observer
	 *
	 * @private
	 */
	private _init(): void {
		this._resize();

		// Handle automatic resizing if dimensions are not fixed
		if (this.options.width === undefined || this.options.height === undefined) {
			this.resizeObserver = new ResizeObserver(() => {
				this.render();
			});
			this.resizeObserver.observe(this.canvas);
		}
	}

	/**
	 * Update the chart data and re-render
	 *
	 * @param data - New array of data points
	 * @public
	 */
	public setData(data: DataPoint[]): void {
		this.data = [...data];
		this.render();
	}

	/**
	 * Add a single data point and re-render
	 *
	 * @param point - New data point to append
	 * @public
	 */
	public update(point: DataPoint): void {
		this.data.push(point);

		// Keep only data within time window plus some buffer
		const now = Date.now() / 1000;
		const cutoff = now - this.options.timeWindow * 2;
		this.data = this.data.filter((d) => d.timestamp >= cutoff);

		this.render();
	}

	/**
	 * Set individual options and re-render
	 *
	 * @param options - Partial options to update
	 * @public
	 */
	public setOptions(options: PartialChartOptions): void {
		this.options = {...this.options, ...options};
		this.render();
	}

	/**
	 * Internal resize handler
	 * Handles High-DPI (Retina) scaling
	 *
	 * @private
	 */
	private _resize(): void {
		const dpr = window.devicePixelRatio || 1;
		const rect = this.canvas.getBoundingClientRect();

		this.width = this.options.width ?? rect.width;
		this.height = this.options.height ?? rect.height;

		this.canvas.width = this.width * dpr;
		this.canvas.height = this.height * dpr;

		this.ctx.scale(dpr, dpr);
	}

	/**
	 * Calculate the plot area dimensions and position
	 * Takes into account padding and axis labels
	 *
	 * @private
	 * @returns Plot area metrics
	 */
	private _getPlotArea(): PlotArea {
		const padding = 10;
		const yLabelWidth = this.options.yAxisLabel ? 30 : 10;
		const xLabelHeight = this.options.xAxisLabel ? 20 : 10;
		const borderOffset = this.options.border ? this.options.borderWidth : 0;

		return {
			plotX: borderOffset + yLabelWidth,
			plotY: borderOffset + padding,
			plotWidth: this.width - borderOffset * 2 - yLabelWidth - padding,
			plotHeight: this.height - borderOffset * 2 - xLabelHeight - padding,
		};
	}

	/**
	 * Render the complete chart
	 *
	 * Rendering sequence:
	 * 1. Clear canvas and draw background
	 * 2. Calculate plot area and Y-axis scale
	 * 3. Filter data to time window and visible bar count
	 * 4. Draw grid lines (if enabled)
	 * 5. Draw bars from right to left
	 * 6. Draw border (if enabled)
	 * 7. Draw axis labels
	 *
	 * Bars scroll right-to-left with newest data on the right
	 * If fewer data points exist than bar capacity, right side remains empty
	 *
	 * @public
	 */
	public render(): void {
		this._resize();
		this._renderBackground();

		const plotArea = this._getPlotArea();
		const {yMin, yRange} = this._getYScale();
		const {visible, barStep, maxBars} = this._getVisibleData(plotArea.plotWidth);

		/* istanbul ignore next */
		if (this.options.debug) {
			this._logRenderStats(plotArea, barStep, maxBars, visible);
		}

		if (this.options.gridLines) {
			this._renderGrid(plotArea);
		}

		this._renderBars(visible, plotArea, yMin, yRange, barStep);

		if (this.options.border) {
			this._renderBorder();
		}

		this._renderLabels();
	}

	private _renderBackground(): void {
		this.ctx.clearRect(0, 0, this.width, this.height);
		this.ctx.fillStyle = this.options.backgroundColor;
		this.ctx.fillRect(0, 0, this.width, this.height);
	}

	private _getYScale(): {yMin: number; yMax: number; yRange: number} {
		const yMax = this.options.yMax === 'auto' ? Math.max(...this.data.map((d) => d.value), 1) : this.options.yMax;
		const yMin = this.options.yMin;
		const yRange = yMax - yMin;
		return {yMin, yMax, yRange};
	}

	private _getVisibleData(plotWidth: number): {visible: DataPoint[]; barStep: number; maxBars: number} {
		const barStep = this.options.barWidth + this.options.gapWidth;
		const maxBars = Math.max(0, Math.floor(plotWidth / barStep));

		const now = Date.now() / 1000;
		const cutoff = now - this.options.timeWindow;

		const filtered = this.data.filter((d) => d.timestamp >= cutoff);
		const visible = maxBars > 0 ? filtered.slice(-maxBars) : [];

		return {visible, barStep, maxBars};
	}

	private _renderGrid(plotArea: PlotArea): void {
		const {plotX, plotY, plotWidth, plotHeight} = plotArea;
		this.ctx.strokeStyle = this.options.gridColor;
		this.ctx.lineWidth = this.options.gridLineWidth;

		// Horizontal grid (4 lines creating 5 sections)
		for (let i = 0; i <= 4; i++) {
			const y = plotY + (plotHeight / 4) * i;
			this.ctx.beginPath();
			this.ctx.moveTo(plotX, y);
			this.ctx.lineTo(plotX + plotWidth, y);
			this.ctx.stroke();
		}

		// Vertical grid (~10 lines)
		const vCount = 10;
		for (let i = 0; i <= vCount; i++) {
			const x = plotX + (plotWidth / vCount) * i;
			this.ctx.beginPath();
			this.ctx.moveTo(x, plotY);
			this.ctx.lineTo(x, plotY + plotHeight);
			this.ctx.stroke();
		}
	}

	private _renderBars(visible: DataPoint[], plotArea: PlotArea, yMin: number, yRange: number, barStep: number): void {
		const {plotX, plotY, plotWidth, plotHeight} = plotArea;
		this.ctx.fillStyle = this.options.barColor;

		if (visible.length === 0) return;

		for (const [i, d] of visible.entries()) {
			const barIndex = visible.length - 1 - i;
			const xPos = plotX + plotWidth - barStep * (barIndex + 1);
			const normalized = (d.value - yMin) / yRange;
			const barHeight = Math.max(1, normalized * plotHeight);
			const yPos = plotY + plotHeight - barHeight;

			this.ctx.fillRect(xPos, yPos, this.options.barWidth, barHeight);
		}
	}

	private _renderBorder(): void {
		this.ctx.strokeStyle = this.options.borderColor;
		this.ctx.lineWidth = this.options.borderWidth;
		const offset = this.options.borderWidth / 2;
		this.ctx.strokeRect(offset, offset, this.width - this.options.borderWidth, this.height - this.options.borderWidth);
	}

	private _renderLabels(): void {
		if (this.options.yAxisLabel) {
			this.ctx.fillStyle = '#ffffff';
			this.ctx.font = '12px monospace';
			this.ctx.save();

			if (this.options.yAxisPosition === 'left') {
				this.ctx.translate(15, this.height / 2);
				this.ctx.rotate(-Math.PI / 2);
				this.ctx.textAlign = 'center';
				this.ctx.fillText(this.options.yAxisLabel, 0, 0);
			} else {
				this.ctx.translate(this.width - 15, this.height / 2);
				this.ctx.rotate(Math.PI / 2);
				this.ctx.textAlign = 'center';
				this.ctx.fillText(this.options.yAxisLabel, 0, 0);
			}

			this.ctx.restore();
		}

		if (this.options.xAxisLabel) {
			this.ctx.fillStyle = '#ffffff';
			this.ctx.font = '12px monospace';
			this.ctx.textAlign = 'center';
			this.ctx.fillText(this.options.xAxisLabel, this.width / 2, this.height - 5);
		}
	}

	/* istanbul ignore next */
	private _logRenderStats(plotArea: PlotArea, barStep: number, maxBars: number, visible: DataPoint[]): void {
		const {plotX, plotY, plotWidth, plotHeight} = plotArea;
		const now = Date.now() / 1000;
		const cutoff = now - this.options.timeWindow;

		console.log('╔══════════════════════════════════════════════════════════');
		console.log('║ NTChart.render()');
		console.log(`║ plotX=${plotX.toString()}, plotY=${plotY.toString()}, plotWidth=${plotWidth.toString()}, plotHeight=${plotHeight.toString()}`);
		console.log(`║ barWidth=${this.options.barWidth.toString()}, gapWidth=${this.options.gapWidth.toString()}, barStep=${barStep.toString()}`);
		console.log(`║ maxBars=${maxBars.toString()}`);
		console.log(`║ data.length=${this.data.length.toString()}, visible.length=${visible.length.toString()}`);
		console.log(`║ now=${now.toFixed(3)}, cutoff=${cutoff.toFixed(3)}`);
		console.log('║ Drawing bars:');

		for (const [i, d] of visible.entries()) {
			const barIndex = visible.length - 1 - i;
			const xPos = plotX + plotWidth - barStep * (barIndex + 1);
			const age = (now - d.timestamp).toFixed(2);
			console.log(`║   [${i.toString()}] barIndex=${barIndex.toString()}, xPos=${xPos.toFixed(1)}, value=${d.value.toFixed(1)}, age=${age}s`);
		}
		console.log('╚══════════════════════════════════════════════════════════');
	}

	/**
	 * Destroy chart instance
	 * Call this method to clean up when chart is no longer needed
	 *
	 * @public
	 */
	public destroy(): void {
		/* istanbul ignore next */
		if (this.resizeObserver) {
			this.resizeObserver.disconnect();
		}
	}
}
