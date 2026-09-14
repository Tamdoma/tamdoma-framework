import { setPendingHalt, setPendingLogRead } from '../infrastructure/hook-state';
const mode = process.argv[2] || 'unknown';
console.log('ready');
if (mode === 'pending') {
  setPendingLogRead('.spec/testing/logs/concurrent/pending.md');
  console.log(JSON.stringify({ mode, pid: process.pid, success: true }));
} else if (mode === 'halt') {
  setPendingHalt({ skill: 'test-verify', missingInputs: ['x'], reason: 'r' });
  console.log(JSON.stringify({ mode, pid: process.pid, success: true }));
} else {
  console.log(JSON.stringify({ mode, pid: process.pid, success: false, error: 'unknown mode' }));
  process.exitCode = 1;
}
