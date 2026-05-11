#!/usr/bin/env bun

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { evaluatePhaseInputs, hashPhaseInputs, shouldRunPhase } from '../infrastructure/phase-precondition';

const root = mkdtempSync(join(tmpdir(), 'phase-precondition-'));
const first = join(root, 'first.json');
const second = join(root, 'second.md');

writeFileSync(first, '{"a":1}', 'utf8');
writeFileSync(second, 'ready\n', 'utf8');

const inputHash = await hashPhaseInputs([first, second]);

const unchanged = await shouldRunPhase([first, second], [inputHash]);
if (unchanged) throw new Error('Expected unchanged inputs to skip phase');

writeFileSync(second, 'changed\n', 'utf8');
const changed = await shouldRunPhase([first, second], [inputHash]);
if (!changed) throw new Error('Expected changed inputs to run phase');

writeFileSync(second, 'ready\n', 'utf8');
const evaluation = await evaluatePhaseInputs([first, second], inputHash);
if (evaluation.shouldRun) throw new Error('Expected aggregate hash evaluation to skip unchanged multi-input phase');
if (evaluation.inputHash !== inputHash) throw new Error('Expected stable aggregate hash for unchanged multi-input phase');

rmSync(root, { recursive: true, force: true });
console.log('phase-precondition: ok');
