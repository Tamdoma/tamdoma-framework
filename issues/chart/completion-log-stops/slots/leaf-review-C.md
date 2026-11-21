# Leaf Review, Slot C: completion-log-stops

## 1. apply-change-skeleton-in-context

- **Criterion 1 uses a hand-copied subset (4 of 11 wrappers):** `brief.md` lists only 4 skills, omitting the other 7 wrappers (which bind `targeted/apply-change` under other route keys, e.g. `.claude/skills/dev-build-emdash/SKILL.md` frontmatter `routes.targeted/apply-change`). Under `standing-design.md` (section `Standing design lines`), read the catalog dynamically instead of hardcoding a subset. Also note Criterion 2 must invoke `arch-research-keywords` via route `targeted` (`.claude/skills/arch-research-keywords/SKILL.md` frontmatter `routes.targeted`), not `apply-change`.
- **Two "Open for the plan" items settled on `main`:**
  1. `design.md` key choice (text vs frontmatter): none of the 11 wrappers declare a shared-skeleton frontmatter key, and `design.md` excludes editing wrappers—so matching file text is forced, not open.
  2. `design.md` `checkContextDelivery` impact: `.claude/hooks/infrastructure/context-delivery.ts:158-217` hashes the joined page bodies inside the transcript's own first prompt against its own fingerprint lines (`:192-197`), never a live render or stored hash. Existing fixtures under `.claude/hooks/tests/fixtures/context-delivery/` cannot go stale.

## 2. positional-fork-completion

- **Missing binding criterion from `forks/split.md`:** `design.md` commits both `skill-completion.ts` leaves to carry criterion-level fixtures for the other's case, and `halt-outranks-residue` includes Criterion 4 for positional HALT, but `positional-fork-completion/brief.md` has no criterion covering a residue log + `HALT:`. *Consequence:* merge onto `halt-outranks-residue` has one-sided regression coverage.
- **Two "Open for the plan" items settled on `main`:**
  1. Killed positional fork `skillFailure`: **NO—it does NOT carry `skillFailure`.** `.claude/hooks/posttool/posttool-failure-skill.ts:73-75` exits silently when no dispatch exists (positional skills open none at `pretool-skill.ts:504`), and `.claude/hooks/posttool/posttool-taskstop-skill.ts:164-180` completes a TaskStop-killed fork with `terminalEvidence: 'stopped by TaskStop'` and `skillFailure: undefined` (which fails `matchHaltSignal` at `halt-signal.ts:11-21`). *Consequence if built as written:* a TaskStop-killed positional fork whose derived transcript verifies effort will complete as `passed`. Record this settled behavior or pass `skillFailure` in `posttool-taskstop-skill.ts`.
  2. `CompletionResult` `log` callers: all 4 non-test callers (`skill-completion.ts:192`, `pretool-skill.ts:190,209`, `effort-evidence-reconcile.ts:228,306,315`, `recheck-completion.ts:521,615,666,827,847`) never read `result.log` directly—already settled.
- **Unlisted doc contradiction:** `.claude/workflow/orchestrator/invoke-contract.md` (section `Step 6: Invoke`) still says positional skill logs carry frontmatter facts; neither Owned nor Exclusions mentions it.

## 3. halt-outranks-residue

- **Missed `failureEvidence` ordering (`skill-completion.ts:374-378`):** `design.md` reorders `:348-352` (`gateSkipReason`) and `:415-420` (result) while marking the dispatch failure record unchanged. Leaving `:374-378` unchanged writes `'residue coverage in log: ...'` into `dispatch.failure_evidence` (`:388`) even when the notice reports `blocked: HALT`. Update `:374-378` to match.
- **Unspecified adjacent branches (`skill-completion.ts:417-420`):** state explicitly that `LOG_FACTS_UNRESOLVED` stays ahead of `HALT` and `LOG_RESIDUE` stays ahead of `STATUS_FAILED` (`signal.kind === 'failed'`).
- **"Open for the plan" (`residueExcused` + `HALT`) settled on `main`:** `skill-completion.ts:417-419` already falls through to `blocked: HALT` when `residueExcused` is true; reordering preserves it automatically.

## 4. provision-pause-halt-codes

- **Criterion 4 (`bun run test:lens-connector` passes) is a repo-health / test-command claim**, not a product outcome (`standing-design.md`, section `Standing design lines`); drop or fold into Criterion 1.
- **Wrong fact & settled items in `design.md`:** a parity check **already exists** at `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:1389` (`halt-code-inventory` verifies every `CONNECTOR_HALT_CODES` entry appears in `SKILL.md`), and `verify-connector-fixtures.ts` has zero `switch` statements over `ConnectorHaltCode` (no exhaustiveness risk).
- **Missing owned section in `provision.md`:** `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` (section `Return`) unconditionally specifies `DONE` / `Log: ...`; update section `Return` alongside Steps 2, 4, 5 and `Final Step` so the file does not contradict itself.

## 5. apply-change-rerecord

- **Missing owned files for the no-change case:** `brief.md` adds a third zero-change case and requires the existing replay test to pass, but `.claude/workflow/scripts/lib/apply-change-diff.ts:13,139-150` hardcodes `'compositions' | 'write-content'` and throws unless `Object.keys(changed).length === 1` (`:141`), and `.claude/hooks/tests/apply-change-routes.test.ts:274` asserts `['compositions', 'write-content']`. `design.md` omits `apply-change-diff.ts` (and `check-apply-change-proof.ts`) from Owned; without them the leaf cannot satisfy Criteria 2 and 4.
