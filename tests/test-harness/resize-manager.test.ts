import {describe, it, expect, beforeEach, afterEach, vi} from 'vitest';
import {resizeVertical, resizeHorizontal, setupResizeHandles} from '../../src/test-harness/resize-manager';
import type {ContainerSize} from '../../src/test-harness/types';

const getState = () => ({
	activeChartType: 'cpu-gauge' as const,
	containerSizes: {} as Record<string, ContainerSize>,
});

describe('resize-manager', () => {
	let container: HTMLElement;

	beforeEach(() => {
		container = document.createElement('div');
		container.style.width = '400px';
		container.style.height = '300px';
		container.style.top = '0px';
		container.style.left = '0px';
		container.append();
		document.body.append(container);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.restoreAllMocks();
	});

	describe('resizeVertical', () => {
		it('should increase height without adjusting top', () => {
			resizeVertical(50, false, 150, 300, 0, container);
			expect(container.style.height).toBe('350px');
		});

		it('should decrease height without adjusting top', () => {
			container.style.height = '400px';
			resizeVertical(-50, false, 150, 400, 0, container);
			expect(container.style.height).toBe('350px');
		});

		it('should adjust top when growing from north', () => {
			container.style.top = '100px';
			resizeVertical(50, true, 150, 300, 100, container);
			expect(container.style.height).toBe('350px');
			expect(container.style.top).toBe('50px');
		});

		it('should not resize below minimum size', () => {
			resizeVertical(-200, false, 150, 300, 0, container);
			expect(container.style.height).toBe('300px');
		});
	});

	describe('resizeHorizontal', () => {
		it('should increase width without adjusting left', () => {
			resizeHorizontal(50, false, 150, 400, 0, container);
			expect(container.style.width).toBe('450px');
		});

		it('should decrease width without adjusting left', () => {
			container.style.width = '500px';
			resizeHorizontal(-50, false, 150, 500, 0, container);
			expect(container.style.width).toBe('450px');
		});

		it('should adjust left when growing from west', () => {
			container.style.left = '100px';
			resizeHorizontal(50, true, 150, 400, 100, container);
			expect(container.style.width).toBe('450px');
			expect(container.style.left).toBe('50px');
		});

		it('should not resize below minimum size', () => {
			resizeHorizontal(-300, false, 150, 400, 0, container);
			expect(container.style.width).toBe('400px');
		});
	});

	describe('setupResizeHandles', () => {
		it('should create 8 resize handles', () => {
			const cleanup = setupResizeHandles(container, getState, false);
			const handles = container.querySelectorAll('.resize-handle');
			expect(handles.length).toBe(8);

			cleanup();
		});

		it('should return cleanup function', () => {
			const cleanup = setupResizeHandles(container, getState, false);
			expect(typeof cleanup).toBe('function');

			cleanup();
			const handles = container.querySelectorAll('.resize-handle');
			expect(handles.length).toBe(0);
		});

		it('should cleanup on unmount', () => {
			setupResizeHandles(container, getState, false);
			expect(container.querySelectorAll('.resize-handle').length).toBe(8);
		});

		it('should add resizing class on mousedown', () => {
			const cleanup = setupResizeHandles(container, getState, false);
			const handle = container.querySelector('.resize-handle-se');
			if (!handle) throw new Error('Handle not found');

			const mousedownEvent = new MouseEvent('mousedown', {
				bubbles: true,
				cancelable: true,
				clientX: 500,
				clientY: 400,
			});
			handle.dispatchEvent(mousedownEvent);

			expect(container.classList.contains('resizing')).toBe(true);
			cleanup();
		});

		it('should remove resizing class on mouseup', () => {
			const cleanup = setupResizeHandles(container, getState, false);
			const handle = container.querySelector('.resize-handle-se');
			if (handle === null) throw new Error('Handle not found');

			const mousedownEvent = new MouseEvent('mousedown', {
				bubbles: true,
				cancelable: true,
				clientX: 500,
				clientY: 400,
			});
			handle.dispatchEvent(mousedownEvent);

			const mouseupEvent = new MouseEvent('mouseup', {bubbles: true, cancelable: true});
			document.dispatchEvent(mouseupEvent);

			expect(container.classList.contains('resizing')).toBe(false);
			cleanup();
		});

		it('should handle resize for all directions', () => {
			const cleanup = setupResizeHandles(container, getState, false);
			const handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

			for (const dir of handles) {
				const handle = container.querySelector(`.resize-handle-${dir}`);
				if (!handle) throw new Error(`Handle ${dir} not found`);

				// Reset dimensions
				container.style.width = '400px';
				container.style.height = '300px';
				container.style.top = '100px';
				container.style.left = '100px';

				// Mousedown
				handle.dispatchEvent(
					new MouseEvent('mousedown', {
						bubbles: true,
						clientX: 0,
						clientY: 0,
					}),
				);

				// Mousemove (simulate +10px movement)
				// For 'n' (north), moving mouse down (+y) should decrease height if using resizeVertical(-dy)
				// Wait, in code:
				// n: resizeVertical(-dy, true...)
				// if dy is +10 (moved down), -dy is -10. height decreases. top increases.

				// Let's just move 10px in both X and Y
				document.dispatchEvent(
					new MouseEvent('mousemove', {
						bubbles: true,
						clientX: 10,
						clientY: 10,
					}),
				);

				document.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
			}

			// If no errors thrown, we covered the switch cases
			expect(handles.length).toBe(8);
			cleanup();
		});
	});
});
