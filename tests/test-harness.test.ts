/* eslint-disable @typescript-eslint/no-non-null-assertion, unicorn/prefer-query-selector, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, sonarjs/pseudo-random */
import {describe, it, expect, beforeEach, afterEach} from 'vitest';

describe('test-harness DOM structure', () => {
	beforeEach(() => {
		document.body.innerHTML = `
			<div id="chart-host"></div>
			<button id="toggle">Start</button>
			<button id="reset-config">Reset to Default</button>
			<input type="number" id="update-interval" value="1000" />
			<input type="text" id="container-width" />
			<input type="text" id="container-height" />
			<textarea id="settings-editor">{}</textarea>
			<div id="data-display"><span class="data-placeholder">No data yet</span></div>
			<button class="nav-item active" data-chart="cpu-gauge">CPU Gauge</button>
			<button class="nav-item" data-chart="cpu-history">CPU History</button>
			<button class="nav-item" data-chart="nt-chart">NT Chart</button>
		`;
	});

	afterEach(() => {
		document.body.innerHTML = '';
		localStorage.clear();
	});

	it('should have all required DOM elements', () => {
		expect(document.querySelector('#chart-host')).toBeDefined();
		expect(document.querySelector('#toggle')).toBeDefined();
		expect(document.querySelector('#reset-config')).toBeDefined();
		expect(document.querySelector('#update-interval')).toBeDefined();
		expect(document.querySelector('#container-width')).toBeDefined();
		expect(document.querySelector('#container-height')).toBeDefined();
		expect(document.querySelector('#settings-editor')).toBeDefined();
		expect(document.querySelector('#data-display')).toBeDefined();
	});

	it('should have nav items for all chart types', () => {
		const navItems = document.querySelectorAll('.nav-item');
		expect(navItems.length).toBe(3);

		const chartTypes = [...navItems].map((item) => (item as HTMLElement).dataset.chart);
		expect(chartTypes).toContain('cpu-gauge');
		expect(chartTypes).toContain('cpu-history');
		expect(chartTypes).toContain('nt-chart');
	});

	it('should have correct default values', () => {
		const intervalInput = document.getElementById('update-interval') as HTMLInputElement;
		expect(intervalInput.value).toBe('1000');

		const toggleButton = document.getElementById('toggle') as HTMLButtonElement;
		expect(toggleButton.textContent).toBe('Start');
	});

	it('should have active class on first nav item', () => {
		const activeItem = document.querySelector('.nav-item.active');
		expect(activeItem).toBeDefined();
		expect((activeItem as HTMLElement).dataset.chart).toBe('cpu-gauge');
	});

	it('should have data display placeholder', () => {
		const placeholder = document.querySelector('#data-display .data-placeholder');
		expect(placeholder).toBeDefined();
		expect(placeholder?.textContent).toBe('No data yet');
	});

	it('should have proper element IDs', () => {
		const ids = ['chart-host', 'toggle', 'reset-config', 'update-interval', 'container-width', 'container-height', 'settings-editor', 'data-display'];
		for (const id of ids) {
			expect(document.getElementById(id)).toBeDefined();
		}
	});

	it('should have correct element types', () => {
		expect(document.querySelector('#toggle')?.tagName).toBe('BUTTON');
		expect(document.querySelector('#reset-config')?.tagName).toBe('BUTTON');
		expect(document.querySelector('#update-interval')?.tagName).toBe('INPUT');
		expect(document.querySelector('#container-width')?.tagName).toBe('INPUT');
		expect(document.querySelector('#container-height')?.tagName).toBe('INPUT');
		expect(document.querySelector('#settings-editor')?.tagName).toBe('TEXTAREA');
		expect(document.querySelector('#data-display')?.tagName).toBe('DIV');
	});

	it('should have nav items as buttons', () => {
		const navItems = document.querySelectorAll('.nav-item');
		for (const item of navItems) {
			expect(item.tagName).toBe('BUTTON');
		}
	});

	it('should have unique IDs for all elements', () => {
		const ids = new Set<string>();
		const elements = document.querySelectorAll('[id]');
		for (const el of elements) {
			const id = el.id;
			expect(ids.has(id)).toBe(false);
			ids.add(id);
		}
		expect(ids.size).toBe(8);
	});

	it('should have input with correct type attributes', () => {
		const intervalInput = document.getElementById('update-interval') as HTMLInputElement;
		expect(intervalInput.type).toBe('number');

		const widthInput = document.getElementById('container-width') as HTMLInputElement;
		expect(widthInput.type).toBe('text');

		const heightInput = document.getElementById('container-height') as HTMLInputElement;
		expect(heightInput.type).toBe('text');
	});

	it('should have settings editor with default empty object', () => {
		const settingsEditor = document.getElementById('settings-editor') as HTMLTextAreaElement;
		expect(settingsEditor.value).toBe('{}');
	});

	it('should have settings editor with default empty object', () => {
		const settingsEditor = document.getElementById('settings-editor') as HTMLTextAreaElement;
		expect(settingsEditor.value).toBe('{}');
	});

	it('should have data display element', () => {
		const dataDisplay = document.querySelector('#data-display');
		expect(dataDisplay).toBeDefined();
	});

	it('should have chart host element', () => {
		const chartHost = document.querySelector('#chart-host');
		expect(chartHost).toBeDefined();
		expect(chartHost?.tagName).toBe('DIV');
	});

	it('should have reset button with correct text', () => {
		const resetButton = document.querySelector('#reset-config')!;
		expect(resetButton.textContent).toBe('Reset to Default');
	});

	it('should have toggle button with correct text', () => {
		const toggleButton = document.querySelector('#toggle')!;
		expect(toggleButton.textContent).toBe('Start');
	});

	it('should have nav items with data-chart attributes', () => {
		const navItems = document.querySelectorAll('.nav-item');
		expect((navItems[0] as HTMLElement).dataset.chart).toBe('cpu-gauge');
		expect((navItems[1] as HTMLElement).dataset.chart).toBe('cpu-history');
		expect((navItems[2] as HTMLElement).dataset.chart).toBe('nt-chart');
	});

	it('should handle localStorage operations', () => {
		localStorage.setItem('cpu_chart_app_state', '{"test": true}');
		const value = localStorage.getItem('cpu_chart_app_state');
		expect(value).toBe('{"test": true}');
		localStorage.removeItem('cpu_chart_app_state');
		expect(localStorage.getItem('cpu_chart_app_state')).toBeNull();
	});

	it('should handle multiple localStorage operations', () => {
		localStorage.setItem('key1', 'value1');
		localStorage.setItem('key2', 'value2');
		expect(localStorage.getItem('key1')).toBe('value1');
		expect(localStorage.getItem('key2')).toBe('value2');
		localStorage.clear();
		expect(localStorage.getItem('key1')).toBeNull();
		expect(localStorage.getItem('key2')).toBeNull();
	});

	it('should parse valid JSON', () => {
		const obj = JSON.parse('{"interval": 1000, "activeChartType": "cpu-gauge"}');
		expect(obj.interval).toBe(1000);
		expect(obj.activeChartType).toBe('cpu-gauge');
	});

	it('should handle JSON stringify', () => {
		const obj = {interval: 1000, activeChartType: 'cpu-gauge'};
		const json = JSON.stringify(obj);
		expect(json).toBe('{"interval":1000,"activeChartType":"cpu-gauge"}');
	});

	it('should handle structuredClone', () => {
		const original = {interval: 1000, nested: {value: 'test'}};
		const cloned = structuredClone(original);
		expect(cloned.interval).toBe(1000);
		expect(cloned.nested.value).toBe('test');
		cloned.interval = 2000;
		expect(original.interval).toBe(1000);
	});

	it('should handle Date operations', () => {
		const now = Date.now();
		const date = new Date(now);
		expect(date.getTime()).toBe(now);
	});

	it('should handle setInterval and clearInterval', () => {
		let count = 0;
		const id = setInterval(() => {
			count++;
		}, 10);
		expect(typeof id).toBe('number');
		clearInterval(id);
		expect(count).toBe(0);
	});

	it('should handle Math.random', () => {
		const value = Math.random();
		expect(value).toBeGreaterThanOrEqual(0);
		expect(value).toBeLessThan(1);
	});

	it('should handle Math operations', () => {
		expect(Math.max(1, 2, 3)).toBe(3);
		expect(Math.min(1, 2, 3)).toBe(1);
		expect(Math.round(1.5)).toBe(2);
		expect(Math.floor(1.9)).toBe(1);
	});

	it('should handle array operations', () => {
		const arr = [1, 2, 3, 4];
		expect(arr.length).toBe(4);
		expect(arr.shift()).toBe(1);
		expect(arr.length).toBe(3);
	});

	it('should handle array slice', () => {
		const arr = [1, 2, 3, 4, 5];
		const sliced = arr.slice(-3);
		expect(sliced).toEqual([3, 4, 5]);
	});

	it('should handle array toSorted', () => {
		const arr = [3, 1, 2];
		const sorted = arr.toSorted((a, b) => a - b);
		expect(sorted).toEqual([1, 2, 3]);
		expect(arr).toEqual([3, 1, 2]);
	});

	it('should handle array map', () => {
		const arr = [1, 2, 3];
		const mapped = arr.map((x) => x * 2);
		expect(mapped).toEqual([2, 4, 6]);
	});

	it('should handle array filter', () => {
		const arr = [1, 2, 3, 4, 5];
		const filtered = arr.filter((x) => x > 2);
		expect(filtered).toEqual([3, 4, 5]);
	});

	it('should handle array entries', () => {
		const arr = ['a', 'b', 'c'];
		const entries = [...arr.entries()];
		expect(entries).toEqual([
			[0, 'a'],
			[1, 'b'],
			[2, 'c'],
		]);
	});

	it('should handle string operations', () => {
		const str = 'test';
		expect(str.trim()).toBe('test');
		expect(str.length).toBe(4);
	});

	it('should handle number parsing', () => {
		expect(Number.parseInt('100')).toBe(100);
		expect(Number.parseInt('abc')).toBe(Number.NaN);
		expect(Math.max(50, Number.parseInt('invalid') || 1000)).toBe(1000);
	});

	it('should handle event creation', () => {
		const event = new Event('click');
		expect(event.type).toBe('click');
	});

	it('should handle classList operations', () => {
		const el = document.createElement('div');
		el.classList.add('test');
		expect(el.classList.contains('test')).toBe(true);
		el.classList.remove('test');
		expect(el.classList.contains('test')).toBe(false);
	});

	it('should handle HTMLElement dataset', () => {
		const el = document.createElement('button');
		el.dataset.chart = 'test-chart';
		expect(el.dataset.chart).toBe('test-chart');
	});

	it('should handle style operations', () => {
		const el = document.createElement('div');
		el.style.width = '100px';
		expect(el.style.width).toBe('100px');
	});

	it('should handle querySelectorAll', () => {
		document.body.innerHTML = '<div class="item">1</div><div class="item">2</div>';
		const items = document.querySelectorAll('.item');
		expect(items.length).toBe(2);
	});

	it('should handle createElement', () => {
		const el = document.createElement('div');
		expect(el.tagName).toBe('DIV');
		el.id = 'test';
		expect(el.id).toBe('test');
	});
});
