# Brief U1: sidecar contract in `integrations/pagespeed/shared.ts`

Worktree: `/home/ivan/.akrogon/worktrees/framework/pagespeed-lab-samples-u1` (detached at `30f55f5b8c257e5b558af4d8cca71d2022fd21bb`, which is the leaf's committed HEAD).

## 1. Goal

Add the `pagespeed-samples.json` sidecar types and boundary parser that collect will use (plan D1, D8), plus the two pure helpers collect needs (representative pick and spread recompute). File owned: `integrations/pagespeed/shared.ts` only.

## 2. Numbered acceptance criteria

1. `parsePagespeedSamplesFile(json: string): PagespeedSamplesFile` validates the sidecar shape below and throws `Error` messages starting `Invalid pagespeed samples file:` (same `pagespeedError`-style pattern as `parsePagespeedFile`, its own prefix string).
2. `representativeSample(slot: LabSampleSlot): LabSlot | null` returns the counted sample at index `floor((n-1)/2)` of counted samples sorted by `metrics['largest-contentful-paint'].value` ascending, or `null` when none is counted.
3. `spreadOfSamples(attempts): Record<string, { low: number; high: number }>` returns per-`LAB_METRIC_IDS` low/high over counted `measured` attempts.
4. Define and export `LAB_METRIC_IDS` in `shared.ts` (same five ids as the const currently in `collect.ts`). `collect.ts` keeps its own copy in this unit; U2 switches it to the shared import. Do not touch `collect.ts`.
5. All exported names are typed strictly, matching existing `shared.ts` style (interfaces, `as unknown as T` returns after require-style validation).

Sidecar shape (D1, the test file's `SampleSlot`/`SampleAttempt` interfaces are the contract):

```ts
interface LabSampleAttempt { slot: LabSlot; fetch_time: string | null; counted: boolean }
interface LabSampleSlot { open: boolean; attempts: LabSampleAttempt[]; spread: Record<string, { low: number; high: number }> }
interface PagespeedSamplesFile { lab: Record<string, Record<string, LabSampleSlot>> } // lab[url][strategy]
```

Parser rules: root is a record; `lab` is a record; each url key maps to a record whose strategy keys are in `STRATEGIES` (`'mobile' | 'desktop'` — reject unknown keys) each validated as a `LabSampleSlot`: `open` is a boolean, `attempts` is an array of `{ slot: validateLabSlot, fetch_time: string|null, counted: boolean }`, `spread` is a record of `{ low: number, high: number }` finite numbers. Reuse the existing private require helpers (`requireRecord`, `requireString`, `requireNumber`, `requireArray`) — they take a `pagespeedError`-prefixed message via a new `samplesError(detail)` factory or accept the same one; match whichever needs the smaller diff.

## 3. Read-first list

- `integrations/pagespeed/shared.ts` — the whole file; `parsePagespeedFile`, `validateLabSlot`, `STRATEGIES`, `LabSlot` are the patterns and types.
- `integrations/tests/pagespeed.test.ts` — the `lab sampling` describe block (`SampleAttempt`, `SampleSlot` interfaces and `readSamples`) is the shape contract.
- `integrations/pagespeed/commands/collect.ts` — read `labPass`/`parsePsiMeasured` only for context on `LabSlot` contents; do not edit.
- Skill folder `ponytail.md` rules.

## 4. Change list and needed interfaces

- `shared.ts`: add `LAB_METRIC_IDS` export (same five ids as in `collect.ts`), `LabSampleAttempt`, `LabSampleSlot`, `PagespeedSamplesFile`, `parsePagespeedSamplesFile`, `representativeSample`, `spreadOfSamples`. Export nothing else new.
- Chunks that must land first: none. Consumed by U2 (`collect.ts`), which runs in the next wave. Owned path: `integrations/pagespeed/shared.ts` only. Shared test resource: none.
- Creation commit: `30f55f5b8c257e5b558af4d8cca71d2022fd21bb`.

## 5. Do-not, reasons and exceptions

- Do not edit `collect.ts`, the test file, or any other file — U2 owns `collect.ts`, tests are locked; a planned test that is wrong returns a mismatch, never a test fix.
- Do not make the parser lenient about unknown strategy keys or missing fields — the sidecar is the leaf's source of truth and a silent bad read resamples paid calls; the exception is a revised brief from A.
- Do not add docstrings/comments beyond what the file's style already uses (it uses none for members); a one-line type comment at the interface level matches the file.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit; to check base behaviour use a second worktree of the base. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 30f55f5b8c257e5b558af4d8cca71d2022fd21bb` and make the unit's returned commit once.

Reasons restated: tests are locked and interfaces are the plan's contract; only A revises them.

## 6. Ordered steps

1. Read `shared.ts` fully; add the types near `LabSlot` and the parser near `parsePagespeedFile`, mirroring its require-helper style.
2. Add `representativeSample` and `spreadOfSamples` as small pure functions; sort counted attempts by LCP ascending, index `Math.floor((n-1)/2)`; spread over counted `measured` attempts for the five `LAB_METRIC_IDS` keys.
3. Run `bun run hooks:typecheck` is not needed; run `bun x tsc --noEmit -p tsconfig.json` only if a root tsconfig covers `integrations/` — check `package.json` scripts first and run the narrowest typecheck that covers the file.
4. Commit one commit on the detached HEAD.

Advisory size: 1 file, under ~15 turns.

## 7. Commands

- Targeted check: `bun test --isolate ./integrations/tests/pagespeed.test.ts` from the worktree root is expected to stay at 7 red `lab sampling`/quota tests (they fail inside collect, not here); a new failure in another test or a load error is yours to fix. Keep output through `akrogon run-check --name u1-shared -- bun test --isolate ./integrations/tests/pagespeed.test.ts` and cite the `check <label>:` line.
- Typecheck: if `package.json` has a script covering `integrations/pagespeed/shared.ts` (look for `framework:typecheck`, `typecheck`, `framework:verify:cheap`), run it via `akrogon run-check --name u1-typecheck -- <cmd>`. Do not run `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

Done when: the four exports exist, the parser validates the contract shape and rejects bad shapes, the typecheck command named is green, and one commit on `30f55f5b8c…` contains only `shared.ts` changes. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
