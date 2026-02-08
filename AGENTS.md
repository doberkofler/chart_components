# Agent Guide - Windows Style CPU Usage Chart Component

This document provides instructions for agentic coding agents operating in this repository.

## Commands

### Build & Typecheck
- **Typecheck:** `npm run typecheck` (Runs `tsc --noEmit`)
- **Build:** `npm run build` (Vite build + typecheck)

### Lint & Format
- **Lint:** `npm run lint` (Runs `eslint --no-cache .`)
- **Format:** `npm run format` (Runs `prettier --write .`)
- **Check Format:** `npm run format:check`

### Test
This project uses **Vitest**.
- **Run all tests:** `npm run test`
- **Run a single test file:** `npx vitest run path/to/file.test.ts`
- **Watch mode:** `npx vitest path/to/file.test.ts`
- **Coverage:** `npm run test:coverage`
- **UI Mode:** `npm run test:ui`

---

## Code Style Guidelines

### Types & Naming
- **Use `type` instead of `interface`:** Strictly enforced by ESLint (`@typescript-eslint/consistent-type-definitions`).
- **Naming Conventions:**
  - Files: `kebab-case.ts` (e.g., `chart.ts`).
  - Classes: `PascalCase` (e.g., `NTChart`).
  - Variables/Functions: `camelCase`.
  - Private members: Prefix with `_` (e.g., `private _resize()`).
- **Strict Typing:** Avoid `any`. The project uses `strictTypeChecked` and `stylisticTypeChecked` rules.
- **Unused Variables:** Prefix unused variables or arguments with `_` or `Reference` to satisfy linting rules.

### Imports
- **ES Modules:** The project uses `"type": "module"`.
- **Organization:** Group standard library imports first, followed by third-party, then local modules.

### Formatting
- **Prettier:** Managed via `.prettierrc.json` (or defaults).
- **Indentation:** Tabs are used for indentation.
- **Quotes:** Single quotes preferred.

### Error Handling
- Throw descriptive `Error` objects for unexpected states (e.g., `throw new Error('Failed to get 2D context')`).
- Use `try...catch` for async operations or potentially failing DOM APIs.

### JSDoc
- Use JSDoc for classes and public methods.
- Omit types in JSDoc (`jsdoc/no-types` is enabled) as they are redundant with TypeScript.
- Focus on describing *why* and *what* the parameters do.

### Architecture
- **Component Logic:** The core logic resides in `src/cpu-chart.ts`.
- **Canvas Rendering:** Uses HTML5 Canvas API. Ensure high-DPI support by scaling the context with `devicePixelRatio`.
- **DOM:** `NTChart` takes an existing `HTMLCanvasElement` (not a container).

---

## Testing Patterns
- Test files are located in the `tests/` directory with the `.test.ts` suffix.
- Use `vitest` for unit and component testing.
- For DOM-related tests, ensure proper cleanup after each test (e.g., `document.body.innerHTML = ''` in `afterEach`).
- When testing private class members, use `(instance as unknown as AnyType)` to bypass TypeScript visibility checks.
- Mocking: Use `vi.spyOn` and `vi.mock` for dependencies and native APIs.

## CI/CD
- **Full Check:** `npm run ci` runs typechecking, linting, formatting checks, and tests with coverage. Ensure this passes before submitting.

---

## Cursor/Copilot Rules
(No specific `.cursorrules`, `.cursor/rules/`, or `.github/copilot-instructions.md` were found in this repository. Follow the guidelines above.)
