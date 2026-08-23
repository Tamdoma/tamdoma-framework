#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { renderVerificationLedger } from './verification-codec';
import type { VerificationLedger } from './verification-model';
import {
  VERIFICATION_LEDGER_FILE_NAME,
  verificationLedger,
  verificationLedgerRepoPath,
  verificationTargetSegment
} from './verification-model';
import { assert, revision, seeded } from './verification-self-test-fixtures';
import {
  clearVerificationLedger,
  readVerificationLedger,
  reviseStoredVerificationLedger,
  verificationDirectory,
  verificationLedgerPath,
  verificationLedgerTargets,
  verificationTargetDirectory,
  writeVerificationLedger
} from './verification-store';

// The store shape `reap` classifies: one directory per target holding the ledger beside its logs, and
// nothing loose in the store root.
function runLayoutSelfTests(controlRoot: string): void {
  const targetKey = 'issue:layout';
  const segment = verificationTargetSegment(targetKey);
  writeVerificationLedger({ controlRoot, ledger: verificationLedger({ targetKey, revision: revision() }) });
  assert(
    fs.existsSync(path.join(verificationTargetDirectory(controlRoot, targetKey), VERIFICATION_LEDGER_FILE_NAME)),
    'expected the ledger to sit inside the target directory'
  );
  assert(
    JSON.stringify(fs.readdirSync(verificationDirectory(controlRoot))) === JSON.stringify([segment]),
    'expected the store root to hold target directories only'
  );
  assert(
    verificationLedgerRepoPath(targetKey) === `issues/run/verification/${segment}/ledger.json`,
    'expected the cited locator to name the same path the store writes'
  );
  assert(
    JSON.stringify(verificationLedgerTargets(verificationDirectory(controlRoot))) === JSON.stringify([segment]),
    'expected the stored target to be listed by segment'
  );
}

// A ledger left flat by the pre-move layout stays readable and relocates on the first write, so a
// target carried across the move keeps its evidence and ends up where reap can see it.
function runRelocationSelfTests(controlRoot: string): void {
  const targetKey = 'issue:legacy';
  const seededLedger: VerificationLedger = {
    ...verificationLedger({ targetKey, revision: revision() }),
    certificates: seeded([{}]).certificates
  };
  const legacyPath = path.join(verificationDirectory(controlRoot), `${verificationTargetSegment(targetKey)}.json`);
  fs.mkdirSync(path.dirname(legacyPath), { recursive: true });
  fs.writeFileSync(legacyPath, renderVerificationLedger(seededLedger), 'utf8');

  assert(
    readVerificationLedger({ controlRoot, targetKey })?.certificates.length === 1,
    'expected a pre-move flat ledger to stay readable'
  );
  const write = reviseStoredVerificationLedger({ controlRoot, targetKey, revision: revision() });
  assert(write.ledger.certificates.length === 1, 'expected the relocation to carry the recorded certificates');
  assert(!fs.existsSync(legacyPath), 'expected the first write to remove the pre-move flat ledger');
  assert(
    fs.existsSync(verificationLedgerPath(controlRoot, targetKey)),
    'expected the relocated ledger to stand at the current path'
  );
}

// A target abandoned before the move never gets that write, so the clear reaches its flat ledger too.
function runLegacyClearSelfTests(controlRoot: string): void {
  const targetKey = 'issue:stranded';
  const legacyPath = path.join(verificationDirectory(controlRoot), `${verificationTargetSegment(targetKey)}.json`);
  fs.mkdirSync(path.dirname(legacyPath), { recursive: true });
  fs.writeFileSync(
    legacyPath,
    renderVerificationLedger(verificationLedger({ targetKey, revision: revision() })),
    'utf8'
  );
  const cleared = clearVerificationLedger({ controlRoot, targetKey });
  assert(cleared.outcome === 'cleared', 'expected a clear to reach a pre-move flat ledger');
  assert(!fs.existsSync(legacyPath), 'expected the clear to remove the pre-move flat ledger');
}

export function runVerificationLayoutSelfTests(root: string): void {
  runLayoutSelfTests(path.join(root, 'layout'));
  runRelocationSelfTests(path.join(root, 'relocation'));
  runLegacyClearSelfTests(path.join(root, 'legacy-clear'));
}
