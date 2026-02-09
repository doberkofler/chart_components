import type {ChartInstance, DataPoint} from './types';
import {RealTimeGauge} from '../lib/RealTimeGauge.ts';
import {HistoryChart} from '../lib/HistoryChart.ts';
import {NTChart} from '../lib/NTChart.ts';

/**
 * Creates a canvas element configured for chart rendering
 * Sets 100% width and height styling and appends to parent
 *
 * @param parent - The parent element to append the canvas to
 * @returns The created canvas element
 */
export function createCanvas(parent: HTMLElement): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.style.width = '100%';
	canvas.style.height = '100%';
	parent.append(canvas);
	return canvas;
}

/**
 * Destroys an existing chart and clears the container
 *
 * @param chart - The chart instance to destroy
 * @param container - The container element to clear
 */
export function destroyChart(chart: ChartInstance | undefined, container: HTMLElement): void {
	// v8 ignore nextline
	if (chart) {
		chart.destroy();
	}
	container.innerHTML = '';
	container.classList.remove('gauge-mode');
}

/**
 * Creates and initializes a chart instance based on chart type
 * Handles canvas creation, data hydration, and initial rendering
 *
 * @param chartType - The type of chart to create ('cpu-gauge', 'cpu-history', 'nt-chart')
 * @param container - The container element for the chart
 * @param settings - Chart configuration settings
 * @param data - Array of historical data points to hydrate the chart with
 * @returns The initialized chart instance
 * @throws {Error} if an unknown chart type is provided
 */
export function createChart(chartType: string, container: HTMLElement, settings: Record<string, unknown>, data: DataPoint[]): ChartInstance {
	const canvas = createCanvas(container);

	switch (chartType) {
		case 'cpu-gauge': {
			container.classList.add('gauge-mode');
			const gauge = new RealTimeGauge(canvas, settings);
			const lastPoint = data.at(-1);
			if (lastPoint) {
				gauge.update(lastPoint.value);
			}
			return gauge;
		}
		case 'cpu-history': {
			const history = new HistoryChart(canvas, settings);
			for (const d of data) {
				history.update(d);
			}
			return history;
		}
		case 'nt-chart': {
			const chart = new NTChart(canvas, settings);
			for (const d of data) {
				chart.update(d);
			}
			return chart;
		}
		default:
			throw new Error(`Unknown chart type: ${chartType}`);
	}
}

/**
 * Updates a chart instance with a new data point
 * Routes to the appropriate update method based on chart type
 *
 * @param chart - The chart instance to update
 * @param point - The data point to add
 */
export function updateChart(chart: ChartInstance, point: DataPoint): void {
	if (chart instanceof RealTimeGauge) {
		chart.update(point.value);
	} else if (chart instanceof HistoryChart) {
		chart.update(point);
	} else if (chart instanceof NTChart) {
		chart.update(point);
	}
}
