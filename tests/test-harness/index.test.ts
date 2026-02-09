import {describe, it, expect, beforeEach, afterEach} from 'vitest';
import {StateManager} from '../../src/test-harness/state';
import * as handlers from '../../src/test-harness/event-handlers';

describe('index', () => {
	beforeEach(() => {
		document.body.innerHTML = `
			<div id="chart-host"></div>
			<textarea id="settings-editor"></textarea>
			<input type="number" id="update-interval" />
			<input type="checkbox" id="global-debug" />
			<input type="text" id="container-width" />
			<input type="text" id="container-height" />
			<button id="toggle">Start</button>
			<div id="data-display"></div>
			<button id="reset-config">Reset</button>
			<button class="nav-item active" data-chart="cpu-gauge">Gauge</button>
			<button class="nav-item" data-chart="cpu-history">History</button>
			<button class="nav-item" data-chart="nt-chart">NT</button>
		`;
	});

	afterEach(() => {
		document.body.innerHTML = '';
		localStorage.clear();
	});

	describe('DOM elements', () => {
		it('should have all required DOM elements', () => {
			expect(document.querySelector('#chart-host')).toBeDefined();
			expect(document.querySelector('#settings-editor')).toBeDefined();
			expect(document.querySelector('#update-interval')).toBeDefined();
			expect(document.querySelector('#toggle')).toBeDefined();
			expect(document.querySelector('#data-display')).toBeDefined();
		});

		it('should have nav items for all chart types', () => {
			const navItems = document.querySelectorAll('.nav-item');
			expect(navItems.length).toBe(3);
		});
	});

	describe('StateManager integration', () => {
		it('should initialize with defaults', () => {
			const stateManager = new StateManager();
			expect(stateManager.state.activeChartType).toBe('cpu-gauge');
			expect(stateManager.state.interval).toBe(1000);
			expect(stateManager.state.globalDebug).toBe(false);
		});

		it('should sync inputs correctly', () => {
			const stateManager = new StateManager();
			// eslint-disable-next-line @typescript-eslint/non-nullable-type-assertion-style
			const widthInput = document.querySelector('#container-width') as HTMLInputElement;
			// eslint-disable-next-line @typescript-eslint/non-nullable-type-assertion-style
			const heightInput = document.querySelector('#container-height') as HTMLInputElement;
			// eslint-disable-next-line @typescript-eslint/non-nullable-type-assertion-style
			const globalDebugInput = document.querySelector('#global-debug') as HTMLInputElement;

			stateManager.syncInputs({
				widthInput,
				heightInput,
				globalDebugInput,
			});

			expect(widthInput.value).toBe('400px');
			expect(heightInput.value).toBe('300px');
			expect(globalDebugInput.checked).toBe(false);
		});
	});

	describe('event handler exports', () => {
		it('should export handleSizeInput', () => {
			expect(typeof handlers.handleSizeInput).toBe('function');
		});

		it('should export updateDataDisplay', () => {
			expect(typeof handlers.updateDataDisplay).toBe('function');
		});

		it('should export addDataPoint', () => {
			expect(typeof handlers.addDataPoint).toBe('function');
		});

		it('should export handleIntervalChange', () => {
			expect(typeof handlers.handleIntervalChange).toBe('function');
		});

		it('should export handleDebugToggle', () => {
			expect(typeof handlers.handleDebugToggle).toBe('function');
		});

		it('should export handleSettingsChange', () => {
			expect(typeof handlers.handleSettingsChange).toBe('function');
		});

		it('should export handleNavClick', () => {
			expect(typeof handlers.handleNavClick).toBe('function');
		});

		it('should export handleToggle', () => {
			expect(typeof handlers.handleToggle).toBe('function');
		});

		it('should export handleReset', () => {
			expect(typeof handlers.handleReset).toBe('function');
		});
	});
});
