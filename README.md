# Windows Style Chart Component

Reusable, lightweight chart component that mimics the Windows Task Manager style. Built with TypeScript and HTML5 Canvas.

## Features

- **Real-time Visualization:** Smoothly updates with new data points.
- **Historical Data:** Displays a history of CPU usage over time.
- **Customizable:** Configure colors, grid lines, and update intervals.
- **High Performance:** Optimized canvas rendering for efficiency.
- **Zero Dependencies:** (Except for development tools) Lightweight and easy to integrate.
- **TypeScript Support:** Fully typed for excellent developer experience.

## Installation

```bash
npm install
```

## Usage

Import the `NTChart` component and initialize it with an HTML Canvas element.

```typescript
import { NTChart } from './src/NTChart';

const canvas = document.getElementById('myCanvas') as HTMLCanvasElement;
const chart = new NTChart(canvas);

// Update with new data (0-100)
chart.update(45);
```

## Development

### Prerequisites

- Node.js >= 24.0.0

### Scripts

- **Development Server:** `npm run dev`
- **Build:** `npm run build`
- **Test:** `npm run test`
- **Lint:** `npm run lint`
- **Format:** `npm run format`
- **Type Check:** `npm run typecheck`
- **CI Check:** `npm run ci` (Runs typecheck, lint, format check, and tests)

## Project Structure

- `src/`: Source code for the chart components.
- `tests/`: Unit and integration tests.
- `dist/`: Compiled output.

## License

MIT © Dieter Oberkofler
