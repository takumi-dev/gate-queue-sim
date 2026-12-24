import { arrivals, simulateGates, requiredGates } from 'gate-queue-sim';

// settings
const visitorCount = 450;
const serviceSeconds = 12;
const gateCount = 4;
const profile = 'early';
// end settings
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
