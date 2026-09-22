# Merged territory map (A merges A + B)

Destination (both): one deterministic command replaces framework-owned machinery in a consumer with a pinned release, never reads or writes `.spec` or workspace folders, leaves one commit naming the release SHA, and takes seconds.

## Evidence corrections after cross-check
- (B, verified by A) The intake's "57 whitespace-only" count was wrong. Against merge-base 9e9c517a, the AACC consumer carried 6 substantive machinery edits: `.claude/settings.json`, lens-review-worker.mjs, dev-cf-workers-deploy deploy-core.ts + repo-provision.ts + deploy-core.test.ts, content-quality-core.ts. Consumer commits dated 2026-07-28 ("fix(deploy): ...") authored in the consumer; their blobs never reached framework history. Today's `-X theirs` merge discarded them silently on 2026-09-21. This is a live defect of the current updater, and the strongest argument for a printed overwrite list.
- (B, verified by A) AACC root `CLAUDE.md` is CRLF in index and working tree despite `* text=auto eol=lf`. Producer-side normalization, once, in the framework.
- (A) Consumer history shows repeated `Merge remote-tracking branch 'tamdomasource/main'` (July), so consumers have merged main, not release, by hand. Any design must tolerate consumers whose machinery ancestry is arbitrary.
- (A) No consumer-tracked files under `.claude`, `integrations`, `shared`, `docs` are absent from the release tree (comm empty). Local additions are not observed; local edits are.
- (B) Reflog interval 19m18s is wall time including operator interaction, not script time. No cost model yet.

## Forks

### F1 Mechanism (both agree: replacement, not merge)
- O1 (both, recommended) `git fetch <source> release` then `git checkout --no-overlay <release-sha> -- <owned paths>`, one commit naming the SHA. Kills merge, unmerged partition, issues restore, temp commit, delta-scan, `--allow-unrelated-histories`.
- O2 (both) keep merge plus protected paths. Rejected by both: retains conflicts, and `-X theirs` already destroys local edits without a trace.
- O3 (A: plugin distribution; B: vendored subdirectory with subtree) as a later horizon. 443 files / 1526 root-relative `.claude/...` literals make relocation a framework rewrite. Not this issue.
- Pitfall (B): `--no-overlay` on a whole directory deletes tracked local additions inside it. Removal semantics must come from the ownership list, with the overwritten/deleted local paths printed before or in the commit. (A adds:) none observed today in five consumers, but the print is mandatory because of the July 28 case.

### F2 Ownership: what is machinery (main disagreement)
- O1 (A, recommended) The release tree is the ownership list. Strip consumer-owned roots at the producer (`release-branch.yml`): issues/, akrogon.yaml, learnings/, CLAUDE.md, README.md, muse-audit.md, .github/. Root `package.json`, `bun.lock`, `tsconfig.*`, `bunfig.toml`, `biome.json`, `.claude/settings.json`, `.mcp.json`, `.gitignore`, `.gitattributes` are framework-owned. Consumer deps and config live in workspace folders and `.claude/settings.local.json`. One list, one place, zero JSON merging.
- O2 (B, recommended by B) Machinery becomes self-contained (its own dependency manifest and compiler config under an owned path), root `package.json`/`bun.lock`/`tsconfig.*`/`.gitignore`/`.mcp.json`/`.github` become consumer-owned. Strongest boundary, but requires relocating module resolution, hook commands and integration scripts first (B's R3). A's read: this is the plugin horizon by another name, and the migration cost lands before any speedup.
- O3 (both) keep co-owned roots and the JSON merge. Rejected.
- Question for operator (both): does any consumer add root deps or root config today? AACC evidence: the update diff changed package.json/bun.lock only from the upstream side. If no consumer needs root ownership, O1 is one workflow edit; O2 is a relocation project.
- Per-path table (B) carried into the fork file for handoff; A's disagreement is only on the root config rows.

### F3 Prompts and gates (both agree)
Zero prompts on the routine path. Hard failures only: dirty machinery paths, unfinished git operation, missing release ref. Delete origin prompt, AT_RISK confirm pair, schema unbumped/minor/major halts, reconcile MANUAL ATTENTION. (B adds:) require empty index, allow unrelated unstaged project work, never stash or clean. (A adds:) schema-producer-gate.ts stays upstream as the publisher check.

### F4 Reconciliation (both agree: out of the update)
Update never touches `.spec`. Old workspace compatibility is a resume-time concern. (A checked:) skill-registry.ts and hook-state-gates.ts already resolve skill names at runtime, so a renamed skill fails loudly at resume rather than silently. Whether a separate migration command is wanted is a distinct issue, not a prerequisite. reconcile.ts leaves the updater's dependency graph.

### F5 Surface (both agree)
Directly runnable bun script (`bun run framework:update [ref]`), `/admin-factory-update` a thin `lane: script` wrapper, zero model tokens. (B pitfall:) "make it a script" alone changes nothing, the savings are the deletions in F1 to F4.

### F6 Record (both agree)
No report files. Commit message carries the release SHA and file count. `--check` prints diff stat and the local-edit overwrite list. Existing historical reports untouched.

### F7 Line endings
(both) Producer normalizes once in the framework. Consumers never renormalize. Overlay removes eol conflicts as a class.

### F8 Transition for old consumers (both agree it is part of the destination)
- O1 (A, recommended) documented pinned bootstrap: `git fetch tamdomasource release && git checkout <sha> -- .claude/skills/admin-factory-update package.json && bun run framework:update`. Prior lock foreclosed this; operator reopened architecture, so ask.
- O2 (both) two-release sequence. Slower, ordering managed by hand.
- Danger (both): the old runner merging a stripped release with `-X theirs` hits modify/delete on akrogon.yaml/CLAUDE.md/learnings and deletes them. F2 O1 cannot ship before the new runner is reachable.
- (B) Three MDConsultingNY consumers lack the source remote. The new command adds it when absent, no prompt.

### F9 Dependencies (both)
`bun install --frozen-lockfile` only when `bun.lock` changed.

### F10 Dry run (both)
`--check` = fetch + diff stat + overwrite list. Replaces risk-scan.

## Deletions (both, conditional on F1 to F6)
run-factory-update.ts merge/partition/restore/temp-commit/resume paths, risk-scan.ts, root-artifact-merge.ts (after F2), reconcile.ts, delta-scan.ts, schema-version-check.ts, analyze-schema-versions.ts usage in the updater (kept for schema-producer-gate.ts), report/log writers, three forward skills (with F8 O1), 11 of 14 fixtures. release-branch.yml stays and gets the strip list (F2 O1).

## Risks
- R1 (B) declaring a mixed directory disposable loses work: the July 28 deploy fixes are the concrete case. Mitigation: printed overwrite list, and a stance that machinery fixes go upstream.
- R2 (B) bytes preserved but old workspace unusable: resume-time failure is the contract, stated in docs.
- R3 (B) F2 O2 relocation can break imports and hooks. Only applies if O2 is chosen.
- R4 (both) bare checkout is not the whole updater: dirty paths, unfinished git op, missing ref, deletion list, `bun install` still need code (~100 lines).
- R5 (both) old consumers must reach the new updater without running the old one.
- R6 (B) no validated runtime yet. Measure cold, warm no-op, and old-consumer adoption after the change.

### F11 Measurement and end-to-end proof (operator addition, A drafted, B to review in rebuttal round 2)
Operator: charting must include measuring the improvement and e2e testing by copying an older real consumer commit (AACC at 22c894bc9, before the 2026-09-21 update) and redoing the update with the new updater; recursive self-improvement stays inside each leaf's bounds.
- Existing harness: `admin-factory-update/test/fixture-harness.ts` already clones an older framework revision into os.tmpdir() as a disposable consumer and publishes a local release (release-publisher.ts). It has no real-consumer fixture and no timing.
- O1 (recommended) Local-only e2e measurement script in the leaf: `git clone --shared <AACC path> <tmp>` at 22c894bc9, synthesize a spec tree (spec is gitignored so it is never in the clone; copy of the real one stays out of any commit), record sha256 of spec + workspace folders, run the new updater against the local framework release ref, assert (a) machinery tree == release tree (`git diff --stat <release> -- <owned paths>` empty), (b) spec/workspace hashes unchanged, (c) exactly one new commit, (d) wall time via `hyperfine` (installed) for cold and warm no-op runs. Baseline: same clone, old runner with all confirms passed, timed once. Numbers land in the leaf's verification, not in a report file.
- O2 Add a real-consumer fixture to the committed suite. Rejected: the framework repo cannot depend on a path outside itself, and consumer data must not enter fixtures.
- Pitfall: 224 MiB pack on AACC, so `--shared` clone not `cp -r`; never run in the live consumer dir.
- Success criteria the operator must set in the round: target wall time (proposed: under 30 s cold on a warm network fetch, under 5 s no-op), zero prompts, zero spec writes.
