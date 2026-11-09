---
run: c0edb4bd-059d-40da-9ee5-c207077bd71c
check: satellite-network
cleared: 2026-11-09
---

Discovery: the run's shell hit the 120s shell timeout mid-suite and was killed; the capture pair was left without a `check satellite-network:` result line, so the pair is abandoned, not failed. Out log ends inside `chain-timeout.test.ts`; err log shows only the bun header.

Cleanup: `pgrep -f 'test:satellite-network'` and `pgrep -f c0edb4bd` match no live process; nothing still writes the pair. The same check was rerun on the committed tree and completed green: `check satellite-network: 0` (193 pass / 0 fail) recorded in `check-satellite-network-1794179575319-1481940.log`, which supersedes this pair.

Absence read: no partial artifacts — the suite is read-only tests; the abandoned pair's logs stay for evidence.
