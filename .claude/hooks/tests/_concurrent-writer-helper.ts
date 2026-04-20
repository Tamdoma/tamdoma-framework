
import { readHookState, writeHookState } from '../infrastructure/hook-state';
const writerId = process.argv[2] || 'unknown';
const state = readHookState(true);
state.writer = writerId;
state.count = (state.count as number || 0) + 1;
state.pid = process.pid;
writeHookState(state);
console.log(JSON.stringify({ writerId, pid: process.pid, success: true }));
