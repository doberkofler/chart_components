import type {AppState, ContainerSize, ChartType} from './types';
import {AppStateSchema} from './types.ts';
import {DEFAULT_INTERVAL, MIN_CONTAINER_SIZE, DEFAULT_SETTINGS, DEFAULT_CONTAINER_SIZES, STORAGE_KEY} from './constants.ts';

/**
 * Callback type for state change notifications
 */
export type StateChangeCallback = (state: Readonly<AppState>) => void;

/**
 * Manages application state with localStorage persistence and Zod validation
 *
 * Provides load/save operations, input synchronization, and change notifications.
 * Falls back to defaults when parsing fails or no saved state exists.
 */
export class StateManager {
	private _state: AppState;

	private _callbacks: Set<StateChangeCallback> = new Set<StateChangeCallback>();

	/**
	 * Creates a new StateManager instance
	 * Automatically loads state from localStorage or uses defaults
	 */
	constructor() {
		this._state = this._loadState();
	}

	/**
	 * Loads state from localStorage with Zod validation
	 * Falls back to defaults if parsing fails
	 *
	 * @returns The validated application state
	 */
	private _loadState(): AppState {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (saved) {
			try {
				const parsed: unknown = JSON.parse(saved);
				const result = AppStateSchema.safeParse(parsed);
				if (result.success) {
					return result.data;
				}
			} catch {
				console.warn('Failed to parse saved state, using defaults');
			}
		}
		return this._createDefaultState();
	}

	/**
	 * Creates a default application state with all default values
	 *
	 * @returns A new default state object
	 */
	private _createDefaultState(): AppState {
		return {
			activeChartType: 'cpu-gauge',
			interval: DEFAULT_INTERVAL,
			globalDebug: false,
			chartSettings: structuredClone(DEFAULT_SETTINGS),
			containerSizes: structuredClone(DEFAULT_CONTAINER_SIZES),
		};
	}

	/**
	 * Persists current state to localStorage
	 */
	saveState(): void {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(this._state));
	}

	/**
	 * Synchronizes UI input controls with current state values
	 *
	 * @param inputs - Object containing references to input elements
	 * @param inputs.widthInput - Width input element
	 * @param inputs.heightInput - Height input element
	 * @param inputs.globalDebugInput - Global debug checkbox
	 */
	syncInputs(inputs: {widthInput: HTMLInputElement | null; heightInput: HTMLInputElement | null; globalDebugInput: HTMLInputElement | null}): void {
		const {widthInput, heightInput, globalDebugInput} = inputs;
		const currentSize = this._state.containerSizes[this._state.activeChartType];
		if (currentSize) {
			if (widthInput) widthInput.value = currentSize.width;
			if (heightInput) heightInput.value = currentSize.height;
		}
		if (globalDebugInput) {
			globalDebugInput.checked = this._state.globalDebug;
		}
	}

	/**
	 * Gets the current application state (read-only)
	 */
	get state(): Readonly<AppState> {
		return this._state;
	}

	/**
	 * Gets the current active chart type
	 */
	get activeChartType(): ChartType {
		return this._state.activeChartType;
	}

	/**
	 * Sets the active chart type and persists state
	 *
	 * @param chartType - The chart type to activate
	 */
	setActiveChartType(chartType: ChartType): void {
		this._state.activeChartType = chartType;
		this.saveState();
		this._notifyChange();
	}

	/**
	 * Gets the current update interval in milliseconds
	 */
	get interval(): number {
		return this._state.interval;
	}

	/**
	 * Sets the update interval with minimum constraint
	 *
	 * @param interval - New interval value in milliseconds
	 */
	setInterval(interval: number): void {
		this._state.interval = Math.max(50, interval);
		this.saveState();
		this._notifyChange();
	}

	/**
	 * Gets the global debug flag state
	 */
	get globalDebug(): boolean {
		return this._state.globalDebug;
	}

	/**
	 * Sets the global debug flag
	 *
	 * @param debug - Whether debug mode is enabled
	 */
	setGlobalDebug(debug: boolean): void {
		this._state.globalDebug = debug;
		this.saveState();
		this._notifyChange();
	}

	/**
	 * Gets settings for a specific chart type
	 *
	 * @param chartType - The chart type to get settings for
	 * @returns The chart settings object
	 */
	getChartSettings(chartType: string): Record<string, unknown> {
		const settings = this._state.chartSettings[chartType];
		if (settings && typeof settings === 'object' && !Array.isArray(settings)) {
			return settings as Record<string, unknown>;
		}
		return {};
	}

	/**
	 * Sets settings for a specific chart type and persists state
	 *
	 * @param chartType - The chart type to update settings for
	 * @param settings - The new settings object
	 */
	setChartSettings(chartType: string, settings: Record<string, unknown>): void {
		if (!this._state.chartSettings[chartType] || typeof this._state.chartSettings[chartType] !== 'object') {
			this._state.chartSettings[chartType] = {};
		}
		this._state.chartSettings[chartType] = {...(this._state.chartSettings[chartType] as object), ...settings};
		this.saveState();
		this._notifyChange();
	}

	/**
	 * Gets container size for a specific chart type
	 *
	 * @param chartType - The chart type to get size for
	 * @returns The container size object
	 */
	getContainerSize(chartType: string): ContainerSize | undefined {
		return this._state.containerSizes[chartType];
	}

	/**
	 * Sets container size for a specific chart type and persists state
	 *
	 * @param chartType - The chart type to update size for
	 * @param size - The new container size object
	 */
	setContainerSize(chartType: string, size: ContainerSize): void {
		this._state.containerSizes[chartType] = size;
		this.saveState();
		this._notifyChange();
	}

	/**
	 * Updates the current chart's container size from host element styles
	 *
	 * @param host - The host element to read styles from
	 */
	updateCurrentContainerSizeFromHost(host: HTMLElement): void {
		const chartType = this._state.activeChartType;
		this._state.containerSizes[chartType] = {
			width: host.style.width,
			height: host.style.height,
			top: host.style.top,
			left: host.style.left,
		};
		this.saveState();
		this._notifyChange();
	}

	/**
	 * Resets all state to defaults and clears localStorage
	 */
	resetToDefaults(): void {
		localStorage.removeItem(STORAGE_KEY);
		this._state = this._createDefaultState();
		this._notifyChange();
	}

	/**
	 * Registers a callback to be notified on state changes
	 *
	 * @param callback - Function to call when state changes
	 */
	onChange(callback: StateChangeCallback): () => void {
		this._callbacks.add(callback);
		return () => {
			this._callbacks.delete(callback);
		};
	}

	/**
	 * Notifies all registered callbacks of state change
	 */
	private _notifyChange(): void {
		for (const callback of this._callbacks) {
			callback(this._state);
		}
	}

	/**
	 * Gets the minimum container size constant
	 */
	static get MIN_CONTAINER_SIZE(): number {
		return MIN_CONTAINER_SIZE;
	}
}
