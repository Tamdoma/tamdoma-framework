# Return U4 — csp spine trim

Final commit: `183d9afd358f66487d1e082230b3c0353ce00329` (single commit over creation commit a68771f027cb807fdd90e9891556d4f9f59483f2; no WIP commits existed, so no squash was needed).

## Section-8 report

Changed files and reasons:

- `.claude/hooks/tests/csp-spine.test.ts` — trimmed 20 → 13 cases per the binding keep list: stage-table pair merged into one (R-DUP), stage-1's three cases collapsed into one pinned-dispatch case (R-MERGE), stage-4 bytes+identity case gained the staleness-sha arm (R-MERGE), both `scratch lifetime` cases dropped (R-SCRATCH), the `red case` recording-hygiene describe dropped (brief R-RED-CASE; ledgered as R-DUP since kept stage-7/8 negatives prove the same refuse behavior).
- `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/transcript-child.jsonl` — stripped to the consumer contract (type/agentId/sessionId/effort/message.model), 542598 → 10407 bytes, 98.1% reduction.
- Deleted (deletion-run proven, no restorations): `inputs/formspark.yaml` (unread by any reader or capture), `recordings/README.md`, `recordings/stage-1/log.md`, `recordings/stage-1/meta.json`, `recordings/stage-1/captures/{pretool,posttool,subagentstop}-*.json` (3 files + now-empty dir).

Full ledger: `implementation/ledger-u4.md`.

Tests run:

- `akrogon run-check --name u4-trimmed-green -- bun test --isolate --reporter=junit ... csp-spine.test.ts` — 13 pass / 0 fail, `check-u4-trimmed-green-1796394341155-1265688.log`
- `akrogon run-check --name u4-red-forms-corrupt` — compile stage exited 1 on the one-byte-corrupted forms.yaml naming forms-config-v1 rule 4, `check-u4-red-forms-corrupt-1796394422202-1271718.log`; input restored byte-equal via git checkout (sha256-verified)
- `akrogon run-check --name u4-deletion-csp-spine` — 13 pass / 0 fail after deletions+strip, `check-u4-deletion-csp-spine-1796394503258-1274775.log`
- `akrogon run-check --name u4-deletion-prereq-fails` — 0 fail, `check-u4-deletion-prereq-fails-1796394512145-1275360.log`
- `akrogon run-check --name u4-deletion-driver-cleanup` — 0 fail, `check-u4-deletion-driver-cleanup-1796394512302-1275537.log`
- `akrogon run-check --name u4-final-green` — 13 pass / 0 fail final junit; normalized testcase diff vs baseline/csp-spine.xml = exactly the ledger (10 names removed, 3 merged names added), `check-u4-final-green-1796394705534-1282982.log`
- `akrogon run-check --name u4-typecheck` (`hooks:typecheck`) and `u4-skills-typecheck` (`skills:typecheck`) — both exit 0, `check-u4-typecheck-1796394557108-1277167.log`, `check-u4-skills-typecheck-1796394562898-1277557.log`

composition-spine runtime reads: none — csp-spine.test.ts only mentions "composition-spine" in a comment; no deletion-proof sequencing needed from U4.

Known limitations:

- Brief criterion 6 names `bun run test:typecheck`; no such script exists in package.json. Ran the two real typecheck scripts (`hooks:typecheck`, `skills:typecheck`) instead — both green.
- First planted-red attempt (`check-u4-red-forms-corrupt-1796394414081-1269394.log`) failed on relative-path resolution rather than the corruption; superseded by the absolute-path rerun which is the valid proof.
- `inputs/formspark.yaml` deletion sits under `inputs/**`: ledgered with static-scan + deletion-run proof that neither capture script nor any test reads it, so the T4 freeze (capture-consumed inputs byte-unchanged) is not violated; capture scripts themselves sha256-match HEAD.
- stage-1 meta.json (deleted) carried the T5 stamp gap noted in the inventory; per T5's no-patching rule this is recorded, not repaired.

Unverified criteria: none.
