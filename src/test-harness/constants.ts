import type {AppState, ContainerSize} from './types';

/**
 * LocalStorage key used to persist application state
 */
export const STORAGE_KEY = 'cpu_chart_app_state';

/**
 * Default update interval in milliseconds
 */
export const DEFAULT_INTERVAL = 1000;

/**
 * Minimum container size in pixels for resize operations
 */
export const MIN_CONTAINER_SIZE = 150;

/**
 * Default chart settings for each chart type
 * These are applied when no saved settings exist in localStorage
 */
export const DEFAULT_SETTINGS: AppState['chartSettings'] = {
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

/**
 * Default container dimensions for each chart type
 * Used when no saved dimensions exist in localStorage
 */
export const DEFAULT_CONTAINER_SIZES: Record<string, ContainerSize> = {
	'cpu-gauge': {width: '400px', height: '300px', top: 'calc(50% - 150px)', left: 'calc(50% - 200px)'},
	'cpu-history': {width: '400px', height: '300px', top: 'calc(50% - 150px)', left: 'calc(50% - 200px)'},
	'nt-chart': {width: '400px', height: '300px', top: 'calc(50% - 150px)', left: 'calc(50% - 200px)'},
};
