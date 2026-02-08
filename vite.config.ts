import {resolve} from 'node:path';
import {defineConfig} from 'vitest/config';
import dts from 'vite-plugin-dts';
import {playwright} from '@vitest/browser-playwright';

export default defineConfig({
	resolve: {
		alias: {
			'@/': new URL('src/', import.meta.url).pathname,
		},
	},
	plugins: [
		dts({
			include: ['src'],
			insertTypesEntry: true,
		}),
	],
	build: {
		lib: {
			entry: resolve(__dirname, 'src/lib/NTChart.ts'),
			name: 'NTChart',
			fileName: 'chart',
			formats: ['es'],
		},
		rollupOptions: {
			external: [],
			output: {
				globals: {},
			},
		},
	},
	server: {
		open: true,
	},
	test: {
		browser: {
			enabled: true,
			headless: true,
			instances: [
				{
					browser: 'chromium',
					provider: playwright({}),
				},
			],
		},
		coverage: {
			include: ['src/**/*.ts'],
			exclude: ['src/test-harness.ts'],
			provider: 'istanbul',
			thresholds: {
				branches: 90,
				functions: 100,
				lines: 100,
				statements: 100,
			},
		},
		globals: true,
	},
});
