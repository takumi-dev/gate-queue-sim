# Gate Queue Sim

Gate Queue Sim estimates how long people will wait in a single line serving several gates. Supply arrivals and service times to compare gate counts or find the minimum that meets your target in TypeScript.

[Interactive demo](https://takumi-dev.github.io/gate-queue-sim/) · [Use cases](#who-can-use-it) · [Quick start](#quick-start) · [Examples](example/) · [API](src/index.ts) · [日本語](README.ja.md) · [MIT](LICENSE)

## Example · How many gates keep 95% of 450 visitors within a two-minute wait?

Each gate serves one visitor in 12 seconds. The next person goes to the first free gate. Compare a rush early in a 15-minute window with everyone arriving at once. The target is for **at least 95% to start service within 120 seconds**.

![An early rush needs eight gates for a 116-second p95 wait. Simultaneous arrivals need 39 gates for 120 seconds.](docs/gate-count.png)

For the early rush, the 95th percentile wait (`p95WaitSec`) drops from 152 seconds at seven gates to **116 seconds at eight**. With simultaneous arrivals it drops from 132 seconds at 38 gates to **120 seconds at 39**. These minimums apply to the sample arrivals generated with `seed: 42`.

In the [demo](https://takumi-dev.github.io/gate-queue-sim/), select **Compare early and burst arrivals**. Check how many gates to add to the four already open.

Save [docs/index.html](docs/index.html) to try it offline. Select **Copy code** to get the TypeScript example with your settings.

## Who can use it?

| Who | Use case |
|---|---|
| Event companies | Compare opening rushes with staggered admission slots. |
| Municipal offices | Estimate how many counters to open on busy application days. |
| Amusement parks | Estimate the queue when several shuttle buses arrive together. |
| Stadium operators | Vary bag check times to compare screening lane requirements. |
| Retailers | Estimate how much extra checkouts shorten the queue during a sale. |

## Install

Use an ESM project with Git and Node.js 22+. The Git install runs the TypeScript build. There are no runtime dependencies.

```sh
npm install github:takumi-dev/gate-queue-sim#v0.1.0
```

To try it without installing anything, open [docs/index.html](docs/index.html) locally in a browser.

To install from a checkout, run `npm ci` and `npm pack` in the repository. In your app, run `npm install /path/to/gate-queue-sim-0.1.0.tgz`.

## Quick start

**Generate arrivals with `arrivals` → estimate the current wait with `simulateGates` → plan extra gates with `requiredGates`**

For 450 arrivals over 15 minutes, check the current 95th percentile wait in seconds and the number of extra gates to open.

Save the code as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The final `// =>` shows the expected output.

```ts
import { arrivals, simulateGates, requiredGates } from 'gate-queue-sim';

// 1. Choose the visitor count, seconds per check-in and current gate count.
const visitorCount = 450;
const serviceSeconds = 12;
const gateCount = 4;
const profile = 'early';

// 2. Generate 15 minutes of arrivals. Fix the seed for a repeatable comparison.
const line = arrivals({
  visitors: visitorCount, windowSec: 15 * 60,
  serviceSec: serviceSeconds, profile, seed: 42,
});

// 3. Simulate the current four gates for this exact line.
const result = simulateGates(line, gateCount);

// 4. Find the fewest gates for 95% to start service within 120 seconds.
const needed = requiredGates(line, 120);

// Subtract open gates from the total. Keep null if the search hits its cap.
const extra = needed === null ? null : Math.max(0, needed - gateCount);
console.log(result.p95WaitSec, extra); // => 481 4
```

| Setting or value | How to read the result |
|---|---|
| `gateCount = 4` | `481 4` means a 95th percentile wait of 481 seconds (8 min 1 s) and four extra gates. |
| `gateCount = 8` | `116 0`. This meets the target without adding any more gates. |
| Return to 4 and set `profile = 'burst'` | `1272 35`. All arrive together, requiring 39 gates in total and 39 − 4 = 35 additional gates. |

Each item in `line` holds seconds since opening (`arrivalSec`) and service duration (`serviceSec`) for one visitor. The wait ends when service starts. Replace generated arrivals with measured records as shown below.

## Replay measured service times with a hard wait limit

```ts
import { simulateGates, requiredGates } from 'gate-queue-sim';
const observed = [
  { arrivalSec: 0, serviceSec: 25 },
  { arrivalSec: 1, serviceSec: 3 },
];

// With one gate the second visitor waits 25 − 1 = 24 s. Two gates meet the 10 s maximum.
const lanes = requiredGates(observed, 10, 'max', 4);
if (lanes === null || simulateGates(observed, lanes).maxWaitSec > 10)
  throw Error('Plan exceeds target');
```

## Check a staffing limit

Two visitors arrive together. With one gate the second waits 30 seconds. The fourth argument of `requiredGates` caps the number of gates. A zero wait is impossible here, so the result is `null`. Raise the cap to two to get `2`.

Use `visits[].index` to find the original visitor, `gate` for the assigned gate, `startSec` and `endSec` for service times and `waitSec` for the wait. `peakQueue` excludes visitors already being served.

`simulateGates(input, gates)` reports mean, 95th percentile and maximum waits (`meanWaitSec`, `p95WaitSec`, `maxWaitSec`) and the final completion time (`finishSec`) in seconds. For `requiredGates(input, targetSec, metric, cap)` the target is also in seconds. `metric` defaults to `p95`. Use `max` to cover every visitor. Empty input requires zero gates.

Save the following block as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The last comment shows the expected output.

```ts
import { simulateGates, requiredGates } from 'gate-queue-sim';

const line = [{ arrivalSec: 0, serviceSec: 30 }, { arrivalSec: 0, serviceSec: 30 }];

// With one gate the second visitor waits 30 s. A zero wait is impossible under that cap.
console.log(simulateGates(line, 1).maxWaitSec, requiredGates(line, 0, 'max', 1)); // => 30 null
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
