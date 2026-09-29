# Brief 1: shared contract helpers

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Add the three shared helpers to `content-weaver-contract.ts` (plan D5): `pageBodySha256`, anchor-judgment validation, and an extracted `runReviewPageChecks`. Later units (assembly, finalize, verify) import these exact signatures.

## 2. Numbered acceptance criteria

- AC1.1 `pageBodySha256(pagePath: string): string` returns sha256 of `parseMarkdownDocument(file bytes).body`. Test proves it ignores manifest fields (rewrite manifest, same hash) and tracks body bytes (edit body, different hash).
- AC1.2 `validateAnchorJudgments(body, judgedHash, judgments)` returns clean when every body link (Markdown links plus the trailing footer block) has exactly one judgment with matching `anchor_text` and `target_url` and `judgedHash` equals `sha256(body)`. Three tests reject: (a) edited body with old evidence, (b) recomputed generation hash with stale judged hash, (c) retargeted link. One test accepts the clean case.
- AC1.3 `runReviewPageChecks(page, written, ctx)` is exported, takes `ctx: { geography: DossierGeography; allowlist: string[] } | null`, returns `Array<{ reason: RefusalReason; message: string }>`, and `per-site-dispatch.ts` imports it with behavior unchanged.
- AC1.4 Every existing test under `.claude/skills/write-satellite-content/test/` passes unmodified.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D5 and `design.md` "Anchor judgments" plus "One path for every writer"
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`parseMarkdownDocument`, `sha256`, `assertSourcedNumbers`, `assertKnownProperNouns`, `assertMethodologyNote`)
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` (the inline `runReviewPageChecks` closure to extract)
- Pattern to copy: the existing pure exports in `content-weaver-contract.ts` (throw `Error` with `CODE: detail` messages, no I/O except where the signature takes a path).

## 4. Change list and needed interfaces

- `scripts/content-weaver-contract.ts`: add `pageBodySha256`, `validateAnchorJudgments`, `runReviewPageChecks`, and a small body-link extractor both new helpers share. Error codes: `ANCHOR_JUDGMENT_BODY_MISMATCH`, `ANCHOR_JUDGMENT_LINK_MISMATCH`.
- `scripts/per-site-dispatch.ts`: replace the inline closure with the import; the refusal-building loop stays identical.
- `test/content-batch-contract.test.ts` (new, `bun:test`): AC1.1 and AC1.2 cases.
- AC1.3 is proven by the unchanged existing tests (AC1.4).

## 5. Do-not, reasons and exceptions

- Do not change behavior of any existing export; later units and the current tests depend on them. Exception: none.
- Do not touch `scripts/llm/` or delete anything; unit 10 owns deletion. Exception: none.
- Do not write schemas or scripts beyond the three helpers; units 2 and 4-7 own them. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: existing behavior, deletion ownership, and unit boundaries stay intact unless B revises this brief.

## 6. Ordered steps

1. Write `test/content-batch-contract.test.ts` for AC1.1 and AC1.2; run it red.
2. Add the three helpers plus the link extractor to `content-weaver-contract.ts`; run the new test green.
3. Rewire `per-site-dispatch.ts` to the import (AC1.3); run existing skill tests green (AC1.4).
4. Run the section 7 command.

Advisory size: about 3 files and under 14 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1.1-AC1.4 hold with pasted red then green output for the new test and green output for the existing skill tests.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
