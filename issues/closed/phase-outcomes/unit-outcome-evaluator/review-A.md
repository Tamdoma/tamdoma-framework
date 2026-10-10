# check.review — slot A

Base: `90b1701f7b0f3c46e2dcb9b060424bf42c877716`
Reviewed head: `466dd06ce` (11 commits over base)

## Scope inspected

- `unit-outcomes.ts` evaluator (all exported fns): request fingerprint excludes `units[].status`; `resolveDeclaredPath` honors `.spec`-prefix + repo-rooted artifact dirs (`/seo/...` resolves under `<repo>/seo/`, verified by `network-paths.ts:9` and the recorded `artifact_revision` bytes); `evaluateAttempt` tolerates missing logs (`not_run`/`unresolved`), missing manifests, and unreadable assignments; idempotent per `(request_id, attempt_id, unit_id)`; `combineDisposition` keeps done-in-any-attempt; `readOutcomes` computes `current` (live request + revision match).
- `batch-size-fit.ts` emit filter (unfinishedUnits), `batch-lane.ts` `sync` (unit_id binding + `unitStatus`), `skill-completion.ts` hook placement (before killed-run early return, own try/catch → `failure_evidence`, no class reordering).
- `prepare-briefs.ts` resume: `request.json` under `content-handoffs/`; `requirements_fingerprint` covers computed inputs; brief/choice writes skipped only on match; `renderManifest` status via `unitStatus`; NO_UNITS path intact.
- `prepare-rendered-review.ts` resume: `request.json` moved out of `handoffs/` (glob safety); capture skipped on match; next free round from on-disk `rendered-review-r<N>-b<M>.json`; `_dispatch-manifest.yaml` narrowing so `validatePartition` passes; outcomes file under the narrowed manifest's request id (comment-documented, and `unitStatus`/`unfinishedUnits` both handle it).
- `satellite-review-records.ts` `reviewFreshness`/`Sync` peer `capture_manifest_hash` parity; lenient parse → `stale`; absent peer manifest hashes empty → `stale`.
- Three worker SKILL.md `units[]` instructions; `compute-content-batch-assignments.md` paragraph; `sync-manifest.md`, `write-content/SKILL.md`, `AREA.md` doc updates — all AREA.md literal paths verified present on disk; two "missing" names are glob patterns that match real files.
- Recorded fixtures (3 kinds, real runs), spine test, checker, driver, `.gitignore` fixture exception.

## Verification evidence

- `bun test` per-file runs: unit-outcomes 13, unit-outcome-consumers 5, prepare-briefs 29, satellite-review-records 28, run-fixtures 143, check-unit-outcome-proof 15, spine 15 pass / 4 todo.
- `AKROGON_BASE=90b1701f7 bun run hooks:selftest` → 2341 pass, 4 todo, 0 fail (159 files).
- `hooks:parity` 23 pass; `contracts:verify` ok; `hooks:typecheck` clean.
- AREA.md path check (command above): every literal path exists; `verify-*-fixtures.ts` and `formspark/` are pattern descriptions that resolve.
- Recorded evidence replayed from committed bytes: `unit-outcomes.json` + `artifact_revision` hashes match real seeded bytes (spot-checked satellite-update `artifact_revision` vs `files/` mirror).

## Judged against

Plan D1–D6 hold: store beside manifest; `done`+domain-evidence → `complete`; `failed`→`failed`; `not_run`/missing→`unresolved`; findings never block `complete`; request/fingerprint resume; peer-hash freshness; per-unit `units[]` in the log contract. Design exclusions respected: `advance-phase.ts:183-205` untouched (phase-close-obligations owns it); no residue-triage/stop-hook work.

## Findings

### N1 (Nit) — strict `units[]` completeness voids a whole attempt

`checkContext` requires every dispatched `unit_id` logged once; a worker log covering 7/8 units leaves all 8 `unresolved`, so the next `create` re-emits the full batch, not just the missing unit. Reproduction: any log with a partial `units[]` list or legacy `Written units:` lines missing one id. Deferred because the contract explicitly defines the log as untrusted when partial and the consequence is re-dispatch (same cost class as a killed run); the three touched workers now emit full `units[]`. Promotes to Fix only if a real worker routinely under-reports and dispatch cost dominates.

### N2 (Nit) — evaluator writes a store for any handoff carrying `inputs.manifest_path`

A non-batch handoff with that input (none found in the batch-lane emit path; the grep over SKILL.md `manifest_path` users covers only doc pages, and `evaluateUnits` returns `[]` for no `work.items`) would still create `unit-outcomes.json` with an empty request. Deferred: no such dispatch path exists today; the file is inert and ignored by readers (`unfinishedUnits`/`unitStatus` consult units only).

### N3 (Nit) — proof checker runs ad-hoc, not inside `hooks:selftest`

`check-unit-outcome-proof.test.ts` sits under `.claude/workflow/scripts/`, outside the selftest glob — identical to sibling `check-log-facts-proof.test.ts`. The spine test (inside selftest) replays the same committed evidence end-to-end, so criterion 9 keeps continuous coverage. Promotes to Fix if the convention changes or the spine test is removed.

## Verdict: ready

No Fix-grade findings: every disposition rule has a test at the real boundary, recorded runs prove log→reader→evaluator→disposition for all three existing-file kinds, and resume/freshness behave per plan. Ready for merge; B's `fix` verdict will route through check.repair as usual.
