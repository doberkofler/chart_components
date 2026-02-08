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
 * Features:
 * - Bars scroll right-to-left as new data arrives
 * - Configurable grid, border, colors, and dimensions
 * - Auto-scaling or fixed Y-axis range
 * - Time-windowed data display
 * - High-DPI display support
 *
 * @example
 * ```typescript
 * const canvas = document.getElementById('chart') as HTMLCanvasElement;
 * const chart = new NTChart(canvas, {
 *   border: true,
 *   gridLines: true,
 *   yMax: 100,
 *   barWidth: 3,
 *   gapWidth: 1,
 *   timeWindow: 60
 * });
 *
 * chart.setData([
 *   {timestamp: Date.now() / 1000, value: 45.2}
 * ]);
 * ```
 */
export class NTChart {
	/** Merged configuration options */
	private readonly options: ChartOptions;
	/** Current time series data */
	private data: DataPoint[];
	/** Canvas element for rendering */
	private readonly canvas: HTMLCanvasElement;
	/** 2D rendering context */
	private ctx: CanvasRenderingContext2D;
	/** Current canvas width in pixels */
	private width: number;
	/** Current canvas height in pixels */
	private height: number;

	/**
	 * Create new NT chart instance
	 *
	 * @param canvas - HTMLCanvasElement to render chart into
	 * @param options - Configuration options (all optional, see ChartOptions type)
	 * @param options.border - Show border around chart (default: true)
	 * @param options.gridLines - Show grid lines (default: true)
	 * @param options.xAxisLabel - X-axis label text (default: '')
	 * @param options.yMax - Y-axis max value or 'auto' (default: 'auto')
	 * @param options.yMin - Y-axis min value (default: 0)
	 * @param options.barWidth - Bar width in pixels (default: 4)
	 * @param options.gapWidth - Gap between bars in pixels (default: 2)
	 * @param options.timeWindow - Time window in seconds (default: 60)
	 * @param options.gridColor - Grid line color (default: '#808080')
	 * @param options.gridLineWidth - Grid line width (default: 1)
	 * @param options.borderColor - Border color (default: '#000000')
	 * @param options.borderWidth - Border width in pixels (default: 1)
	 * @param options.yAxisLabel - Y-axis label text (default: '')
	 * @param options.yAxisPosition - Y-axis label position (default: 'left')
	 * @param options.width - Fixed width or null for canvas (default: null)
	 * @param options.height - Fixed height or null for canvas (default: null)
	 * @param options.barColor - Bar color (default: '#00ff00')
	 * @param options.backgroundColor - Background color (default: '#000000')
	 * @throws {Error} If 2D context is unavailable
	 */
	constructor(canvas: HTMLCanvasElement, options: PartialChartOptions = {}) {
		const ctx = canvas.getContext('2d');

		if (!ctx) {
			throw new Error('Failed to get 2D context');
		}

		this.canvas = canvas;
		this.ctx = ctx;
		this.options = {
			border: true,
			gridLines: true,
			xAxisLabel: '',
			yMax: 'auto',
			yMin: 0,
			barWidth: 4,
			gapWidth: 2,
			timeWindow: 60,
			gridColor: '#808080',
			gridLineWidth: 1,
			borderColor: '#000000',
			borderWidth: 1,
			yAxisLabel: '',
			yAxisPosition: 'left',
			width: undefined,
			height: undefined,
			barColor: '#00ff00',
			backgroundColor: '#000000',
			debug: false,
			...options,
		};

		this.data = [];
		this.width = 0;
		this.height = 0;

		this._resize();
	}

	/**
	 * Resize canvas to dimensions or fixed size
	 * Handles device pixel ratio for sharp rendering on high-DPI displays
	 * Sets both CSS display size and internal canvas resolution
	 *
	 * @private
	 */
	private _resize(): void {
		const w = this.options.width ?? this.canvas.clientWidth;
		const h = this.options.height ?? this.canvas.clientHeight;

		// Set display size
		this.canvas.style.width = `${w}px`;
		this.canvas.style.height = `${h}px`;

		// Set actual canvas resolution
		const dpr = window.devicePixelRatio || 1;
		this.canvas.width = w * dpr;
		this.canvas.height = h * dpr;

		this.ctx.scale(dpr, dpr);
		this.width = w;
		this.height = h;
	}

	/**
	 * Update chart with new time series data
	 * Data is automatically sorted by timestamp in ascending order
	 * Triggers immediate re-render of the chart
	 *
	 * @param data - Array of timestamp/value pairs
	 * @public
	 * @example
	 * ```typescript
	 * chart.setData([
	 *   {timestamp: 1234567890, value: 45.2},
	 *   {timestamp: 1234567891, value: 52.8},
	 *   {timestamp: 1234567892, value: 48.1}
	 * ]);
	 * ```
	 */
	public setData(data: DataPoint[]): void {
		this.data = data.toSorted((a, b) => a.timestamp - b.timestamp);
		this.render();
	}

	/**
	 * Add a single data point to the chart
	 * Accumulates data and removes old points outside time window
	 * Triggers immediate re-render
	 *
	 * @param dataPoint - Single timestamp/value pair to add
	 * @public
	 */
	public update(dataPoint: DataPoint): void {
		if (this.options.debug) {
			console.log('╔══════════════════════════════════════════════════════════');
			console.log('║ NTChart.update() CALLED');
			console.log('║ New dataPoint: timestamp=' + dataPoint.timestamp.toFixed(3) + ', value=' + dataPoint.value.toString());
			console.log('║ this.data.length BEFORE: ' + this.data.length.toString());
		}

		this.data.push(dataPoint);

		if (this.options.debug) {
			console.log('║ this.data.length AFTER push: ' + this.data.length.toString());
		}

		// Remove old data points outside time window
		const now = Date.now() / 1000;
		const cutoff = now - this.options.timeWindow;

		if (this.options.debug) {
			console.log('║ now: ' + now.toFixed(3) + ', cutoff: ' + cutoff.toFixed(3));
			console.log('║ timeWindow: ' + this.options.timeWindow.toString());
		}

		this.data = this.data.filter((d) => d.timestamp >= cutoff);

		if (this.options.debug) {
			console.log('║ this.data.length AFTER filter: ' + this.data.length.toString());
		}

		// Sort by timestamp
		this.data.sort((a, b) => a.timestamp - b.timestamp);

		if (this.options.debug) {
			console.log('║ Final this.data:');
			for (const [i, d] of this.data.entries()) {
				const age = (now - d.timestamp).toFixed(2);
				console.log('║   [' + i.toString() + '] timestamp=' + d.timestamp.toFixed(3) + ', value=' + d.value.toFixed(1) + ', age=' + age + 's');
			}
			console.log('╚══════════════════════════════════════════════════════════');
		}

		this.render();
	}

	/**
	 * Calculate plot area dimensions and position
	 * Accounts for borders, axis labels, and padding
	 * Plot area is the region where bars are actually drawn
	 *
	 * @returns Plot area coordinates and dimensions
	 * @private
	 */
	private _getPlotArea(): PlotArea {
		const padding = 5;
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
		this.ctx.clearRect(0, 0, this.width, this.height);

		// Background
		this.ctx.fillStyle = this.options.backgroundColor;
		this.ctx.fillRect(0, 0, this.width, this.height);

		const {plotX, plotY, plotWidth, plotHeight} = this._getPlotArea();

		// Determine Y scale
		const yMax = this.options.yMax === 'auto' ? Math.max(...this.data.map((d) => d.value), 1) : this.options.yMax;
		const yMin = this.options.yMin;
		const yRange = yMax - yMin;

		// Calculate how many bars fit
		const barStep = this.options.barWidth + this.options.gapWidth;
		const maxBars = Math.floor(plotWidth / barStep);

		// Filter data to time window and take last maxBars
		const now = Date.now() / 1000;
		const cutoff = now - this.options.timeWindow;

		const filtered = this.data.filter((d) => d.timestamp >= cutoff);

		const visible = filtered.slice(-maxBars);

		if (this.options.debug) {
			console.log('╔══════════════════════════════════════════════════════════');
			console.log('║ NTChart.render()');
			console.log(
				'║ plotX=' + plotX.toString() + ', plotY=' + plotY.toString() + ', plotWidth=' + plotWidth.toString() + ', plotHeight=' + plotHeight.toString(),
			);
			console.log('║ barWidth=' + this.options.barWidth.toString() + ', gapWidth=' + this.options.gapWidth.toString() + ', barStep=' + barStep.toString());
			console.log('║ maxBars=' + maxBars.toString());
			console.log(
				'║ this.data.length=' +
					this.data.length.toString() +
					', filtered.length=' +
					filtered.length.toString() +
					', visible.length=' +
					visible.length.toString(),
			);
			console.log('║ now=' + now.toFixed(3) + ', cutoff=' + cutoff.toFixed(3));
			console.log('║ Visible data:');
			for (const [i, d] of visible.entries()) {
				const age = (now - d.timestamp).toFixed(2);
				console.log('║   [' + i.toString() + '] timestamp=' + d.timestamp.toFixed(3) + ', value=' + d.value.toFixed(1) + ', age=' + age + 's');
			}
			console.log('╚══════════════════════════════════════════════════════════');
		}

		// Grid lines
		if (this.options.gridLines) {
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

		// Draw bars with TIME-BASED positioning for true scrolling effect
		// Newest data at right edge, older data at left
		this.ctx.fillStyle = this.options.barColor;

		if (visible.length > 0) {
			if (this.options.debug) {
				console.log('╔══════════════════════════════════════════════════════════');
				console.log('║ Drawing bars:');
				console.log('║ visible.length=' + visible.length.toString() + ', maxBars=' + maxBars.toString());
				console.log(
					'║ barStep=' + barStep.toString() + ' (barWidth=' + this.options.barWidth.toString() + ' + gapWidth=' + this.options.gapWidth.toString() + ')',
				);
				console.log('║ rightEdge should be at x=' + (plotX + plotWidth).toFixed(1));
			}

			// Position bars by index from right to left
			// Newest bar (last in array) at rightmost position
			for (const [i, d] of visible.entries()) {
				// Calculate position: start from right edge, go left by index
				const barIndex = visible.length - 1 - i;
				const xPos = plotX + plotWidth - barStep * (barIndex + 1);
				const normalized = (d.value - yMin) / yRange;
				const barHeight = Math.max(1, normalized * plotHeight);
				const yPos = plotY + plotHeight - barHeight;

				if (this.options.debug) {
					console.log(
						'║ [' +
							i.toString() +
							'] barIndex=' +
							barIndex.toString() +
							', xPos=' +
							xPos.toFixed(1) +
							', value=' +
							d.value.toFixed(1) +
							', timestamp=' +
							d.timestamp.toFixed(3),
					);
				}

				this.ctx.fillRect(xPos, yPos, this.options.barWidth, barHeight);
			}

			if (this.options.debug) {
				console.log('╚══════════════════════════════════════════════════════════');
			}
		}

		// Border
		if (this.options.border) {
			this.ctx.strokeStyle = this.options.borderColor;
			this.ctx.lineWidth = this.options.borderWidth;
			const offset = this.options.borderWidth / 2;
			this.ctx.strokeRect(offset, offset, this.width - this.options.borderWidth, this.height - this.options.borderWidth);
		}

		// Y-axis label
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

		// X-axis label
		if (this.options.xAxisLabel) {
			this.ctx.fillStyle = '#ffffff';
			this.ctx.font = '12px monospace';
			this.ctx.textAlign = 'center';
			this.ctx.fillText(this.options.xAxisLabel, this.width / 2, this.height - 5);
		}
	}

	/**
	 * Destroy chart instance
	 * Call this method to clean up when chart is no longer needed
	 *
	 * @public
	 */
	public destroy(): void {
		/* empty */
	}
}
