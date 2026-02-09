import {RealTimeGauge} from './lib/RealTimeGauge.ts';
import {HistoryChart} from './lib/HistoryChart.ts';
import {NTChart} from './lib/NTChart.ts';

type ChartInstance = RealTimeGauge | HistoryChart | NTChart;
type DataPoint = {timestamp: number; value: number};

type AppState = {
	activeChartType: string;
	interval: number;
	globalDebug: boolean;
	chartSettings: Record<string, unknown>;
	containerSizes: Record<string, {width: string; height: string; top: string; left: string}>;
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
	'nt-chart': {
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
		barColor: '#00ff00',
		backgroundColor: '#000000',
	},
};

const DEFAULT_INTERVAL = 1000;

const DEFAULT_CONTAINER_SIZES: Record<string, {width: string; height: string; top: string; left: string}> = {
	'cpu-gauge': {width: '400px', height: '300px', top: 'calc(50% - 150px)', left: 'calc(50% - 200px)'},
	'cpu-history': {width: '400px', height: '300px', top: 'calc(50% - 150px)', left: 'calc(50% - 200px)'},
	'nt-chart': {width: '400px', height: '300px', top: 'calc(50% - 150px)', left: 'calc(50% - 200px)'},
};

const STORAGE_KEY = 'cpu_chart_app_state';

const loadState = (): AppState => {
	const saved = localStorage.getItem(STORAGE_KEY);
	if (saved) {
		try {
			const parsed = JSON.parse(saved) as Partial<AppState>;
			return {
				activeChartType: parsed.activeChartType ?? 'cpu-gauge',
				interval: parsed.interval ?? DEFAULT_INTERVAL,
				globalDebug: parsed.globalDebug ?? false,
				chartSettings: parsed.chartSettings ?? structuredClone(DEFAULT_SETTINGS),
				containerSizes: parsed.containerSizes ?? structuredClone(DEFAULT_CONTAINER_SIZES),
			};
		} catch (error) {
			console.error('Failed to parse saved state', error);
		}
	}
	return {
		activeChartType: 'cpu-gauge',
		interval: DEFAULT_INTERVAL,
		globalDebug: false,
		chartSettings: structuredClone(DEFAULT_SETTINGS),
		containerSizes: structuredClone(DEFAULT_CONTAINER_SIZES),
	};
};

const state = loadState();

let currentChart: ChartInstance | undefined;
let intervalId: ReturnType<typeof setInterval> | undefined;
const data: DataPoint[] = [];
const chartHost = document.querySelector<HTMLElement>('#chart-host');
const settingsEditor = document.querySelector<HTMLTextAreaElement>('#settings-editor');
const intervalInput = document.querySelector<HTMLInputElement>('#update-interval');
const globalDebugInput = document.querySelector<HTMLInputElement>('#global-debug');
const widthInput = document.querySelector<HTMLInputElement>('#container-width');
const heightInput = document.querySelector<HTMLInputElement>('#container-height');
const toggleButton = document.querySelector<HTMLButtonElement>('#toggle');
const dataDisplay = document.querySelector<HTMLDivElement>('#data-display');

const saveState = (): void => {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const syncInputs = (): void => {
	const currentSize = state.containerSizes[state.activeChartType];
	if (currentSize) {
		if (widthInput) widthInput.value = currentSize.width;
		if (heightInput) heightInput.value = currentSize.height;
	}
	if (globalDebugInput) {
		globalDebugInput.checked = state.globalDebug;
	}
};

const initChart = (): void => {
	if (!chartHost) return;

	if (currentChart) {
		currentChart.destroy();
		chartHost.innerHTML = '';
		chartHost.classList.remove('gauge-mode');
	}

	const savedSize = state.containerSizes[state.activeChartType];
	if (savedSize) {
		chartHost.style.width = savedSize.width;
		chartHost.style.height = savedSize.height;
		chartHost.style.top = savedSize.top;
		chartHost.style.left = savedSize.left;
		syncInputs();
	}

	// Ensure debug flag is synced
	const baseSettings = state.chartSettings[state.activeChartType] as Record<string, unknown> & {debug?: boolean};
	baseSettings.debug = state.globalDebug;

	// Update editor if it's the current one
	if (settingsEditor) {
		settingsEditor.value = JSON.stringify(baseSettings, undefined, 2);
	}

	const settings = baseSettings;

	switch (state.activeChartType) {
		case 'cpu-gauge': {
			chartHost.classList.add('gauge-mode');
			const canvas = document.createElement('canvas');
			canvas.style.width = '100%';
			canvas.style.height = '100%';
			chartHost.append(canvas);
			currentChart = new RealTimeGauge(canvas, settings);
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
			currentChart = new HistoryChart(canvas, settings);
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
				currentChart.update(d);
			}
			break;
		}
	}
};

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const resizeVertical = (dyVal: number, adjustTop: boolean, minSize: number, startHeight: number, startTop: number, host: HTMLElement): void => {
	const newHeight = startHeight + dyVal;
	if (newHeight >= minSize) {
		host.style.height = `${newHeight}px`;
		if (adjustTop) {
			host.style.top = `${startTop - dyVal}px`;
		}
	}
};

const resizeHorizontal = (dxVal: number, adjustLeft: boolean, minSize: number, startWidth: number, startLeft: number, host: HTMLElement): void => {
	const newWidth = startWidth + dxVal;
	if (newWidth >= minSize) {
		host.style.width = `${newWidth}px`;
		if (adjustLeft) {
			host.style.left = `${startLeft - dxVal}px`;
		}
	}
};

const setupResizeHandles = (host: HTMLElement): void => {
	const handles: ResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
	let activeHandle: ResizeDirection | undefined;
	let startX = 0;
	let startY = 0;
	let startWidth = 0;
	let startHeight = 0;
	let startLeft = 0;
	let startTop = 0;
	const minSize = 150;

	for (const handle of handles) {
		const el = document.createElement('div');
		el.className = `resize-handle resize-handle-${handle}`;
		el.dataset.handle = handle;
		host.append(el);

		el.addEventListener('mousedown', (e) => {
			e.preventDefault();
			e.stopPropagation();
			activeHandle = handle;
			startX = e.clientX;
			startY = e.clientY;
			startWidth = host.offsetWidth;
			startHeight = host.offsetHeight;
			startLeft = host.offsetLeft;
			startTop = host.offsetTop;
			host.classList.add('resizing');
		});
	}

	const applyResize = (dx: number, dy: number): void => {
		if (!activeHandle) return;

		console.log(`[Debug Resize] Handle: ${activeHandle}, dx: ${dx}, dy: ${dy}`);
		console.log(`[Debug Resize] Start: ${startWidth}x${startHeight} at (${startLeft}, ${startTop})`);

		switch (activeHandle) {
			case 'n':
				resizeVertical(-dy, true, minSize, startHeight, startTop, host);
				break;
			case 's':
				resizeVertical(dy, false, minSize, startHeight, startTop, host);
				break;
			case 'e':
				resizeHorizontal(dx, false, minSize, startWidth, startLeft, host);
				break;
			case 'w':
				resizeHorizontal(-dx, true, minSize, startWidth, startLeft, host);
				break;
			case 'ne':
				resizeVertical(-dy, true, minSize, startHeight, startTop, host);
				resizeHorizontal(dx, false, minSize, startWidth, startLeft, host);
				break;
			case 'nw':
				resizeVertical(-dy, true, minSize, startHeight, startTop, host);
				resizeHorizontal(-dx, true, minSize, startWidth, startLeft, host);
				break;
			case 'se':
				resizeVertical(dy, false, minSize, startHeight, startTop, host);
				resizeHorizontal(dx, false, minSize, startWidth, startLeft, host);
				break;
			case 'sw':
				resizeVertical(dy, false, minSize, startHeight, startTop, host);
				resizeHorizontal(-dx, true, minSize, startWidth, startLeft, host);
				break;
			default:
				break;
		}
	};

	const endResize = (): void => {
		if (activeHandle) {
			activeHandle = undefined;
			host.classList.remove('resizing');
			state.containerSizes[state.activeChartType] = {
				width: host.style.width,
				height: host.style.height,
				top: host.style.top,
				left: host.style.left,
			};
			syncInputs();
			saveState();
		}
	};

	document.addEventListener('mousemove', (e) => {
		if (activeHandle) {
			applyResize(e.clientX - startX, e.clientY - startY);
		}
	});

	document.addEventListener('mouseup', endResize);

	const ro = new ResizeObserver(() => {
		if (!host.classList.contains('resizing')) {
			state.containerSizes[state.activeChartType] = {
				width: host.style.width,
				height: host.style.height,
				top: host.style.top,
				left: host.style.left,
			};
			syncInputs();
			saveState();
		}
	});
	ro.observe(host);
};

if (chartHost) {
	setupResizeHandles(chartHost);
}

const handleSizeInput = (): void => {
	if (!chartHost || !widthInput || !heightInput) return;
	const w = widthInput.value.trim();
	const h = heightInput.value.trim();

	if (w) chartHost.style.width = w;
	if (h) chartHost.style.height = h;

	state.containerSizes[state.activeChartType] = {
		width: chartHost.style.width,
		height: chartHost.style.height,
		top: chartHost.style.top,
		left: chartHost.style.left,
	};
	saveState();
};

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
		if (currentChart instanceof RealTimeGauge) {
			currentChart.update(point.value);
		} else if (currentChart instanceof HistoryChart) {
			currentChart.update(point);
		} else if (currentChart instanceof NTChart) {
			currentChart.update(point);
		}
	}
}

const updateInterval = (): void => {
	if (!intervalInput) return;
	state.interval = Math.max(50, Number.parseInt(intervalInput.value) || DEFAULT_INTERVAL);
	saveState();
	if (intervalId) {
		clearInterval(intervalId);
		intervalId = setInterval(addDataPoint, state.interval);
	}
};

const updateGlobalDebug = (): void => {
	if (!globalDebugInput) return;
	state.globalDebug = globalDebugInput.checked;

	// Also update the current chart settings to reflect this change immediately in the JSON view
	const currentSettings = state.chartSettings[state.activeChartType] as Record<string, unknown> & {debug?: boolean};
	currentSettings.debug = state.globalDebug;
	if (settingsEditor) {
		settingsEditor.value = JSON.stringify(currentSettings, undefined, 2);
	}

	saveState();
	initChart();
};

const applySettings = (): void => {
	if (!settingsEditor) return;
	try {
		const newSettings = JSON.parse(settingsEditor.value) as Record<string, unknown> & {debug?: boolean};
		state.chartSettings[state.activeChartType] = newSettings;

		// If user manually edits debug in JSON, should we update global toggle?
		// Probably yes for consistency.
		if (typeof newSettings.debug === 'boolean' && globalDebugInput) {
			state.globalDebug = newSettings.debug;
			globalDebugInput.checked = state.globalDebug;
		}

		saveState();
		initChart();
		settingsEditor.style.borderColor = '#444';
	} catch {
		settingsEditor.style.borderColor = 'var(--error-color)';
	}
};

toggleButton?.addEventListener('click', () => {
	if (intervalId) {
		clearInterval(intervalId);
		intervalId = undefined;
		toggleButton.textContent = 'Start';
		if (dataDisplay) {
			dataDisplay.innerHTML = '<span class="data-placeholder">No data yet</span>';
		}
	} else {
		intervalId = setInterval(addDataPoint, state.interval);
		toggleButton.textContent = 'Stop';
	}
});

document.querySelector('#reset-config')?.addEventListener('click', () => {
	if (intervalId) {
		clearInterval(intervalId);
		intervalId = undefined;
		if (toggleButton) toggleButton.textContent = 'Start';
	}

	// Remove all stored preferences from localStorage
	localStorage.removeItem(STORAGE_KEY);

	// Reset global state to initial defaults
	state.activeChartType = 'cpu-gauge';
	state.interval = DEFAULT_INTERVAL;
	state.globalDebug = false;
	state.chartSettings = structuredClone(DEFAULT_SETTINGS);
	state.containerSizes = structuredClone(DEFAULT_CONTAINER_SIZES);

	// Reset data array
	data.length = 0;

	// Reset UI components
	if (intervalInput) intervalInput.value = state.interval.toString();
	if (settingsEditor) settingsEditor.value = JSON.stringify(state.chartSettings[state.activeChartType], undefined, 2);

	const defaultSize = state.containerSizes[state.activeChartType];
	if (defaultSize && chartHost) {
		chartHost.style.width = defaultSize.width;
		chartHost.style.height = defaultSize.height;
		chartHost.style.top = defaultSize.top;
		chartHost.style.left = defaultSize.left;
	}

	if (dataDisplay) {
		dataDisplay.innerHTML = '<span class="data-placeholder">No data yet</span>';
	}

	// Update nav items
	for (const item of document.querySelectorAll('.nav-item')) {
		const element = item as HTMLElement;
		element.classList.toggle('active', element.dataset.chart === state.activeChartType);
	}

	syncInputs();
	initChart();
});

settingsEditor?.addEventListener('input', applySettings);
intervalInput?.addEventListener('change', updateInterval);
widthInput?.addEventListener('change', handleSizeInput);
heightInput?.addEventListener('change', handleSizeInput);
globalDebugInput?.addEventListener('change', updateGlobalDebug);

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

			if (settingsEditor) {
				settingsEditor.value = JSON.stringify(state.chartSettings[state.activeChartType], undefined, 2);
			}

			saveState();
			initChart();
		}
	});
}

if (intervalInput) intervalInput.value = state.interval.toString();
if (settingsEditor) settingsEditor.value = JSON.stringify(state.chartSettings[state.activeChartType], undefined, 2);
for (const item of document.querySelectorAll('.nav-item')) {
	const element = item as HTMLElement;
	element.classList.toggle('active', element.dataset.chart === state.activeChartType);
}

initChart();
