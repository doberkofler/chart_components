import {describe, it, expect} from 'vitest';
import {ContainerSizeSchema, ChartTypeSchema, AppStateSchema, type ContainerSize, type ChartType, type AppState} from '../../src/test-harness/types';

const createValidState = (overrides: Partial<AppState> = {}): AppState => ({
	activeChartType: 'cpu-gauge',
	interval: 1000,
	globalDebug: false,
	chartSettings: {
		'cpu-gauge': {backgroundColor: '#000000'},
	},
	containerSizes: {
		'cpu-gauge': {
			width: '400px',
			height: '300px',
			top: 'calc(50% - 150px)',
			left: 'calc(50% - 200px)',
		},
	},
	...overrides,
});

describe('ContainerSizeSchema', () => {
	it('should validate a correct container size object', () => {
		const validSize: ContainerSize = {
			width: '400px',
			height: '300px',
			top: 'calc(50% - 150px)',
			left: 'calc(50% - 200px)',
		};
		const result = ContainerSizeSchema.safeParse(validSize);
		expect(result.success).toBe(true);
	});

	it('should reject missing required properties', () => {
		const invalidSize = {
			width: '400px',
			height: '300px',
		};
		const result = ContainerSizeSchema.safeParse(invalidSize);
		expect(result.success).toBe(false);
	});

	it('should reject non-string values', () => {
		const invalidSize = {
			width: 400,
			height: '300px',
			top: 'calc(50% - 150px)',
			left: 'calc(50% - 200px)',
		};
		const result = ContainerSizeSchema.safeParse(invalidSize);
		expect(result.success).toBe(false);
	});

	it('should accept empty strings', () => {
		const validSize = {
			width: '',
			height: '300px',
			top: 'calc(50% - 150px)',
			left: 'calc(50% - 200px)',
		};
		const result = ContainerSizeSchema.safeParse(validSize);
		expect(result.success).toBe(true);
	});
});

describe('ChartTypeSchema', () => {
	it('should validate cpu-gauge', () => {
		const result = ChartTypeSchema.safeParse('cpu-gauge');
		expect(result.success).toBe(true);
		expect(result.data).toBe('cpu-gauge');
	});

	it('should validate cpu-history', () => {
		const result = ChartTypeSchema.safeParse('cpu-history');
		expect(result.success).toBe(true);
		expect(result.data).toBe('cpu-history');
	});

	it('should validate nt-chart', () => {
		const result = ChartTypeSchema.safeParse('nt-chart');
		expect(result.success).toBe(true);
		expect(result.data).toBe('nt-chart');
	});

	it('should reject invalid chart types', () => {
		const result = ChartTypeSchema.safeParse('invalid-chart');
		expect(result.success).toBe(false);
	});

	it('should reject numbers', () => {
		const result = ChartTypeSchema.safeParse(123);
		expect(result.success).toBe(false);
	});
});

describe('AppStateSchema', () => {
	it('should validate a correct app state', () => {
		const state = createValidState();
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(true);
	});

	it('should validate all valid chart types', () => {
		const chartTypes: ChartType[] = ['cpu-gauge', 'cpu-history', 'nt-chart'];
		for (const chartType of chartTypes) {
			const state = createValidState({activeChartType: chartType});
			const result = AppStateSchema.safeParse(state);
			expect(result.success).toBe(true);
		}
	});

	it('should reject negative interval', () => {
		const state = createValidState({interval: -100});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(false);
	});

	it('should reject zero interval', () => {
		const state = createValidState({interval: 0});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(false);
	});

	it('should accept positive interval', () => {
		const state = createValidState({interval: 100});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(true);
	});

	it('should reject non-boolean globalDebug', () => {
		const state = createValidState({globalDebug: 'true' as unknown as boolean});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(false);
	});

	it('should accept empty chartSettings', () => {
		const state = createValidState({chartSettings: {}});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(true);
	});

	it('should accept complex chart settings', () => {
		const state = createValidState({
			chartSettings: {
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
			},
		});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(true);
	});

	it('should accept nested container sizes', () => {
		const state = createValidState({
			containerSizes: {
				'cpu-gauge': {width: '400px', height: '300px', top: '0px', left: '0px'},
				'cpu-history': {width: '500px', height: '400px', top: '10px', left: '10px'},
				'nt-chart': {width: '600px', height: '500px', top: '20px', left: '20px'},
			},
		});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(true);
	});

	it('should reject invalid nested container size', () => {
		const state = createValidState({
			containerSizes: {
				'cpu-gauge': {width: '400px', height: '300px', top: '0px', left: '0px'},
				'cpu-history': {width: 123 as unknown as string, height: '400px', top: '10px', left: '10px'},
			},
		});
		const result = AppStateSchema.safeParse(state);
		expect(result.success).toBe(false);
	});
});
