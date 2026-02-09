# Agent Guide - Windows Style CPU Usage Chart Component

This document provides instructions for agentic coding agents operating in this repository. Follow these guidelines to maintain code quality and consistency.

## Commands

### Build & Typecheck
- **Typecheck:** `npm run typecheck` (Runs `tsc --noEmit`)
- **Build:** `npm run build` (Vite build + typecheck)
- **Preview build:** `npm run preview`

### Lint & Format
- **Lint:** `npm run lint` (Runs `eslint --no-cache .`)
- **Format:** `npm run format` (Runs `prettier --write .`)
- **Check Format:** `npm run format:check`

### Test
This project uses **Vitest** for testing.
- **Run all tests:** `npm run test`
- **Run a single test file:** `npx vitest run path/to/file.test.ts`
- **Watch mode:** `npx vitest path/to/file.test.ts`
- **Coverage:** `npm run test:coverage`
- **UI Mode:** `npm run test:ui`
- **100% Coverage Required:** All tests must maintain 100% statement coverage. CI will fail if coverage drops below 100%.

### CI/CD
- **Full Check:** `npm run ci` runs typechecking, linting, format checks, and tests with coverage. Ensure this passes before submitting.

---

## Code Style Guidelines

### Types & Naming
- **Use `type` instead of `interface`:** Strictly enforced by ESLint (`@typescript-eslint/consistent-type-definitions`).
- **Naming Conventions:**
  - Files: `kebab-case.ts` (e.g., `chart.ts`).
  - Classes: `PascalCase` (e.g., `NTChart`).
  - Variables/Functions: `camelCase`.
  - Private members: Prefix with `_` (e.g., `private _resize()`).
  - Constants: `UPPER_SNAKE_CASE` or `camelCase` for values.
- **Strict Typing:** Avoid `any`. The project uses `strictTypeChecked` and `stylisticTypeChecked` rules.
- **Unused Variables:** Prefix unused variables or arguments with `_` or `Reference` to satisfy linting rules.

### Imports
- **ES Modules:** The project uses `"type": "module"` in package.json.
- **Organization:** Group standard library imports first, followed by third-party, then local modules.
- **Sort imports:** Prettier handles import sorting automatically.

### Formatting
- **Prettier Configuration** (`.prettierrc.json`):
  - `printWidth`: 160 characters
  - `useTabs`: true (tabs for indentation)
  - `singleQuote`: true (single quotes preferred)
  - `bracketSpacing`: false (no spaces inside object literals)
  - `endOfLine`: auto
- **Line endings:** Let Git handle line endings automatically (`endOfLine: auto`).
- **No comments:** Do not add comments unless explicitly requested by the user.

### TypeScript Strictness
The project enforces strict TypeScript settings (`tsconfig.json`):
- `strict: true` (enables all strict type-checking options)
- `noImplicitAny: true`
- `strictNullChecks: true`
- `noUncheckedIndexedAccess: true`
- `useUnknownInCatchVariables: true`
- `noUnusedLocals: true`
- `noUnusedParameters: true`
- `exactOptionalPropertyTypes: true`

### Error Handling
- Throw descriptive `Error` objects for unexpected states (e.g., `throw new Error('Failed to get 2D context')`).
- Use `try...catch` for async operations or potentially failing DOM APIs.
- Handle promise rejections properly (`@typescript-eslint/no-floating-promises` is enforced).

### JSDoc
- Use JSDoc for classes and public methods.
- Omit types in JSDoc (`jsdoc/no-types` is enabled) as they are redundant with TypeScript.
- Focus on describing *why* and *what* the parameters do.
- Keep descriptions concise and meaningful.

---

## Architecture

### Component Structure
- **Core Logic:** The main chart logic resides in `src/cpu-chart.ts` (internal module).
- **Public API:** `src/NTChart.ts` exports the `NTChart` class for public use.
- **Sub-components:** `src/RealTimeGauge.ts` and `src/HistoryChart.ts` for specialized rendering.

### Canvas Rendering
- Uses HTML5 Canvas API for rendering.
- **High-DPI support:** Scale the context with `devicePixelRatio` for sharp rendering on retina displays.
- **Device pixel ratio formula:** `width * devicePixelRatio` for canvas dimensions and context scaling.

### DOM Integration
- `NTChart` takes an existing `HTMLCanvasElement` (not a container div).
- The class manages the canvas element but does not create it.

---

## Testing Patterns

### Test Files
- Location: `tests/` directory with the `.test.ts` suffix.
- Naming: `ComponentName.test.ts` (e.g., `NTChart.test.ts`).

### Test Setup
- Use `vitest` for unit and component testing.
- DOM mocking: `vitest-canvas-mock` is available for canvas-related tests.
- JSDOM is configured for DOM manipulation tests.

### DOM Tests
- Ensure proper cleanup after each test: `document.body.innerHTML = ''` in `afterEach`.
- Reset timers/mocks between tests if using time-dependent code.

### Testing Private Members
- Access private class members using: `(instance as unknown as AnyType)` to bypass TypeScript visibility checks.
- Example: `(chart as unknown as { _resize: () => void })._resize()`

### Mocking
- Use `vi.spyOn` for method spying.
- Use `vi.mock` for module mocking.
- Mock native APIs (e.g., `requestAnimationFrame`, `devicePixelRatio`) as needed.

---

## ESLint Configuration

### Key Rules Enforced
- `@typescript-eslint/consistent-type-definitions`: Use `type` over `interface`
- `@typescript-eslint/no-explicit-any`: No `any` type allowed
- `@typescript-eslint/no-unused-vars`: Variables must be used or prefixed with `_`
- `jsdoc/no-types`: Omit types in JSDoc comments
- `promise/always-return`: Ensure promises always return in test files

### Ignored Patterns
- `node_modules/`, `coverage/`, `dist/` directories are ignored by ESLint
- Config files and test files have some rules relaxed

---

## Cursor/Copilot Rules
(No specific `.cursorrules`, `.cursor/rules/`, or `.github/copilot-instructions.md` were found in this repository. Follow the guidelines above.)

---

## Development Notes

### Node Version
- Requires Node.js >= 24.0.0

### Project Structure
```
├── src/
│   ├── NTChart.ts          # Main exported class
│   ├── RealTimeGauge.ts    # Real-time gauge component
│   ├── HistoryChart.ts     # History chart component
│   └── test-harness.ts     # Testing utilities
├── tests/
│   ├── NTChart.test.ts
│   ├── RealTimeGauge.test.ts
│   └── HistoryChart.test.ts
├── dist/                   # Build output (generated)
├── coverage/               # Test coverage (generated)
├── eslint.config.js
├── tsconfig.json
├── .prettierrc.json
└── vite.config.ts
```

### Quick Reference
- Run full CI check: `npm run ci`
- Fix formatting: `npm run format`
- Add new feature: Create component in `src/`, tests in `tests/`, export from `NTChart.ts`
