# Review A: lock-staged-always

Base `152ea7a238e5d74030a37004d12947e836ae030e`; reviewed head `d996a1de13d6916c858c863f483d209520be0182` (two commits: `8e0ba467b` tests, `d996a1de1` product + Case H correction). Debate off; judged against plan D1–D7, the six done-criteria and the design's exclusions.

## Evidence

- `akrogon verify` receipt in report: `verify leaf d996a1de13d6916c858c863f483d209520be0182: green`, log `implementation/check-cheap-1792580455536-1230898.log`.
- Targeted proofs on the working tree (committed at review): `check root-lock: 0` (15 cases), `check root-check: 0` (5), `check root-worktree: 0` (8), `check install: 0` (3), `check factory-update-suite: 0` (51 files). Logs cited in `implementation/report.md`.
- `skills:typecheck` clean per report.

## Findings per decision

- D1 notes: `planLock` emits `lock-staged:*` on all three rules; kind preserved so `sharedIdle` still sees `unchanged` on keep. The lockless-release HEAD-absent branch stays `lock-kept` with no staging — correct: no lock result is planned when the release carries no lock. Verified in diff.
- D2 staging: loop keys on `lock-staged:` for any kind; seed is HEAD's lock for `kept`, incoming otherwise; equal-to-HEAD bytes → `unchanged`. Failure path unchanged (exit 1, bun stderr, before any write). `planSharedRoot` stays pure; `--check` and no-op exits stay ahead of staging.
- D3 dirty refusal: `sharedOps` gains a `bun.lock` write op only when a staged result exists and none already planned; the op does not leak into `--check` output (preview prints `plan.operations` and `shared:` lines only). Verified: `worktree-dirty-lock-{plain,overwrite}-ok` green.
- D4 preview: `--check` prints `lock-staged:*` notes verbatim; new case E proves no bun spawn via stale lock + dead registry. Note: a `--check` on a same-release consumer prints `lock-staged:*` too — consistent with preview semantics (what an update would do).
- D5 build line: `lockWritten` set only when the finished result is a `write`. Case A's script-only update commits with no claim; Case C (rebuild write) and root-package-keep A6 keep theirs; Case H now correctly lacks the line since staged bytes equal HEAD. Case H correction is cited to plan D5 plus real output.
- D6 exclusions hold: seed choice unchanged (`depFieldsOf`), no registry-env changes, `needsInstall`/`runInstall` untouched, engines.bun check untouched.
- One nit-class observation worth recording: `lockWritten` is assigned (not OR-ed) inside the loop — correct today because at most one `bun.lock` result exists, but reads fragile if a second lock path ever appeared. Marginal, no consequence today.

## Docs

`.claude/skills/admin-factory-update/SKILL.md` describes `shared:` outcomes generically; grep over `docs/`, `.claude/README.md`, `.claude/guides/` and `.claude/workflow/` finds no lock-note claims. No doc affected — matches plan.

## Nits

- N1. Keep rule with HEAD `bun.lock` absent now adopts a bun-generated lock (planning marks it staged and the write is committed). Consequence today: consumers get a lock they never had; consistent with the leaf's CI-consistency goal and arguably intended, but untested. Not a Fix: no done-criterion covers it and the behavior is consistent.
- N2. Criterion 6's staged failure is proven on keep + rebuild rules; the incoming-rule failure shares the identical code path (same loop, same error handling) and needs no separate proof. No test added — the criterion names the scenario class, and the keep-rule case exercises the new path.

## Verdict

`nits`. All six done-criteria have green proofs on the reviewed head; both commits carry correct `Test-Change:` trailers; no Fixes.
