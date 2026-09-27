# Plan: bash-scan-spans (synthesis, debate off)

Direct synthesis from brief + locked design + live verification. No positions exist (debate: no).

## Crash mechanism (verified live)

`comm <(ls | sort) && ls .spec/x` with a workspace throws at
`classify-spec-bash-mutation.ts:786` (`command.slice(offset).match(...)[0]` on null).
Chain, each step confirmed in code and by running the classifier:

1. `splitShellSegments` (`browser-policy.ts:254`) tracks `$(...)` depth but not
   `<(...)` / `>(...)`, so it splits inside process substitution.
2. `splitAdditionalSegments` then sees `<(` with no matching `)` in its fragment,
   `commandSubstitutionEnd` returns -1, and `if (expansionEnd < 0) return segments`
   drops the fragment mid-command.
3. `shellSeparators` re-derives offsets assuming segments tile the command, lands
   mid-text, `match` returns null, `![0]` throws.

The throw needs a non-guarded `.spec/` token (guarded tokens block earlier in
`decideGuardedCommand`). Side finding: the guarded-path shape
`diff <(cat .spec/workspaces/<ws>/deliverables/a.md; echo x) <(echo y)` returns
`allowed: true` today because the fragment carrying the guarded path is dropped,
a scan bypass the fix also closes.

## Decisions

- D1: Add a span-returning primitive in
  `.claude/hooks/infrastructure/browser-policy.ts` that tracks `$(...)`,
  `<(...)`, and `>(...)` nesting plus existing quote/heredoc/comment handling.
  Each span carries its text and its recorded separator. `splitShellSegments`
  becomes a string projection over it, so `browser-policy.ts:643` and
  `integration-write-non-canonical.ts:237` keep working unchanged.
- D2: Delete `shellSeparators` in `classify-spec-bash-mutation.ts`.
  `hasPipeConnectedInterpreter` consumes the splitter's recorded separators and
  never re-searches command text. Sub-splits from `splitAdditionalSegments`
  propagate the parent span; introduced boundaries are always `other` because
  `isInterpreterSeparator` matches only `\n` and single `&`, never `|`.
- D3: No `try/catch` around the crash site, no new early return, no change to
  which commands are allowed except the substitution-nesting correction.
  Nested-interpreter, schema-bound copy, and non-reconstructable content blocks
  stay as they are per the #43 lock.
- D4: New test file `.claude/hooks/tests/classify-spec-bash-mutation.test.ts`
  (area convention is one test file per source module; none exists for this
  module today). It holds the brief criteria 1-3 tests plus separator pins.
- D5: Regenerate `.claude/hooks/checksums.json` via
  `bun .claude/hooks/scripts/generate-checksums.ts` as the last write after all
  hook-tree edits, then re-run verification.

## Read-first

- `.claude/hooks/AREA.md` (test sandbox, per-module file, checksum rule)
- `.claude/hooks/infrastructure/browser-policy.ts:240-360` (splitter)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts:781-812` (crash site),
  `:395-455` (sub-split), `:935-1000` (guarded branch)
- `learnings/LESSONS.md`: bun-test `./` prefix, checksums-after-post-generation-edits

## Interfaces

- New `browser-policy.ts` export (implementer names it): input `command: string`,
  output one entry per segment with `text` and the recorded separator string
  (`;`, `|`, `&&`, `||`, `&`, `\n`, `;;`, or null for the last). Empty-segment
  dropping and heredoc/comment behavior stay identical to today.
- `hasPipeConnectedInterpreter` takes spans instead of `(command, segments)`.
  `commandSegments` keeps returning strings.

## Edge notes for implementation

- Recognize `<(` and `>(` only as exact two-char sequences at depth 0, alongside
  the existing `$(` check and before the depth>0 paren-counting branch. Do not
  confuse with `<<` heredoc, `>>`, `>&`, `<&`, `<>`, spaced `< (`.
- Existing `<(` fixtures in `write-lane-reachability.test.ts` (`<(printf x)`,
  `>(cat < payload.yaml)`) hold no separators inside the substitution, so their
  segmentation is unchanged. Their suites must pass unmodified (criterion 4).
- Criterion 1 guarded-path shape returns `allowed: true` today (bypass above);
  after the fix it routes into `decideGuardedCommand` and blocks via the locked
  guarded-substitution rule. The brief requires only no-throw plus a result
  object there, so assert that and record the verdict; a flip to blocked is the
  locked behavior, not a regression.

## Checklist

- [ ] F1 `browser-policy.ts`: span primitive with `<(`/`>(` tracking; `splitShellSegments` as projection (D1)
- [ ] F2 `classify-spec-bash-mutation.ts`: consume spans, delete `shellSeparators` (D2, D3)
- [ ] F3 new `classify-spec-bash-mutation.test.ts`: C1 exact #43 shape
      `comm <(ls | sort) && ls .spec/x` plus guarded-path `;`/`|` in `<(...)`
      and `$(...)` variants return a result object, no throw (D4)
- [ ] F4 same file: C2 nested substitution plus
      `> .spec/workspaces/<ws>/deliverables/x.md` returns `allowed: false`
- [ ] F5 same file: C3 `cat .spec/x | python3 -c "import sys"` still returns
      `spec-bash-write-unresolved` (baseline verdict confirmed pre-change)
- [ ] F6 `bun run hooks:typecheck` passes (criterion 5a)
- [ ] F7 targeted suites pass unmodified: `./.claude/hooks/tests/browser-policy.test.ts`,
      `./.claude/hooks/tests/browser-path-policy.test.ts`,
      `./.claude/hooks/tests/integration-write-non-canonical.test.ts`,
      `./.claude/hooks/tests/write-lane-reachability.test.ts` (criterion 4)
- [ ] F8 `bun run hooks:verify` passes from repo root (criterion 5b)
- [ ] F9 regenerate checksums last per D5, then re-run F6-F8
- [ ] No agent, skill, or human doc is affected by this change.

## Verification

- Direct repro before/after: `classifySpecBashMutation("comm <(ls | sort) && ls .spec/x", "website", null)`
  throws before, returns a result object after.
- `bun test --isolate ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts`
  (note the `./` prefix or bun matches zero tests green).
- `bun run hooks:typecheck` and `bun run hooks:verify` green.

## Open limitation

Genuinely unterminated `$(`, `${`, backtick, or `<(` input still truncates
`splitAdditionalSegments` scanning at the bad fragment (pre-existing tail-drop).
Spans make that path crash-immune, but the tail stays unscanned. Fixing the
truncation itself is out of scope.

## Dependencies and credentials

None. The design names no environment variables, so no `.env` presence check applies.
