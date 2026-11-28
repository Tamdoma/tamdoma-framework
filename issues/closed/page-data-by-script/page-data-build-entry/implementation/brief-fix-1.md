# Worker brief fix-1: Lens closure provenance for built-site source-only edits (check.fix repair, review item B F5)

## 1. Goal

Repair review finding B F5 of leaf page-data-build-entry: a targeted built-site round that edits a writer page or composition (never the derivation-owned derived file) must carry verifiable provenance end to end, so a direct edit of the derived file — silently reverted by the next derivation — cannot pass Lens closure as if it were a source edit. Plan correction 5 in `plan.md` `## Implementation notes — check.fix corrections, 2026-11-25` is the binding record.

## 2. Numbered acceptance criteria

The repro tests are already committed on the lane and red; your job is the product repair that turns them green WITHOUT editing any test:

1. `bun test --isolate ./integrations/tests/lens-closure-proof.test.ts` — 76 tests pass, including:
   - `retains edit_evidence.source_files of a built-site round instead of discarding them`
   - `rejects a malformed source_files shape with the handoff-validator rules`
   - `locateEvidencePaths carries source_files as source-root locations for a built-site round`
   - `the substance verifier refuses a present literal missing from the source root`
   - `the substance verifier closes when both the derived file and the writer source carry the literal` (must stay green)
   - all pre-existing tests, including `regression: a built-site content closure keeps the single-root route with no --content-dir` (must stay green — see criterion 4 note)
2. `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — all pass, including:
   - `evidence paths absent from affected_files are rejected: the rewrite never reaches the deploy list`
   - `a source file listed in affected_files is rejected: review deploy refuses paths outside the project`
   - `evidence paths present in affected_files pass` (must stay green)
   - every pre-existing edit_evidence and schema test (must stay green)
3. `bun run hooks:typecheck` passes.
4. Contract coherence: entries produced before the leaf (no `source_files` key in durable rounds) must not become parse failures — legacy evidence parses as before; only entries that carry the key are provenance-checked. The audit partition `resolvedWithUnverifiableProof` semantics in `verify-closures` must stay intact; extend it ONLY if the existing meaning string already covers "predates the evidence contract" for evidence lacking the source_files key — judge against the live code, do not weaken any partition.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `integrations/lens/closure-proof.ts` — parser, `locateEvidencePaths`, `verifyEditEvidence`, `authorizeClosure`
- `integrations/lens/commands/closure-proof-input.ts` — `loadObservedContent`, root machinery, containment
- `integrations/lens/commands/resolve.ts` and `integrations/lens/commands/verify-closures.ts` — consumers
- `integrations/tests/lens-closure-proof.test.ts` — the committed repro tests (READ them; they define exact expected behavior)
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateEditEvidence` (~line 1162)
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` — the producer contract (already updated by the leaf; do not edit)
- Review finding: `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-build-entry/review-B.md` section "Handed to A" item B F5 and the full F5 text

## 4. Change list and needed interfaces

You own exactly these paths (nothing else):
- `integrations/lens/closure-proof.ts`
- `integrations/lens/commands/closure-proof-input.ts`
- `integrations/lens/commands/resolve.ts` (only if required by the machinery below)
- `integrations/lens/commands/verify-closures.ts` (only if required per criterion 4)
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` and `targeted/apply-change.md` — ONLY if the machine-checked contract text needs to name the retained/verified semantics precisely; smallest possible edit

Required product changes:

a. `closure-proof.ts` `parseEditEvidence`: retain `source_files` when present — validate with the same rules the handoff validator uses (array of non-empty repo-relative forward-slash strings; no leading slash, no `..` segments, no backslashes). `EditEvidence` gains `source_files?: string[]`. Absent key = legacy evidence, parses as before (do NOT make it a parse error — the existing regression test with no source_files must keep passing).

b. `locateEvidencePaths`: when `evidence.source_files` is present and non-empty, emit one `{root: 'source', path}` location per member in addition to the deliverable/content locations. `EvidenceRoot` gains `'source'`.

c. `closure-proof-input.ts` `loadObservedContent`: read source locations under the repository root. Resolve the repo root as an explicit `--repo-root` CLI argument when supplied, else `process.cwd()`. Apply the same realpath + containment + UTF-8 gate treatment as other roots. Look at how `resolve.ts`/`verify-closures.ts` build their roots object and extend it minimally. `EvidenceRoots` gains `repo`/source as needed. Commands already run from the repo root in production; the `--repo-root` flag exists for invocation from another cwd.

d. `verifyEditEvidence` needs no change IF its per-root logic already generalizes (it iterates distinct roots); verify against the committed tests and only touch it if a test shows otherwise.

e. `validate-handoff-schema.ts` `validateEditEvidence`: when `outputs.edit_evidence` is present AND `outputs.affected_files` is a present array: (1) every entry's `paths` member that is a string must appear in `affected_files` — error otherwise (the rewritten file must reach the deploy list); (2) no entry's `source_files` member may appear in `affected_files` — error otherwise (review deploy refuses paths outside the project root). Guard: entries lacking `paths` or `source_files` arrays are already reported by the existing shape checks; don't double-report. When `outputs.affected_files` is absent, add nothing — the handoff shape may not carry it (mockup refine).

f. If `apply-site-annotations.md`'s contract text mismatches the verified semantics (e.g., the "checker matches every literal" sentence), align the sentence minimally. No other doc edits.

The repro commits on the lane (do not cherry-pick or re-apply; they are committed BEFORE your worktree creation point): `d787c65f72` (lens repro), `9d96d0e3e3` (validator repro).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — a red repro test means your product code is wrong; return a mismatch if you believe the test itself is wrong, with evidence.
- Do NOT touch `dev-assemble-batch`, blueprints, or any dispatch doc — the fix-loop input binding is another worker's scope.
- Do NOT weaken the `absent`-substring rule, the fingerprint contract, or any existing refusal.
- Do NOT add a fallback, config knob, or migration — legacy entries simply carry no key.
- Never run `git stash`; set work aside as a WIP commit and `git reset --soft <creation commit>` before returning, making one commit total.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the repro tests in `integrations/tests/lens-closure-proof.test.ts` (the five named in criterion 1) and the validator repro tests; implement (a)–(c). Run the lens test file. (Files: closure-proof.ts, closure-proof-input.ts, resolve.ts as needed.)
2. Implement (e). Run the validator test file.
3. Run `bun run hooks:typecheck`. Fix any typing breakage in your files.
4. Re-read criterion 4 and audit the verify-closures partition behavior for a legacy entry (no source_files): confirm by reading code that it lands in the same partition it did before the leaf. If the parser change altered that path, repair it minimally.
5. Check `apply-site-annotations.md` Step 5 contract text against the final semantics; align minimally if needed.

Advisory size: about 4-6 files, under 60 turns.

## 7. Commands

```
bun test --isolate ./integrations/tests/lens-closure-proof.test.ts
bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Never `akrogon verify`.

## 8. Done-when, evidence and report

All criteria green, one commit on top of creation commit `a287ac1155f99e78d8e5ec7e29df98e8b5237b3c` (to be confirmed — read the actual creation commit from your worktree's initial HEAD), reported back with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
