# Review A — extract-worker-reads

- Base: `09f8b8047` — reviewed head: `47539eb2c` (12 commits, 11 files, +830/−11)
- Artifacts read: brief.md, design.md, plan.md (+implementation notes), implementation/report.md, evidence.json, proof-run.log
- Verdict: **nits**

## Verification evidence

- `bun run hooks:parity` — 17 pass / 0 fail
- `bun run contracts:verify` — ok (pre-existing warnings only)
- `bun test` on the four touched test files — 50 pass / 0 fail
- Live proof `evidence.json` — 19/19 checks on consumer revision `85256c78d` (lane HEAD at proof time): manifest `context_paths` per unit class, assignments published, `batch-lane create` emits `context_paths` verbatim into `work.items`, `meta-batch-slot-6` worker (sonnet/high) wrote `home.json` matching composition + meta-lookup. Child transcript confirms Read calls on both `context_paths` entries per unit.

## Done-criteria trace

1. Every manifest unit carries `context_paths` — PASS lines `manifest-unit-*` in the live run.
2. `check-batch-reads` rejects missing key/path — three new negative fixtures assert `missing required key context_paths` and `key context_paths path not found`; `emitted-items-context-paths` proves `work.items` parity.
3. Real worker on Sonnet 5.5 — `evidence.json.argv_captured` + worker session `1ce90710` on `meta-batch-slot-6` (`claude-sonnet-5-5`/`high`, claude 2.1.292).
4. Worker output matches composition + meta-lookup — `home-sections-keys`, `home-sections-components`, `home-meta-title`, `home-meta-description`.

## Unplanned but justified changes

- `dev-extract-batch` repin to sonnet/high: required — `slot-worker-pin-mismatch` (effort-guard) rejects an opus/medium worker on sonnet slots, so criterion 3 is impossible otherwise. Oracle entry + `.claude/workflow/effort-pins/dev-extract-batch.md` satisfy `contracts:verify`.
- `validate-spec-path` Write lane: this is point-fixes #144's planned unit, closed here because the live proof surfaced the deadlock (`_content-batch-assignments.candidate.yaml` refused by the spec-path hook). Documented in plan.md implementation notes.

## Nits

- N1 — Sibling-leaf overlap: `point-fixes` (phase `plan.synthesis`) carries #144 as a planned unit with done-criterion 4 written as "the test fails at HEAD". That precondition no longer holds once this branch merges; the sibling leaf's plan needs a one-line note, not a code change. Deferred: no consequence today, both lanes now agree, and the fix here is proven by `batch-assignment-staging.test.ts` (11/11). Promotion evidence: the sibling leaf reaching check.review with criterion 4 still phrased fail-at-HEAD. Note added after B's review landed: B records this same area as Fix F2 (design line 23 excludes the lane from this leaf), so the overlap is now in repair scope rather than a Nit; N1 stands only as the sibling-plan note.

## No documented-behavior findings

AREA.md entries under `.claude/hooks`, `.claude/skills`, `.claude/workflow` name directories and commands, all live. `check-batch-reads` description in `.claude/skills/AREA.md` already covers the enforced failure mode. No docs page names `dev-extract-batch` reads or the old pin.

## 2026-10-07 check.fix (slot A)

Repair head: `5e1661da3` (14 commits on `09f8b8047`).

### F1 remaining live verification — done

- Reran `bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts --evidence-dir .temp/extract-worker-reads-proof` on the trusted shared consumer: `consumer_root` = `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt from lane HEAD `5e1661da3`. 19/19 checks pass; worker session `7da89da7` on `meta-batch-slot-6` (claude-sonnet-5-5/high, claude 2.1.292); `home.json` matches composition + meta-lookup. Evidence: `implementation/evidence.json`, `proof-run.log`.
- Exclusive-use coordination is now real, not timing: `createAcceptanceConsumer` serializes rebuilds on a PID lock (`<consumerRoot>.lock`) held until process exit (commit `5e1661da3`). Two mid-run wipes by concurrent `apply-change-proof`/`spine` runs were observed before this; the lock removes the class for every consumer driver.

### F2 — resolved, lane kept

- The #144 exclusion in design.md was written before the live proof existed; the proof surfaced `#144` as a hard runtime dependency of this leaf's producer (`compute-content-batch-assignments` cannot publish `_content-batch-assignments.yaml` without the lane). Removing it would re-break the proof and strand the leaf, so the lane stays and design.md is amended to record the reconciliation; `point-fixes` should treat #144 as satisfied at HEAD.

### Checks after repair

- `bun run hooks:parity` 17/0; `bun run contracts:verify` ok; `bun test` on the three touched test files + B's new `extract-worker-reads-proof.test.ts` — 24 pass / 0 fail.
