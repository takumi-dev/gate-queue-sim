import { simulateGates, requiredGates } from 'gate-queue-sim';
const observed = [
  { arrivalSec: 0, serviceSec: 25 },
  { arrivalSec: 1, serviceSec: 3 },
];
const lanes = requiredGates(observed, 10, 'max', 4);
if (lanes === null || simulateGates(observed, lanes).maxWaitSec > 10)
  throw Error('Plan exceeds target');
