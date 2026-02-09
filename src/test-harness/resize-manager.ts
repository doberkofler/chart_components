import type {ContainerSize} from './types';
import {MIN_CONTAINER_SIZE} from './constants.ts';

/**
 * Direction in which a resize handle allows resizing
 */
export type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/**
 * Debug logging function that respects the debug flag
 *
 * @param debug - Whether debug output is enabled
 * @param args - Arguments to pass to console.log
 */
const debugLog = (debug: boolean, ...args: unknown[]): void => {
	// v8 ignore nextline
	if (debug) console.log(...args);
};

/**
 * Resizes a container vertically based on handle position and drag delta
 *
 * @param dyVal - Vertical delta in pixels (positive = grow)
 * @param adjustTop - Whether to adjust the top position (true for north handles)
 * @param minSize - Minimum allowed size in pixels
 * @param startHeight - Original container height at drag start
 * @param startTop - Original top position at drag start
 * @param host - The container element being resized
 */
export function resizeVertical(dyVal: number, adjustTop: boolean, minSize: number, startHeight: number, startTop: number, host: HTMLElement): void {
	const newHeight = startHeight + dyVal;
	if (newHeight >= minSize) {
		host.style.height = `${newHeight}px`;
		if (adjustTop) {
			host.style.top = `${startTop - dyVal}px`;
		}
	}
}

/**
 * Resizes a container horizontally based on handle position and drag delta
 *
 * @param dxVal - Horizontal delta in pixels (positive = grow)
 * @param adjustLeft - Whether to adjust the left position (true for west handles)
 * @param minSize - Minimum allowed size in pixels
 * @param startWidth - Original container width at drag start
 * @param startLeft - Original left position at drag start
 * @param host - The container element being resized
 */
export function resizeHorizontal(dxVal: number, adjustLeft: boolean, minSize: number, startWidth: number, startLeft: number, host: HTMLElement): void {
	const newWidth = startWidth + dxVal;
	if (newWidth >= minSize) {
		host.style.width = `${newWidth}px`;
		if (adjustLeft) {
			host.style.left = `${startLeft - dxVal}px`;
		}
	}
}

/**
 * Sets up resize handles on a container element with 8-directional resizing
 * Creates visual handles, manages drag events, and persists size changes
 *
 * @param host - The container element to add resize handles to
 * @param getState - Function that returns current state for active chart type and container sizes
 * @param debug - Whether debug logging is enabled
 * @returns Cleanup function that removes event listeners and disconnect observers
 */
export function setupResizeHandles(
	host: HTMLElement,
	getState: () => {activeChartType: string; containerSizes: Record<string, ContainerSize>},
	debug: boolean,
): () => void {
	const handles: ResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
	let activeHandle: ResizeDirection | undefined;
	let startX = 0;
	let startY = 0;
	let startWidth = 0;
	let startHeight = 0;
	let startLeft = 0;
	let startTop = 0;

	for (const handle of handles) {
		const el = document.createElement('div');
		el.className = `resize-handle resize-handle-${handle}`;
		el.dataset.handle = handle;
		host.append(el);

		el.addEventListener('mousedown', (e) => {
			e.preventDefault();
			e.stopPropagation();
			activeHandle = handle;
			startX = e.clientX;
			startY = e.clientY;
			startWidth = host.offsetWidth;
			startHeight = host.offsetHeight;
			startLeft = host.offsetLeft;
			startTop = host.offsetTop;
			host.classList.add('resizing');
		});
	}

	const applyResize = (dx: number, dy: number): void => {
		if (!activeHandle) return;

		// v8 ignore nextline
		debugLog(debug, `[Debug Resize] Handle: ${activeHandle}, dx: ${dx}, dy: ${dy}`);
		// v8 ignore nextline
		debugLog(debug, `[Debug Resize] Start: ${startWidth}x${startHeight} at (${startLeft}, ${startTop})`);

		switch (activeHandle) {
			case 'n':
				resizeVertical(-dy, true, MIN_CONTAINER_SIZE, startHeight, startTop, host);
				break;
			case 's':
				resizeVertical(dy, false, MIN_CONTAINER_SIZE, startHeight, startTop, host);
				break;
			case 'e':
				resizeHorizontal(dx, false, MIN_CONTAINER_SIZE, startWidth, startLeft, host);
				break;
			case 'w':
				resizeHorizontal(-dx, true, MIN_CONTAINER_SIZE, startWidth, startLeft, host);
				break;
			case 'ne':
				resizeVertical(-dy, true, MIN_CONTAINER_SIZE, startHeight, startTop, host);
				resizeHorizontal(dx, false, MIN_CONTAINER_SIZE, startWidth, startLeft, host);
				break;
			case 'nw':
				resizeVertical(-dy, true, MIN_CONTAINER_SIZE, startHeight, startTop, host);
				resizeHorizontal(-dx, true, MIN_CONTAINER_SIZE, startWidth, startLeft, host);
				break;
			case 'se':
				resizeVertical(dy, false, MIN_CONTAINER_SIZE, startHeight, startTop, host);
				resizeHorizontal(dx, false, MIN_CONTAINER_SIZE, startWidth, startLeft, host);
				break;
			case 'sw':
				resizeVertical(dy, false, MIN_CONTAINER_SIZE, startHeight, startTop, host);
				resizeHorizontal(-dx, true, MIN_CONTAINER_SIZE, startWidth, startLeft, host);
				break;
			default:
				break;
		}
	};

	const endResize = (): void => {
		if (activeHandle) {
			activeHandle = undefined;
			host.classList.remove('resizing');
			const state = getState();
			state.containerSizes[state.activeChartType] = {
				width: host.style.width,
				height: host.style.height,
				top: host.style.top,
				left: host.style.left,
			};
		}
	};

	const onMouseMove = (e: MouseEvent): void => {
		if (activeHandle) {
			applyResize(e.clientX - startX, e.clientY - startY);
		}
	};

	const onMouseUp = (): void => {
		endResize();
	};

	document.addEventListener('mousemove', onMouseMove);
	document.addEventListener('mouseup', onMouseUp);

	const ro = new ResizeObserver(() => {
		if (!host.classList.contains('resizing')) {
			const state = getState();
			state.containerSizes[state.activeChartType] = {
				width: host.style.width,
				height: host.style.height,
				top: host.style.top,
				left: host.style.left,
			};
		}
	});
	ro.observe(host);

	return () => {
		document.removeEventListener('mousemove', onMouseMove);
		document.removeEventListener('mouseup', onMouseUp);
		ro.disconnect();
		for (const el of host.querySelectorAll('.resize-handle')) {
			el.remove();
		}
	};
}
