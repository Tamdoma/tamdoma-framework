import { setPendingHalt, setPendingVerificationGate } from '../infrastructure/hook-state';
const mode = process.argv[2] || 'unknown';
console.log('ready');
if (mode === 'gate') {
  setPendingVerificationGate({ skill: 'test-verify', gateId: 'concurrent', script: 'gate.ts', phase: 'p', output: 'o' });
  console.log(JSON.stringify({ mode, pid: process.pid, success: true }));
} else if (mode === 'halt') {
  setPendingHalt({ skill: 'test-verify', missingInputs: ['x'], reason: 'r' });
  console.log(JSON.stringify({ mode, pid: process.pid, success: true }));
} else {
  console.log(JSON.stringify({ mode, pid: process.pid, success: false, error: 'unknown mode' }));
  process.exitCode = 1;
}
