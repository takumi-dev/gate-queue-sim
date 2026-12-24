function integer(
  n: number,
  name: string,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError(name);
  return n;
}
function randomSource(seed: number) {
  let state = integer(seed, 'seed', 0, 4294967295);
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** One arrival offset and a positive service time, both in integer seconds. */
export interface Visitor {
  arrivalSec: number;
  serviceSec: number;
}
/** A repeatable finite arrival trace. */
export interface ArrivalPlan {
  visitors: number;
  windowSec: number;
  serviceSec: number;
  /** Use steady spacing, uniform random times, an early rush or one simultaneous burst. */
  profile?: 'steady' | 'uniform' | 'early' | 'burst';
  /** Unsigned 32-bit seed. Defaults to 1. */
  seed?: number;
}
/**
 * Generate arrivals for one simulated window. Pass the result directly to simulateGates.
 *
 * @example
 * arrivals({visitors:20,windowSec:120,serviceSec:6})
 */
export function arrivals({
  visitors,
  windowSec,
  serviceSec,
  profile = 'steady',
  seed = 1,
}: ArrivalPlan): Visitor[] {
  integer(visitors, 'visitors', 0, 1000000);
  integer(windowSec, 'windowSec');
  integer(serviceSec, 'serviceSec', 1);
  const random = randomSource(seed);
  if (!['steady', 'uniform', 'early', 'burst'].includes(profile))
    throw new TypeError('Unknown profile');
  return Array.from({ length: visitors }, (_, i) => {
    const t =
      profile === 'burst'
        ? 0
        : profile === 'steady'
          ? i / visitors
          : profile === 'early'
            ? random() ** 2
            : random();
    return { arrivalSec: Math.floor(t * windowSec), serviceSec };
  });
}
function ordered(input: readonly Visitor[]) {
  return input
    .map(({ arrivalSec, serviceSec }, index) => ({
      index,
      arrivalSec: integer(arrivalSec, 'arrivalSec'),
      serviceSec: integer(serviceSec, 'serviceSec', 1),
    }))
    .sort((a, b) => a.arrivalSec - b.arrivalSec);
}
type Gate = { gate: number; free: number };
const earlier = (a: Gate, b: Gate) =>
  a.free < b.free || (a.free === b.free && a.gate < b.gate);
// One FIFO line feeds a min-heap of gates ordered by next availability.
function run(rows: ReturnType<typeof ordered>, gates: number) {
  integer(gates, 'gates', 1, 1000000);
  const heap = Array.from(
    { length: Math.min(gates, rows.length) },
    (_, gate) => ({ gate, free: 0 }),
  );
  const waits: number[] = [],
    starts: number[] = [];
  let front = 0,
    peakQueue = 0,
    sum = 0,
    finishSec = 0;
  const visits = rows.map((v) => {
    const { gate, free } = heap[0]!;
    const startSec = Math.max(free, v.arrivalSec),
      endSec = integer(startSec + v.serviceSec, 'endSec');
    const waitSec = startSec - v.arrivalSec;
    sum += waitSec;
    waits.push(waitSec);
    finishSec = Math.max(finishSec, endSec);
    while (front < starts.length && starts[front]! <= v.arrivalSec) front++;
    if (waitSec > 0) starts.push(startSec);
    peakQueue = Math.max(peakQueue, starts.length - front);
    let i = 0;
    const next = { gate, free: endSec };
    while (2 * i + 1 < heap.length) {
      let j = 2 * i + 1;
      if (j + 1 < heap.length && earlier(heap[j + 1]!, heap[j]!)) j++;
      if (!earlier(heap[j]!, next)) break;
      heap[i] = heap[j]!;
      i = j;
    }
    heap[i] = next;
    return { ...v, gate, startSec, endSec, waitSec };
  });
  waits.sort((a, b) => a - b);
  return {
    gates,
    visits,
    peakQueue,
    finishSec,
    meanWaitSec: sum / (rows.length || 1),
    p95WaitSec: waits[Math.ceil(0.95 * waits.length) - 1] ?? 0,
    maxWaitSec: waits[waits.length - 1] ?? 0,
  };
}
/**
 * Assign a single line to the earliest free lane, breaking ties by lane number.
 * @returns Service intervals, nearest-rank p95 and peak waiting count excluding visitors being served.
 *
 * @example
 * simulateGates([{arrivalSec:0,serviceSec:6}],2)
 */
export function simulateGates(input: readonly Visitor[], gates: number) {
  return run(ordered(input), gates);
}
/**
 * Find the smallest gate count satisfying a wait target in seconds.
 * @returns Zero for an empty trace or null when the supplied cap cannot meet the target.
 *
 * @example
 * const line=arrivals({visitors:150,windowSec:900,serviceSec:12})
 * requiredGates(line,60,'max')
 */
export function requiredGates(
  input: readonly Visitor[],
  targetSec: number,
  metric: 'p95' | 'max' = 'p95',
  cap = Math.max(1, input.length),
) {
  integer(targetSec, 'targetSec');
  integer(cap, 'cap', 1, 1000000);
  if (metric !== 'max' && metric !== 'p95')
    throw new TypeError('Unknown metric');
  const rows = ordered(input);
  if (!rows.length) return 0;
  // With one FIFO line and unchanged service times, another gate cannot delay a start.
  let lo = 1,
    hi = Math.min(cap, rows.length),
    answer: number | null = null;
  while (lo <= hi) {
    const m = Math.floor((hi + lo) / 2),
      r = run(rows, m);
    if ((metric === 'p95' ? r.p95WaitSec : r.maxWaitSec) <= targetSec) {
      answer = m;
      hi = m - 1;
    } else lo = m + 1;
  }
  return answer;
}
export type GateSimulation = ReturnType<typeof simulateGates>;
