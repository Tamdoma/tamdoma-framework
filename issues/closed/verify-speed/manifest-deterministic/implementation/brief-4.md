# Brief-4: solo-cause evidence (U4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/manifest-deterministic-u4` (read-only for this unit; all reads below use the authoritative checkout, all writes go to the artifact path)

## 1. Goal

Produce the criterion-4 evidence table: the cause of each solo merge found in `issues/` merge evidence since 2026-10-06, plus the leaves-per-verify measure the merge driver can read after landing (plan D6).

## 2. Numbered acceptance criteria

1. Every solo merge since 2026-10-06 is listed with slug, date, and one cause: manifest-timestamp (conflict hunk is the `_generated` line), manifest-entry (conflict hunk is a file hash entry), or other-file (any other conflicting path, named), each with the evidence path and line or quoted conflict text.
2. The enumeration covers all three sources: (a) `solo: true` in `issues/open/**/state.yaml` (4 known at base: declared-surfaces-contrast, lens-review-hub-publish, motion-coverage-probes, schema-machine-plan), (b) `## *solo merge*` and checksum-conflict sections in `review-B.md` / `review-A.md` / `implementation/report.md` under `issues/closed/`, (c) `issues/log.jsonl` merge-phase transitions.
3. The artifact states the leaves-per-verify measure as an exact runnable command over `issues/log.jsonl` (count of `"to":"merged"` lines grouped by merge run), with the grouping key verified against one real batched merge and holder `review-B.md` merge sections as cross-check. The `batch:` record does not survive in closed `state.yaml` (verified at planning), so it must not be named as the measure.
4. The artifact is complete enough for A to embed verbatim in `implementation/report.md`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/chart/verify-speed/slots/map-C.md` (prior solo-evidence method: state scan plus review-B mentions)
- `issues/closed/analytics-setup/docs-source-identity/review-B.md` ("## 2026-10-07 solo merge" section: the shape of a solo record to mine)
- `/home/ivan/Work/infra/akrogon/src/batch.ts:50-67` (any rebase conflict drops a member to solo)

All `issues/` paths in this brief mean the authoritative checkout: `/home/ivan/Work/infra/tamdoma/framework/issues/`.

## 4. Change list and needed interfaces

- Owns: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/manifest-deterministic/implementation/solo-causes.md` (new file, written directly; never under the worktree `issues/` tree).
- Must land first: nothing. Shared test resource: none. No consumed worker output.
- Makes no worktree change and commits nothing; returns the artifact path plus evidence instead of a commit ID.

## 5. Do-not, reasons and exceptions

- Do not write anything under the worktree `issues/` tree or any other worktree path. Reason: issue artifacts live only in the registered checkout, and the phase move refuses `issues/` files on the branch. Exception: none.
- Do not invent causes; a solo merge whose evidence names no conflicting file is recorded as `unknown` with the evidence path, never guessed. Reason: a wrong classification corrupts the measure. Exception: none.
- Do not quote a search command without re-running it verbatim. Reason: quoted pipes and flags silently change hit sets. Exception: none.
- Do not edit code, run the test suite beyond section 7, or expand into lanes/pile-rule analysis. Reason: out of scope. Exception: a revised brief from A.
- On a source being unreadable or a fourth solo source appearing, record it in the artifact and continue; return a mismatch only if criterion 1 cannot be completed. Exception: a revised brief from A.
- Restated: read three sources in the authoritative checkout, write one evidence file there, classify only from quoted evidence, re-run quoted searches verbatim, and return a mismatch only when the enumeration itself is blocked.

## 6. Ordered steps

1. (AC2a) List `solo: true` states: `grep -rln "solo: true" /home/ivan/Work/infra/tamdoma/framework/issues/open/`. For each, open its `review-B.md`/`review-A.md` merge section for the conflict record.
2. (AC2b) Mine closed solo records: `grep -rln "solo merge" /home/ivan/Work/infra/tamdoma/framework/issues/closed/` plus `grep -rln "checksums.json.*conflict\|conflict.*checksums" .../issues/closed/`; read each hit dated since 2026-10-06.
3. (AC2c) Cross-check `issues/log.jsonl` merge→merged transitions for the same slugs and dates.
4. (AC1) Classify each solo merge from the quoted conflict text and write the table to the artifact path.
5. (AC3) Find one batched merge (two or more slugs reaching `merged` in one run), confirm the grouping key in `log.jsonl`, and state the exact leaves-per-verify command in the artifact.
6. Run the section-7 command once in the worktree as a clean-base sanity check (no code changed by this unit).

Advisory size: 1 file, under 8 turns.

## 7. Commands

The changed-test command only, with the supplied base (run after installing dependencies in the worktree):

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

A runs criterion proof and every `checks` command separately.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the section-7 command is green, and the artifact path is returned with no worktree commit. Paste the enumeration commands with hit counts, the classification table, the verified leaves-per-verify command, and the artifact path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
