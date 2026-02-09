/* eslint-disable @typescript-eslint/unbound-method */
import {describe, it, expect, vi, beforeEach, afterEach} from 'vitest';
import type {StateManager} from '../../src/test-harness/state';
import type {DataPoint, ChartInstance} from '../../src/test-harness/types';
vi.mock('../../src/test-harness/chart-factory', () => ({
	updateChart: vi.fn(),
}));
import {
	handleSizeInput,
	updateDataDisplay,
	addDataPoint,
	handleIntervalChange,
	handleDebugToggle,
	handleSettingsChange,
	handleNavClick,
	handleToggle,
	handleReset,
} from '../../src/test-harness/event-handlers';

describe('event-handlers', () => {
	describe('handleSizeInput', () => {
		it('should update container dimensions from inputs', () => {
			const stateManager = {
				setContainerSize: vi.fn(),
				activeChartType: 'cpu-gauge',
			} as unknown as StateManager;

			const chartHost = document.createElement('div');
			const widthInput = document.createElement('input');
			widthInput.value = '500px';
			const heightInput = document.createElement('input');
			heightInput.value = '400px';

			handleSizeInput(stateManager, chartHost, widthInput, heightInput);

			expect(chartHost.style.width).toBe('500px');
			expect(chartHost.style.height).toBe('400px');
			expect(stateManager.setContainerSize).toHaveBeenCalled();
		});

		it('should handle empty width and height values', () => {
			const stateManager = {
				setContainerSize: vi.fn(),
				activeChartType: 'cpu-gauge',
			} as unknown as StateManager;

			const chartHost = document.createElement('div');
			chartHost.style.width = '300px';
			chartHost.style.height = '200px';
			const widthInput = document.createElement('input');
			widthInput.value = '';
			const heightInput = document.createElement('input');
			heightInput.value = '';

			handleSizeInput(stateManager, chartHost, widthInput, heightInput);

			expect(chartHost.style.width).toBe('300px');
			expect(chartHost.style.height).toBe('200px');
		});
	});

	describe('handleSettingsChange debug coverage', () => {
		it('should handle debug flag update', () => {
			const stateManager = {
				setChartSettings: vi.fn(),
				activeChartType: 'cpu-gauge',
				setGlobalDebug: vi.fn(),
			} as unknown as StateManager;

			const settingsEditor = document.createElement('textarea');
			settingsEditor.value = '{"debug": false}';
			const globalDebugInput = document.createElement('input');
			globalDebugInput.checked = true;
			const initChart = vi.fn();

			handleSettingsChange(stateManager, settingsEditor, globalDebugInput, initChart);

			expect(stateManager.setGlobalDebug).toHaveBeenCalledWith(false);
			expect(globalDebugInput.checked).toBe(false);
		});
	});

	describe('handleReset with manual loop control', () => {
		it('should stop data loop and reset button text', () => {
			const stateManager = {
				resetToDefaults: vi.fn(),
				interval: 1000,
				activeChartType: 'cpu-gauge',
				getChartSettings: vi.fn().mockReturnValue({}),
				getContainerSize: vi.fn().mockReturnValue(void 0),
				syncInputs: vi.fn(),
			} as unknown as StateManager;

			const chartHost = document.createElement('div');
			const intervalInput = document.createElement('input');
			const settingsEditor = document.createElement('textarea');
			const dataDisplay = document.createElement('div');
			const toggleButton = document.createElement('button');
			toggleButton.textContent = 'Stop';
			const stopDataLoop = vi.fn();
			const initChart = vi.fn();
			const data: DataPoint[] = [];

			handleReset(stateManager, chartHost, intervalInput, settingsEditor, dataDisplay, toggleButton, stopDataLoop, initChart, data);

			expect(stopDataLoop).toHaveBeenCalled();
			expect(toggleButton.textContent).toBe('Start');
		});
	});

	describe('updateDataDisplay edge cases', () => {
		it('should format and display data point', () => {
			const dataDisplay = document.createElement('div');
			const point: DataPoint = {timestamp: 1_700_000_000, value: 42.5};
			updateDataDisplay(point, dataDisplay);
			expect(dataDisplay.innerHTML).toContain('42.5%');
		});
	});

	describe('addDataPoint', () => {
		it('should add data point and update chart', () => {
			const data: DataPoint[] = [];
			const dataDisplay = document.createElement('div');
			const currentChart = undefined;

			const result = addDataPoint(data, currentChart, dataDisplay);

			expect(result).toBeDefined();
			expect(result.value).toBeGreaterThanOrEqual(0);
			expect(result.value).toBeLessThanOrEqual(100);
		});

		it('should shift data when length exceeds 120', () => {
			const data: DataPoint[] = Array.from({length: 120}, (_, i) => ({timestamp: i, value: i}));
			const dataDisplay = document.createElement('div');
			const currentChart = void 0;

			addDataPoint(data, currentChart, dataDisplay);

			expect(data.length).toBe(120);
			expect(data[0]?.timestamp).toBe(1);
		});

		it('should update chart when currentChart is provided', async () => {
			const {updateChart} = await import('../../src/test-harness/chart-factory');
			const data: DataPoint[] = [];
			const dataDisplay = document.createElement('div');
			const currentChart = {} as ChartInstance;

			addDataPoint(data, currentChart, dataDisplay);

			expect(updateChart).toHaveBeenCalled();
		});
	});

	describe('handleReset with manual loop control', () => {
		it('should stop data loop and reset button text', () => {
			const stateManager = {
				resetToDefaults: vi.fn(),
				interval: 1000,
				activeChartType: 'cpu-gauge',
				getChartSettings: vi.fn().mockReturnValue({}),
				getContainerSize: vi.fn().mockReturnValue(void 0),
				syncInputs: vi.fn(),
			} as unknown as StateManager;

			const chartHost = document.createElement('div');
			const intervalInput = document.createElement('input');
			const settingsEditor = document.createElement('textarea');
			const dataDisplay = document.createElement('div');
			const toggleButton = document.createElement('button');
			toggleButton.textContent = 'Stop';
			const stopDataLoop = vi.fn();
			const initChart = vi.fn();
			const data: DataPoint[] = [];

			handleReset(stateManager, chartHost, intervalInput, settingsEditor, dataDisplay, toggleButton, stopDataLoop, initChart, data);

			expect(stopDataLoop).toHaveBeenCalled();
			expect(toggleButton.textContent).toBe('Start');
		});
	});

	describe('handleIntervalChange', () => {
		it('should update interval and restart loop', () => {
			const stateManager = {
				setInterval: vi.fn(),
				state: {interval: 1000},
			} as unknown as StateManager;

			const intervalInput = document.createElement('input');
			intervalInput.value = '500';
			const startDataLoop = vi.fn();

			handleIntervalChange(stateManager, intervalInput, startDataLoop);

			expect(stateManager.setInterval).toHaveBeenCalledWith(500);
			expect(startDataLoop).toHaveBeenCalled();
		});

		it('should fallback to state interval when input is not a number', () => {
			const stateManager = {
				setInterval: vi.fn(),
				state: {interval: 1000},
			} as unknown as StateManager;

			const intervalInput = document.createElement('input');
			intervalInput.value = 'invalid';
			const startDataLoop = vi.fn();

			handleIntervalChange(stateManager, intervalInput, startDataLoop);

			expect(stateManager.setInterval).toHaveBeenCalledWith(1000);
			expect(startDataLoop).toHaveBeenCalled();
		});
	});

	describe('handleDebugToggle', () => {
		it('should update debug state and reinit chart', () => {
			const stateManager = {
				setGlobalDebug: vi.fn(),
				globalDebug: false,
				activeChartType: 'cpu-gauge',
				getChartSettings: vi.fn().mockReturnValue({}),
			} as unknown as StateManager;

			const globalDebugInput = document.createElement('input');
			globalDebugInput.checked = true;
			const settingsEditor = document.createElement('textarea');
			const initChart = vi.fn();

			handleDebugToggle(stateManager, globalDebugInput, settingsEditor, initChart);

			expect(stateManager.setGlobalDebug).toHaveBeenCalledWith(true);
			expect(initChart).toHaveBeenCalled();
		});
	});

	describe('handleSettingsChange', () => {
		it('should parse and apply settings', () => {
			const stateManager = {
				setChartSettings: vi.fn(),
				activeChartType: 'cpu-gauge',
				setGlobalDebug: vi.fn(),
			} as unknown as StateManager;

			const settingsEditor = document.createElement('textarea');
			settingsEditor.value = '{"backgroundColor": "#ff0000"}';
			const initChart = vi.fn();

			handleSettingsChange(stateManager, settingsEditor, void 0, initChart);

			expect(settingsEditor.style.borderColor).not.toBe('#444');
		});

		it('should update debug input when settings contain debug flag', () => {
			const stateManager = {
				setChartSettings: vi.fn(),
				activeChartType: 'cpu-gauge',
				setGlobalDebug: vi.fn(),
			} as unknown as StateManager;

			const settingsEditor = document.createElement('textarea');
			settingsEditor.value = '{"debug": true}';
			const globalDebugInput = document.createElement('input');
			const initChart = vi.fn();

			handleSettingsChange(stateManager, settingsEditor, globalDebugInput, initChart);

			expect(stateManager.setGlobalDebug).toHaveBeenCalledWith(true);
			expect(globalDebugInput.checked).toBe(true);
		});

		it('should handle invalid JSON gracefully', () => {
			const stateManager = {
				setChartSettings: vi.fn(),
				activeChartType: 'cpu-gauge',
				setGlobalDebug: vi.fn(),
			} as unknown as StateManager;

			const settingsEditor = document.createElement('textarea');
			settingsEditor.value = 'invalid json{';
			const initChart = vi.fn();

			handleSettingsChange(stateManager, settingsEditor, undefined, initChart);

			expect(settingsEditor.style.borderColor).toBe('var(--error-color)');
		});
	});

	describe('handleNavClick', () => {
		beforeEach(() => {
			const navItem1 = document.createElement('button');
			navItem1.className = 'nav-item active';
			navItem1.dataset.chart = 'cpu-gauge';
			document.body.append(navItem1);

			const navItem2 = document.createElement('button');
			navItem2.className = 'nav-item';
			navItem2.dataset.chart = 'nt-chart';
			document.body.append(navItem2);
		});

		afterEach(() => {
			document.body.innerHTML = '';
		});

		it('should switch chart type and update active classes', () => {
			const stateManager = {
				setActiveChartType: vi.fn(),
				activeChartType: 'cpu-gauge',
				getChartSettings: vi.fn().mockReturnValue({}),
			} as unknown as StateManager;

			const settingsEditor = document.createElement('textarea');
			const initChart = vi.fn();

			const target = document.createElement('button');
			target.dataset.chart = 'nt-chart';
			const event = {currentTarget: target} as unknown as Event;

			handleNavClick(event, stateManager, settingsEditor, initChart);

			expect(stateManager.setActiveChartType).toHaveBeenCalledWith('nt-chart');
			expect(initChart).toHaveBeenCalled();
		});

		it('should not switch chart type when dataset chart is undefined', () => {
			const stateManager = {
				setActiveChartType: vi.fn(),
				activeChartType: 'cpu-gauge',
				getChartSettings: vi.fn().mockReturnValue({}),
			} as unknown as StateManager;

			const settingsEditor = document.createElement('textarea');
			const initChart = vi.fn();

			const target = document.createElement('button');
			// No dataset.chart defined
			const event = {currentTarget: target} as unknown as Event;

			handleNavClick(event, stateManager, settingsEditor, initChart);

			expect(stateManager.setActiveChartType).not.toHaveBeenCalled();
			expect(initChart).not.toHaveBeenCalled();
		});
	});

	describe('handleToggle secondary', () => {
		it('should handle missing intervalId', () => {
			const stateManager = {} as StateManager;
			const toggleButton = document.createElement('button');
			const dataDisplay = document.createElement('div');
			const startDataLoop = vi.fn().mockReturnValue(123);
			const stopDataLoop = vi.fn();

			const result = handleToggle(stateManager, toggleButton, dataDisplay, void 0, startDataLoop, stopDataLoop);
			expect(result).toBe(123);
		});
	});

	describe('handleToggle', () => {
		it('should start loop when not running and return new interval id', () => {
			const stateManager = {} as StateManager;
			const toggleButton = document.createElement('button');
			toggleButton.textContent = 'Start';
			const dataDisplay = document.createElement('div');
			const mockIntervalId = setTimeout(() => {
				void 0;
			}, 1000) as unknown as ReturnType<typeof setInterval>;
			const startDataLoop = vi.fn().mockReturnValue(mockIntervalId);
			const stopDataLoop = vi.fn();

			const result = handleToggle(stateManager, toggleButton, dataDisplay, undefined, startDataLoop, stopDataLoop);

			expect(startDataLoop).toHaveBeenCalled();
			expect(toggleButton.textContent).toBe('Stop');
			expect(result).toBe(mockIntervalId);
		});

		it('should stop loop when running and return undefined', () => {
			const stateManager = {} as StateManager;
			const toggleButton = document.createElement('button');
			toggleButton.textContent = 'Stop';
			const dataDisplay = document.createElement('div');
			dataDisplay.innerHTML = '<span>test</span>';
			const startDataLoop = vi.fn();
			const stopDataLoop = vi.fn();
			const intervalId = setTimeout(() => {
				void 0;
			}, 1000) as unknown as ReturnType<typeof setInterval>;

			const result = handleToggle(stateManager, toggleButton, dataDisplay, intervalId, startDataLoop, stopDataLoop);

			expect(stopDataLoop).toHaveBeenCalled();
			expect(toggleButton.textContent).toBe('Start');
			expect(dataDisplay.innerHTML).toContain('data-placeholder');
			expect(result).toBeUndefined();
		});
	});

	describe('handleReset', () => {
		beforeEach(() => {
			const navItem1 = document.createElement('button');
			navItem1.className = 'nav-item';
			navItem1.dataset.chart = 'cpu-gauge';
			document.body.append(navItem1);

			const navItem2 = document.createElement('button');
			navItem2.className = 'nav-item';
			navItem2.dataset.chart = 'nt-chart';
			document.body.append(navItem2);

			const widthInput = document.createElement('input');
			widthInput.id = 'container-width';
			document.body.append(widthInput);

			const heightInput = document.createElement('input');
			heightInput.id = 'container-height';
			document.body.append(heightInput);

			const globalDebugInput = document.createElement('input');
			globalDebugInput.id = 'global-debug';
			document.body.append(globalDebugInput);
		});

		afterEach(() => {
			document.body.innerHTML = '';
		});

		it('should reset state to defaults', () => {
			const stateManager = {
				resetToDefaults: vi.fn(),
				interval: 1000,
				activeChartType: 'nt-chart',
				getChartSettings: vi.fn().mockReturnValue({}),
				getContainerSize: vi.fn().mockReturnValue({width: '400px', height: '300px', top: '0px', left: '0px'}),
				syncInputs: vi.fn(),
			} as unknown as StateManager;

			const chartHost = document.createElement('div');
			const intervalInput = document.createElement('input');
			const settingsEditor = document.createElement('textarea');
			const dataDisplay = document.createElement('div');
			const toggleButton = document.createElement('button');
			toggleButton.textContent = 'Stop';
			const stopDataLoop = vi.fn();
			const initChart = vi.fn();

			const data: DataPoint[] = [{timestamp: 1_234_567_890, value: 50}];
			handleReset(stateManager, chartHost, intervalInput, settingsEditor, dataDisplay, toggleButton, stopDataLoop, initChart, data);

			expect(stateManager.resetToDefaults).toHaveBeenCalled();
			expect(stopDataLoop).toHaveBeenCalled();
			expect(initChart).toHaveBeenCalled();
			expect(data.length).toBe(0);
			expect(toggleButton.textContent).toBe('Start');
		});

		it('should handle missing container size gracefully', () => {
			const stateManager = {
				resetToDefaults: vi.fn(),
				interval: 1000,
				activeChartType: 'cpu-gauge',
				getChartSettings: vi.fn().mockReturnValue({}),
				getContainerSize: vi.fn().mockReturnValue(void 0),
				syncInputs: vi.fn(),
			} as unknown as StateManager;

			const chartHost = document.createElement('div');
			chartHost.style.width = '500px';
			chartHost.style.height = '400px';
			const intervalInput = document.createElement('input');
			const settingsEditor = document.createElement('textarea');
			const dataDisplay = document.createElement('div');
			const toggleButton = document.createElement('button');
			toggleButton.textContent = 'Stop';
			const stopDataLoop = vi.fn();
			const initChart = vi.fn();

			const data: DataPoint[] = [];
			handleReset(stateManager, chartHost, intervalInput, settingsEditor, dataDisplay, toggleButton, stopDataLoop, initChart, data);

			expect(stateManager.resetToDefaults).toHaveBeenCalled();
			expect(chartHost.style.width).toBe('500px');
			expect(chartHost.style.height).toBe('400px');
		});
	});
});
