import {z} from 'zod';
import type {RealTimeGauge} from '../lib/RealTimeGauge.ts';
import type {HistoryChart} from '../lib/HistoryChart.ts';
import type {NTChart} from '../lib/NTChart.ts';

/**
 * Validates container dimension object with width, height, top, and left properties
 */
export const ContainerSizeSchema = z.object({
	width: z.string(),
	height: z.string(),
	top: z.string(),
	left: z.string(),
});

/**
 * Validates chart type enumeration
 */
export const ChartTypeSchema = z.enum(['cpu-gauge', 'cpu-history', 'nt-chart']);

/**
 * Validates the complete application state structure
 */
export const AppStateSchema = z.object({
	activeChartType: ChartTypeSchema,
	interval: z.number().positive(),
	globalDebug: z.boolean(),
	chartSettings: z.record(z.string(), z.unknown()),
	containerSizes: z.record(
		z.string(),
		z.strictObject({
			width: z.string(),
			height: z.string(),
			top: z.string(),
			left: z.string(),
		}),
	),
});

/**
 * Container size dimensions type
 */
export type ContainerSize = z.infer<typeof ContainerSizeSchema>;

/**
 * Chart type enumeration
 */
export type ChartType = z.infer<typeof ChartTypeSchema>;

/**
 * Application state type
 */
export type AppState = z.infer<typeof AppStateSchema>;

/**
 * Single data point with timestamp and value
 */
export type DataPoint = {
	timestamp: number;
	value: number;
};

/**
 * Union type of all chart instances supported by the test harness
 */
export type ChartInstance = RealTimeGauge | HistoryChart | NTChart;
