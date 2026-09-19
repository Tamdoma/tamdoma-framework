# Review B: batch-read-inputs

Base: 47d573dcaac224b4b25253973df43212c836afae
Reviewed head: cac01b826

## Scope checked

Diff vs base: 32 files — three batch SKILL.md (`batch.reads`, turn-1, prohibitions), three prep subroutines (declared keys on manifest rows), 19 injected subroutine docs, `skill-registry.ts` (`batchReads` + rejection), new `check-batch-reads.ts`, both generators, both test files, `AREA.md`.

## Findings

None blocking.

- F-checks: `check-batch-reads.ts` resolves repo root from `import.meta.dir` (same as `inject-context.ts`), classifies mode per item (`repair` field → repair, `review_only` → review, else create), fails on absent key / empty string / non-existent path, skips `null`. `path` rewrite in both generators is `outdir_rel + "/" + path` for every mode — matches D4 and the brief's "repo-rooted in every mode". Repair projection now `del(.status, .kind, .items) + {repair: {...}}` — all other fields pass through; verified by the `rep1` test carrying `spec_path`, `route`, `title`.
- Preflight placement: validator runs per batch before the staged write; staged files are copied only after the whole loop — failure leaves nothing published. Consistent with the merged batch-log-contract control flow.
- Registry: `parseBatchReads` distinguishes absent (null) from malformed ('invalid'); rejection drops the skill with WARN `registry-batch-reads-invalid`. Fallback object sets `batchReads: null`. Negative tests cover non-object `reads` and non-list mode; real-file test parses all three SKILL.md.
- AREA.md: the one touched line names `check-batch-reads.ts`; file exists at `.claude/skills/_shared/scripts/check-batch-reads.ts`. Bare-name style matches the file's convention.
- Doc edits keep dual-mode coherence: `units/*.md` name `work.items[].spec_path` for batch and `unit_spec_path` for direct; manifest access marked direct-only, matching the batch SKILL.md prohibition.
- Recorded limitations (repair producers must supply `spec_path`; `media_path` directory checks skipped in batch; arch repair list inert without a `batch.repairs` map) are honest and within scope.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — 29 pass, 0 fail (rerun by reviewer).
- `bun test ./.claude/hooks/tests/skill-registry.test.ts` — 4 pass (worker evidence).
- `bun run hooks:typecheck` — clean (rerun by reviewer).
- `bun run hooks:parity` — 17 pass; `bun run contracts:verify` — ok (rerun by reviewer).
- `bun run hooks:selftest` — 1532 pass, 0 fail (rerun by reviewer).

## Verdict

ready
