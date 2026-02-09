/* istanbul ignore file */
import type {ChartInstance, DataPoint} from './types';
import {StateManager} from './state';
import {createChart, destroyChart} from './chart-factory';
import {setupResizeHandles} from './resize-manager';
import * as handlers from './event-handlers';

const chartHost = document.querySelector<HTMLElement>('#chart-host');
const settingsEditor = document.querySelector<HTMLTextAreaElement>('#settings-editor');
const intervalInput = document.querySelector<HTMLInputElement>('#update-interval');
const globalDebugInput = document.querySelector<HTMLInputElement>('#global-debug');
const widthInput = document.querySelector<HTMLInputElement>('#container-width');
const heightInput = document.querySelector<HTMLInputElement>('#container-height');
const toggleButton = document.querySelector<HTMLButtonElement>('#toggle');
const dataDisplay = document.querySelector<HTMLDivElement>('#data-display');

const stateManager = new StateManager();

let currentChart: ChartInstance | undefined;
let intervalId: ReturnType<typeof setInterval> | undefined;
const data: DataPoint[] = [];

const stopDataLoop = (): void => {
	if (intervalId) {
		clearInterval(intervalId);
		intervalId = undefined;
	}
};

const startDataLoop = (): ReturnType<typeof setInterval> | undefined => {
	stopDataLoop();
	if (dataDisplay) {
		return setInterval(() => {
			handlers.addDataPoint(data, currentChart, dataDisplay);
		}, stateManager.interval);
	}
	return undefined;
};

const initChart = (): void => {
	if (!chartHost) return;

	destroyChart(currentChart, chartHost);

	const savedSize = stateManager.getContainerSize(stateManager.activeChartType);
	if (savedSize) {
		chartHost.style.width = savedSize.width;
		chartHost.style.height = savedSize.height;
		chartHost.style.top = savedSize.top;
		chartHost.style.left = savedSize.left;
		stateManager.syncInputs({
			widthInput,
			heightInput,
			globalDebugInput,
		});
	}

	const currentSettings = stateManager.getChartSettings(stateManager.activeChartType);
	currentSettings.debug = stateManager.globalDebug;
	if (settingsEditor) {
		settingsEditor.value = JSON.stringify(currentSettings, undefined, 2);
	}

	currentChart = createChart(stateManager.activeChartType, chartHost, currentSettings, data);
};

let cleanupResize: (() => void) | undefined;

if (chartHost) {
	cleanupResize = setupResizeHandles(
		chartHost,
		() => ({
			activeChartType: stateManager.activeChartType,
			containerSizes: stateManager.state.containerSizes,
		}),
		stateManager.globalDebug,
	);
}

stateManager.onChange(() => {
	if (cleanupResize && chartHost) {
		cleanupResize();
		cleanupResize = setupResizeHandles(
			chartHost,
			() => ({
				activeChartType: stateManager.activeChartType,
				containerSizes: stateManager.state.containerSizes,
			}),
			stateManager.globalDebug,
		);
	}
});

if (toggleButton) {
	toggleButton.addEventListener('click', () => {
		if (dataDisplay) {
			intervalId = handlers.handleToggle(stateManager, toggleButton, dataDisplay, intervalId, startDataLoop, stopDataLoop);
		}
	});
}

document.querySelector('#reset-config')?.addEventListener('click', () => {
	intervalId = undefined;
	if (chartHost && intervalInput && settingsEditor && dataDisplay && toggleButton) {
		handlers.handleReset(stateManager, chartHost, intervalInput, settingsEditor, dataDisplay, toggleButton, stopDataLoop, initChart, data);
	}
});

if (settingsEditor) {
	settingsEditor.addEventListener('input', () => {
		handlers.handleSettingsChange(stateManager, settingsEditor, globalDebugInput ?? undefined, initChart);
	});
}

if (intervalInput) {
	intervalInput.addEventListener('change', () => {
		handlers.handleIntervalChange(stateManager, intervalInput, startDataLoop);
	});
}

if (widthInput && heightInput && chartHost) {
	widthInput.addEventListener('change', () => {
		handlers.handleSizeInput(stateManager, chartHost, widthInput, heightInput);
	});
}

if (heightInput && widthInput && chartHost) {
	heightInput.addEventListener('change', () => {
		handlers.handleSizeInput(stateManager, chartHost, widthInput, heightInput);
	});
}

if (globalDebugInput && settingsEditor) {
	globalDebugInput.addEventListener('change', () => {
		handlers.handleDebugToggle(stateManager, globalDebugInput, settingsEditor, initChart);
	});
}

for (const item of document.querySelectorAll('.nav-item')) {
	item.addEventListener('click', (event) => {
		if (settingsEditor) {
			handlers.handleNavClick(event, stateManager, settingsEditor, initChart);
		}
	});
}

if (intervalInput) {
	intervalInput.value = stateManager.interval.toString();
}

if (settingsEditor) {
	settingsEditor.value = JSON.stringify(stateManager.getChartSettings(stateManager.activeChartType), undefined, 2);
}

for (const item of document.querySelectorAll('.nav-item')) {
	const element = item as HTMLElement;
	element.classList.toggle('active', element.dataset.chart === stateManager.activeChartType);
}

initChart();
