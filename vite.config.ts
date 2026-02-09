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
			exclude: ['**/*.test.ts', '**/*.spec.ts'],
			provider: 'istanbul',
			reporter: ['text', 'json', 'html'],
			reportOnFailure: true,
			thresholds: {
				lines: 100,
				functions: 100,
				branches: 100,
				statements: 100,
			},
		},
		globals: true,
	},
});
