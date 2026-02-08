import js from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import node from 'eslint-plugin-n';
import promise from 'eslint-plugin-promise';
import regexp from 'eslint-plugin-regexp';
import sonarjs from 'eslint-plugin-sonarjs';
import unicorn from 'eslint-plugin-unicorn';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	js.configs.recommended,
	...tseslint.configs.strictTypeChecked,
	...tseslint.configs.stylisticTypeChecked,
	jsdoc.configs['flat/recommended-error'],
	regexp.configs['flat/recommended'],
	unicorn.configs.recommended,
	sonarjs.configs.recommended,
	promise.configs['flat/recommended'],
	node.configs['flat/recommended-module'],
	{
		languageOptions: {
			parserOptions: {
				projectService: {
					allowDefaultProject: ['*.config.js'],
				},
				tsconfigRootDir: import.meta.dirname,
			},
		},
		linterOptions: {
			reportUnusedDisableDirectives: 'error',
			reportUnusedInlineConfigs: 'error',
		},
	},
	{
		files: ['**/*.ts'],
		rules: {
			'@typescript-eslint/consistent-type-definitions': ['error', 'type'],
			'@typescript-eslint/no-explicit-any': 'error',
			'@typescript-eslint/restrict-template-expressions': [
				'error',
				{
					allowNumber: true,
					allowBoolean: true,
					allowNullish: true,
				},
			],
			'@typescript-eslint/no-floating-promises': 'error',
			'@typescript-eslint/no-misused-promises': [
				'error',
				{
					checksVoidReturn: false,
				},
			],
			'@typescript-eslint/no-unused-vars': [
				'error',
				{
					argsIgnorePattern: 'Reference|_',
					caughtErrorsIgnorePattern: 'Reference|_',
					varsIgnorePattern: 'Reference|_',
				},
			],
			'jsdoc/no-types': 'error',
			'jsdoc/require-jsdoc': 'off',
			'jsdoc/require-param-description': 'off',
			'jsdoc/require-param-type': 'off',
			'jsdoc/require-returns': 'off',
			'jsdoc/require-returns-description': 'off',
			'jsdoc/require-returns-type': 'off',
			'jsdoc/tag-lines': 'off',
			'unicorn/filename-case': ['error', {case: 'kebabCase'}],
			'unicorn/import-style': 'off',
			'unicorn/prevent-abbreviations': 'off',
			'unicorn/switch-case-braces': 'off',
		},
	},
	{
		files: ['**/*.config.{js,ts}', 'tests/**/*.ts'],
		rules: {
			'n/no-unpublished-import': 'off',
		},
	},
	{
		files: ['tests/**/*.ts'],
		rules: {
			'promise/always-return': 'off',
		},
	},
	{
		files: ['eslint.config.js'],
		rules: {
			'sonarjs/deprecation': 'off',
			'@typescript-eslint/no-deprecated': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
		},
	},
	{
		ignores: ['node_modules/', 'coverage/', 'dist/'],
	},
);
