# Gate Queue Sim

Estimate gate count and waiting times from a repeatable arrival pattern or your own queue data.

[Interactive demo](https://takumi-dev.github.io/gate-queue-sim/) · [Examples](example/) · [API](src/index.ts) · [日本語](README.ja.md) · [MIT](LICENSE)

来場分布と受付秒数から待ち時間と必要ゲート数を試算します。

## How many gates keep 95% of waits under two minutes?

Hold the visitor count constant and change early to burst. Compare the suggested gates with the p95 wait for your current lanes. All times use seconds.

**Expected result** — 8 gates to meet the two-minute p95 target for this trace.

## Install

Use an ESM project with Git and Node.js 22+. The Git install runs the TypeScript build. There are no runtime dependencies.

```sh
npm install github:takumi-dev/gate-queue-sim#v0.1.0
```

To try it without installing anything, open [docs/index.html](docs/index.html) locally in a browser.

## Quick start

```ts
import { arrivals, simulateGates, requiredGates } from 'gate-queue-sim';

const visitorCount = 450;
const serviceSeconds = 12;
const gateCount = 4;
const profile = 'early';
const line = arrivals({
  visitors: visitorCount,
  windowSec: 900,
  serviceSec: serviceSeconds,
  profile,
  seed: 42,
});
const result = simulateGates(line, gateCount);
const needed = requiredGates(line, 120);
console.log(result);
```

## Replay measured service times with a hard wait limit

```ts
import { simulateGates, requiredGates } from 'gate-queue-sim';
const observed = [
  { arrivalSec: 0, serviceSec: 25 },
  { arrivalSec: 1, serviceSec: 3 },
];
const lanes = requiredGates(observed, 10, 'max', 4);
if (lanes === null || simulateGates(observed, lanes).maxWaitSec > 10)
  throw Error('Plan exceeds target');
```

## API and limits

`arrivals` · `simulateGates` · `requiredGates`

Use integer seconds from a common origin. Choose steady, uniform, early or burst, or supply arrivalSec and serviceSec per person. One FIFO queue feeds identical always-open gates. Low gate numbers break ties. p95 uses nearest rank. requiredGates uses binary search, accepts max as an alternative and returns null if the cap is insufficient. Model multiple seeds before staffing an event. Estimates omit walking, outages and lane switching.

| Setting | Behavior |
|---|---|
| `profile` | Use steady spacing, uniform random times, an early rush or one simultaneous burst. |
| `seed` | Unsigned 32-bit seed. Defaults to 1. |

## Development

Run the following from a clean checkout.

```sh
npm ci
npm test
npm run check:examples
npm run example
npm pack --dry-run
```

The [playground](docs/index.html) bundles the library and the [main example](example/main.ts). Run `npm run build` after edits. See [contributing](CONTRIBUTING.md) for test and privacy guidelines.

The generated TypeScript declarations include usage examples. CI type-checks the examples and executes both sample programs.
