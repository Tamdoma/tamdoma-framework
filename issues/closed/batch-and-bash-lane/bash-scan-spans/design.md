# Design: bash-scan-spans

## Binding decisions, verbatim

### #43 crash repair lock (hooks-reports-import chart, fork bash-scan-crash)
Operator 2026-09-13: "1a". Repair the crash only: the scanner tracks substitution nesting and the regression test carries a spec-folder path plus a separator inside the substitution. The nested-interpreter, schema-bound copy and non-reconstructable content blocks stay as they are. Foreclosed: relaxing the one-liner rule.

### Core design (batch-and-bash-lane CHART.md, agreed by A, B, Fable)
#43: the splitter returns spans and separators instead of the scanner re-deriving offsets (classify-spec-bash-mutation.ts:781-790). Nested process substitution followed by a guarded write is tested. Lands independently.

### Operator constraint 2026-09-25 Q6
"6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- Q17 helper port, Q18 repairs authority: owned by batch-lane-module and gate-repairs.
- Q19 "19a" keep git add blocked and Q20 "20a" keep the read-only git block: this leaf does not change READ_ONLY_COMMANDS or TRUSTED_RUNNERS.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. This leaf has no auth, secrets or user-visible flow. "No vanity tests" and "mandatory negative and edge-case tests" apply: each test drives the real classifier with a real command string, and the guarded-write test proves the fix is not a scan bypass. The verification is a real invocation of the classifier.

## Leaf architecture
- Owned: `.claude/hooks/validation/classify-spec-bash-mutation.ts` segment scanning, a new span-returning primitive in `.claude/hooks/infrastructure/browser-policy.ts`, and new tests under `.claude/hooks/tests/`.
- Interface (B): the new primitive returns each segment with its original start offset and the separator that ended it. `splitShellSegments` stays as its string projection, so browser-policy.ts:643 and enforcement/rules/integration-write-non-canonical.ts:237 keep their input unchanged. The spec scanner reads spans and never re-searches the command text.
- Regression (B): existing browser-policy and integration-write tests pass unchanged.
- Exclusions: no catch around the crash, no early return that skips a segment, no change to which commands are allowed. No new shell parser.
- Dependencies: none.
