import {CPUGauge} from './cpu-gauge.ts';
import {CPUHistory} from './cpu-history.ts';
import {NTChart} from './cpu-chart.ts';

type ChartInstance = CPUGauge | CPUHistory | NTChart;
type DataPoint = {timestamp: number; value: number};

type AppState = {
	activeChartType: string;
	interval: number;
	chartSettings: Record<string, unknown>;
	containerSizes: Record<string, {width: string; height: string}>;
};

const DEFAULT_SETTINGS: Record<string, Record<string, unknown>> = {
	'cpu-gauge': {
		backgroundColor: '#000000',
		textColor: '#00ff00',
		colorThresholds: [
			{threshold: 70, color: '#00ff00'},
			{threshold: 85, color: '#ffff00'},
			{threshold: 100, color: '#ff0000'},
		],
		orientation: 'vertical',
		barSize: 10,
		showPercentage: true,
	},
	'cpu-history': {
		backgroundColor: '#000000',
		gridColor: '#444444',
		lineColors: ['#00ff00', '#ff0000'],
		maxPoints: 60,
	},
};

const STORAGE_KEY = 'cpu_chart_app_state';

// Load state from localStorage or use defaults
const loadState = (): AppState => {
	const saved = localStorage.getItem(STORAGE_KEY);
	if (saved) {
		try {
			const parsed = JSON.parse(saved) as Partial<AppState>;
			return {
				activeChartType: parsed.activeChartType ?? 'cpu-gauge',
				interval: parsed.interval ?? 1000,
				chartSettings: parsed.chartSettings ?? structuredClone(DEFAULT_SETTINGS),
				containerSizes: parsed.containerSizes ?? {
					'cpu-gauge': {width: '100px', height: '500px'},
					'cpu-history': {width: '100%', height: '400px'},
				},
			};
		} catch (error) {
			console.error('Failed to parse saved state', error);
		}
	}
	return {
		activeChartType: 'cpu-gauge',
		interval: 1000,
		chartSettings: structuredClone(DEFAULT_SETTINGS),
		containerSizes: {
			'cpu-gauge': {width: '100px', height: '500px'},
			'cpu-history': {width: '100%', height: '400px'},
		},
	};
};

const state = loadState();

let currentChart: ChartInstance | undefined;
let intervalId: ReturnType<typeof setInterval> | undefined;
const data: DataPoint[] = [];

const chartHost = document.querySelector<HTMLElement>('#chart-host');
const settingsEditor = document.querySelector<HTMLTextAreaElement>('#settings-editor');
const intervalInput = document.querySelector<HTMLInputElement>('#update-interval');
const widthInput = document.querySelector<HTMLInputElement>('#container-width');
const heightInput = document.querySelector<HTMLInputElement>('#container-height');
const toggleButton = document.querySelector<HTMLButtonElement>('#toggle');
const dataDisplay = document.querySelector<HTMLDivElement>('#data-display');

const saveState = (): void => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

/**
 * Update UI inputs from state
 */
const syncInputs = (): void => {
	const currentSize = state.containerSizes[state.activeChartType];
	if (currentSize && widthInput && heightInput) {
		widthInput.value = currentSize.width;
		heightInput.value = currentSize.height;
	}
};

/**
 * Initialize selected chart
 */
const initChart = (): void => {
	if (!chartHost) return;

	if (currentChart) {
		currentChart.destroy();
		chartHost.innerHTML = '';
		chartHost.classList.remove('gauge-mode');
	}

	// Restore size
	const savedSize = state.containerSizes[state.activeChartType];
	if (savedSize) {
		chartHost.style.width = savedSize.width;
		chartHost.style.height = savedSize.height;
		syncInputs();
	}

	const settings = state.chartSettings[state.activeChartType] as Record<string, unknown>;

	switch (state.activeChartType) {
		case 'cpu-gauge': {
			chartHost.classList.add('gauge-mode');
			const canvas = document.createElement('canvas');
			canvas.style.width = '100%';
			canvas.style.height = '100%';
			chartHost.append(canvas);
			currentChart = new CPUGauge({
				canvas,
				...settings,
			});
			if (data.length > 0) {
				const lastPoint = data.at(-1);
				if (lastPoint) {
					currentChart.update(lastPoint.value);
				}
			}
			break;
		}
		case 'cpu-history': {
			const canvas = document.createElement('canvas');
			canvas.style.width = '100%';
			canvas.style.height = '100%';
			chartHost.append(canvas);
			currentChart = new CPUHistory({
				canvas,
				...settings,
			});
			for (const d of data) {
				currentChart.update(d);
			}
			break;
		}

		case 'nt-chart': {
			const canvas = document.createElement('canvas');
			canvas.style.width = '100%';
			canvas.style.height = '100%';
			chartHost.append(canvas);
			currentChart = new NTChart(canvas, settings);
			for (const d of data) {
				currentChart.setData([d]);
			}
			break;
		}
	}
};

if (chartHost) {
	/**
	 * Handle resize and save
	 */
	const resizeObserver = new ResizeObserver(() => {
		// We save the style width/height directly as they might be pixel values after resize
		state.containerSizes[state.activeChartType] = {
			width: chartHost.style.width,
			height: chartHost.style.height,
		};
		syncInputs();
		saveState();
	});
	resizeObserver.observe(chartHost);
}

/**
 * Handle manual size input
 */
const handleSizeInput = (): void => {
	if (!chartHost || !widthInput || !heightInput) return;
	const w = widthInput.value.trim();
	const h = heightInput.value.trim();

	if (w) chartHost.style.width = w;
	if (h) chartHost.style.height = h;

	state.containerSizes[state.activeChartType] = {
		width: chartHost.style.width,
		height: chartHost.style.height,
	};
	saveState();
};

/**
 * Update the data display in sidebar with latest value
 * @param point
 */
const updateDataDisplay = (point: DataPoint): void => {
	if (!dataDisplay) return;

	const date = new Date(point.timestamp * 1000);
	const timeStr = date.toLocaleTimeString('en-US', {hour12: false});
	const valueStr = point.value.toFixed(1);

	dataDisplay.innerHTML = `
		<div class="data-value">
			<span class="data-timestamp">${timeStr}</span>
			<span class="data-number">${valueStr}%</span>
		</div>
	`;
};

/**
 * Generate random data point
 */
function addDataPoint(): void {
	const now = Date.now() / 1000;
	// eslint-disable-next-line sonarjs/pseudo-random
	const value = Math.random() * 100;
	const point = {timestamp: now, value};
	data.push(point);

	if (data.length > 120) {
		data.shift();
	}

	updateDataDisplay(point);

	if (currentChart) {
		if (currentChart instanceof CPUGauge) {
			currentChart.update(point.value);
		} else if (currentChart instanceof CPUHistory) {
			currentChart.update(point);
		} else if (currentChart instanceof NTChart) {
			currentChart.setData([point]);
		}
	}
}

const updateInterval = (): void => {
	if (!intervalInput) return;
	state.interval = Math.max(50, Number.parseInt(intervalInput.value) || 1000);
	saveState();
	if (intervalId) {
		clearInterval(intervalId);
		intervalId = setInterval(addDataPoint, state.interval);
	}
};

const applySettings = (): void => {
	if (!settingsEditor) return;
	try {
		const newSettings = JSON.parse(settingsEditor.value) as Record<string, unknown>;
		state.chartSettings[state.activeChartType] = newSettings;
		saveState();
		initChart();
		settingsEditor.style.borderColor = '#444';
	} catch {
		settingsEditor.style.borderColor = 'var(--error-color)';
	}
};

// Event handlers
toggleButton?.addEventListener('click', () => {
	if (intervalId) {
		clearInterval(intervalId);
		intervalId = undefined;
		toggleButton.textContent = 'Start';
	} else {
		intervalId = setInterval(addDataPoint, state.interval);
		toggleButton.textContent = 'Stop';
	}
});

document.querySelector('#reset-config')?.addEventListener('click', () => {
	const defaultSettings = DEFAULT_SETTINGS[state.activeChartType];
	if (defaultSettings && settingsEditor) {
		state.chartSettings[state.activeChartType] = structuredClone(defaultSettings);
		settingsEditor.value = JSON.stringify(state.chartSettings[state.activeChartType], undefined, 2);
		saveState();
		initChart();
	}
});

settingsEditor?.addEventListener('input', applySettings);
intervalInput?.addEventListener('change', updateInterval);
widthInput?.addEventListener('change', handleSizeInput);
heightInput?.addEventListener('change', handleSizeInput);

for (const item of document.querySelectorAll('.nav-item')) {
	item.addEventListener('click', (event) => {
		const target = event.currentTarget as HTMLButtonElement;
		const chartType = target.dataset.chart;

		if (chartType) {
			for (const i of document.querySelectorAll('.nav-item')) {
				i.classList.remove('active');
			}
			target.classList.add('active');
			state.activeChartType = chartType;

			// Update editor content for the new chart type
			if (settingsEditor) {
				settingsEditor.value = JSON.stringify(state.chartSettings[state.activeChartType], undefined, 2);
			}

			saveState();
			initChart();
		}
	});
}

// Sync UI with state
if (intervalInput) intervalInput.value = state.interval.toString();
if (settingsEditor) settingsEditor.value = JSON.stringify(state.chartSettings[state.activeChartType], undefined, 2);
for (const item of document.querySelectorAll('.nav-item')) {
	const element = item as HTMLElement;
	element.classList.toggle('active', element.dataset.chart === state.activeChartType);
}

// Initialize
initChart();
