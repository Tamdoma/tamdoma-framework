# Plan: content-weave-ban-inputs (synthesis, debate off)

Direct synthesis from `brief.md` + `design.md` + live surfaces. No positions or
rebuttals exist (`debate: no`). Criterion-4 gates verified green at baseline on
2026-09-22: `hooks:parity` 17 pass, `contracts:verify` ok, `bun test
./.claude/skills/write-satellite-content/test/` exit 0 (1 file, script-style asserts).

## Read-first

1. `.claude/workspaces/seo/satellite-network/phase-input-map.json` — map entry to extend.
2. `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — `phaseInputPaths` (:80-87), resolver map (:222-225), Usage (:231).
3. `.claude/hooks/tests/orchestrator-wrapper.test.ts` — map pin test (:261-270), CLI spawn pattern (:150-170, :210-230).
4. `.claude/workspaces/seo/satellite-network/runbook.md` — rows 8, 10, 11 (:40-43).
5. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `bannedWordSystemPrompt` (:429-432).
6. `.claude/skills/write-satellite-content/subroutines/prep/banned-word-system-prompt.md` — steps to rewrite (:58-68).
7. `.claude/skills/write-satellite-content/subroutines/validation/preflight.md` — `MISSING_INPUT` rule (:60).
8. `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` — tic shape. Not the `test-audit-satellite-network` copy.
9. `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json` — phrases shape.
10. `.claude/hooks/infrastructure/paths.ts` — canonical `repoRoot()` re-export.
11. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — has zero phase-input assertions; no change needed.

## Decisions

- D1: `per-site-content-weave` becomes exactly 5 entries, existing 3 first then appended framework pair, banned file first to match handoff key order:
  `02-schema/schema.json`, `04-content/dilutors.json`, `04-content/link-plan.json`,
  `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`,
  `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json`.
  Design Q2 shorthand omits the `.claude/skills/` prefix; the brief's explicit
  full paths win because the D2 rule keys on the `.claude/` prefix and the live
  files sit under `.claude/skills/`. Side effect, intended: editing a shipped ban
  file changes the idempotency hash and reruns every site's content-weave.
- D2: `phaseInputPaths` gains one global prefix branch, first in the chain so later
  prefix rules (provider-dossier's `00-network/`) slot alongside; exact-name rules
  and the `siteRoot` fallthrough stay untouched:
  `input.startsWith('.claude/') ? join(repoRoot(), input) : ...`
  Trailing slash in the prefix so a file named `.claude-foo` never misroutes.
  `repoRoot` is imported from `../../../../hooks/infrastructure/paths` (same depth
  as the existing `phase-precondition` import). The function is exported for tests;
  name and signature stay. `loadPhaseInputMap` is unchanged.
- D3: new resolver mirrors the existing build/resolve two-tier but hardcodes the two
  D1 literals (precedent: `buildImageBootstrapHandoffInputs` hardcodes canonical
  paths; no filename sniffing, no map read):
  `ContentWeaveHandoffInputs { banned_token_path: string; universal_voice_bans_path: string }`,
  `buildContentWeaveHandoffInputs(): ContentWeaveHandoffInputs` (pure, `join(repoRoot(), ...)`),
  `resolveContentWeaveHandoffInputs(): Promise<ContentWeaveHandoffInputs>` (zero-arg;
  fewer params still satisfies the resolver Record, avoids unused params),
  map entry `'content-weave-handoff-inputs'`, Usage string extended with the new command.
  No existence check inside; tests assert existence.
- D4: runbook row 10 becomes verbatim: "Produces content pages. Resolve handoff inputs
  with `bun .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts content-weave-handoff-inputs <network-id> <site-id>` and assign its JSON output to `handoff.inputs` before dispatch."
  Rows 8 and 11 are untouched.
- D5: new `.claude/skills/write-satellite-content/scripts/banned-word-fragment.ts`,
  sync, exports `buildBannedWordFragment(bannedTokenPath, universalVoiceBansPath):
  { tokens: string[]; fragment: string }`. Union semantics mirror
  `bannedWordSystemPrompt` exactly (trim, drop empties, dedupe, default sort);
  tokens are computed once, then `fragment = bannedWordSystemPrompt(tokens, [])`
  so formatting stays owned by the existing function. `phrase_patterns` and
  `phrase_repetition_threshold` are read never, only `banned_tokens` and `phrases`.
  CLI: `bun <script> <bannedTokenPath> <universalVoiceBansPath>` prints
  `{"tokens":[...],"fragment":"..."}` + newline; errors go to stderr with nonzero
  exit. Module guard mirrors `orchestrator-wrapper.ts` (`require.main === module`)
  so both CLIs share one proven mechanism.
- D6: halt strings, locked:
  missing/unreadable file: `HALT: BANNED_WORD_LIST_NOT_FOUND: [<path as passed>]`;
  present file missing its key: `HALT: BANNED_WORD_LIST_INVALID: [<file>] missing key [<key>]`;
  key present but not `string[]`: `HALT: BANNED_WORD_LIST_INVALID: [<file>] invalid key [<key>] (expected string[])`;
  unparseable JSON: `HALT: BANNED_WORD_LIST_INVALID: [<file>] invalid JSON`.
  Empty arrays are valid (no special case). `MISSING_INPUT: <list>` stays doc-level
  in `preflight.md:60` and SKILL.md Startup; no code change.
- D7: `banned-word-system-prompt.md` Procedure steps 1-5 are rewritten to invoke the
  D5 CLI with the handoff paths, state both live shapes
  (`{_schema_version, banned_tokens: string[], phrase_patterns: string[], phrase_repetition_threshold: number}`
  and `{_schema_version, phrases: string[]}`), name the D6 halts, and pass `{tokens,
  fragment}` to the provider call and paragraph scan. Frontmatter inputs are untouched;
  `layout_plan_path` stays (owned by layout-plan-retirement).
- D8: tests. In `orchestrator-wrapper.test.ts` add 3 tests, touch none existing
  (the "unchanged declarations" test keeps asserting only image-bootstrap + build):
  map pin (full 5-entry equality for `per-site-content-weave`, exact D1 order),
  two-site-root resolve (imported `phaseInputPaths` with two fake roots; framework
  entries identical, absolute, `existsSync`; site entries differ by root),
  handoff CLI (build + resolve + spawned `content-weave-handoff-inputs` with
  `TAMDOMA_TEST_SPEC_ROOT`, JSON deep-equal, absolute, existing).
  New `.claude/skills/write-satellite-content/test/banned-word-fragment.test.ts` in
  `bun:test` style (`test`/`expect`, extensionless relative imports, repo root via
  `resolve(import.meta.dir, '../../../..')`, no `as unknown` casts): happy path on
  shipped files asserts non-empty sorted tokens containing tic-only `furthermore`
  and universal-only `ever evolving`, fragment containing both, and `phrase_patterns`
  value `^top-[0-9]+` absent from tokens and fragment; missing file asserts
  `BANNED_WORD_LIST_NOT_FOUND`; malformed shapes assert `BANNED_WORD_LIST_INVALID`
  naming file and key; CLI smoke spawns the script on shipped files and parses stdout
  JSON; `MISSING_INPUT` is a separate test asserting `preflight.md` still declares the
  halt. No change to `test-satellite-network-blueprint.ts` (it asserts no map entries),
  `per-site-dispatch.ts`, either data file, or `kit/quickref.md`.
- D9: gates are exactly the criterion-4 commands (see Verification). No repo gate
  typechecks the touched files (`hooks:typecheck` covers hooks+workflow only,
  `skills:typecheck` covers a fixed file list, `tsconfig.skills.json` is known-red
  per learnings 2026-09-13); do not chase `tsc -p tsconfig.skills.json`.
- D10: `phaseInputPaths` is also edited by provider-dossier (`00-network/` rule);
  rules are prefix-disjoint, second merger rebases. review-page-contracts extends the
  D3 resolver downstream (blocked by this leaf, no action here). layout-plan-retirement
  removes `layout_plan_path` without touching this leaf's files.

## Interfaces

```ts
// orchestrator-wrapper.ts
export function phaseInputPaths(networkId: string, phase: string, siteRoot: string): Promise<string[]>;
export interface ContentWeaveHandoffInputs { banned_token_path: string; universal_voice_bans_path: string; }
export function buildContentWeaveHandoffInputs(): ContentWeaveHandoffInputs;
export function resolveContentWeaveHandoffInputs(): Promise<ContentWeaveHandoffInputs>;
// banned-word-fragment.ts
export function buildBannedWordFragment(bannedTokenPath: string, universalVoiceBansPath: string): { tokens: string[]; fragment: string };
```

## Acceptance criteria

- AC1 (brief C1): map lists the D1 entries; `.claude/` entries resolve from repo root;
  `content-weave-handoff-inputs <network> <site>` prints both absolute existing paths;
  runbook row 10 carries the D4 instruction; two-site-root and map-pin tests pass.
- AC2 (brief C2): script exports D5, unions/sorts `banned_tokens` + `phrases`, fragment
  equals the existing prompt function output, ignores `phrase_patterns`/`threshold`;
  subroutine steps invoke the script and state both shapes.
- AC3 (brief C3): happy-path test shows a token from each file in the fragment;
  `BANNED_WORD_LIST_NOT_FOUND`, `BANNED_WORD_LIST_INVALID` (file + key), and
  `MISSING_INPUT` are each covered by a separate test.
- AC4 (brief C4): `bun run hooks:parity && bun run contracts:verify` and
  `bun test ./.claude/skills/write-satellite-content/test/` pass.

## Worked scenario

Network `n1`, sites `a` and `b`. Operator runs the D4 command for each site; both
print identical `banned_token_path` (under `arch-differentiate-satellite-anatomy`)
and `universal_voice_bans_path` (under `arch-define-entity`). `phaseInputPaths(n1,
per-site-content-weave, rootA/B)` returns 5 paths; entries 4-5 are identical absolute
existing files across roots. `buildBannedWordFragment` on the shipped files returns
~71 sorted tokens including `furthermore` and `ever evolving`, fragment
`Avoid these banned tokens exactly: ...`; a missing path throws `NOT_FOUND`, a JSON
file without `banned_tokens` throws `INVALID` naming file and key, and a handoff
without `banned_token_path` halts `MISSING_INPUT` at preflight.

## Ordered checklist

1. `phase-input-map.json` — D1 entries (AC1).
2. `scripts/orchestrator-wrapper.ts` — D2 rule + export, D3 resolver + Usage (AC1).
3. `runbook.md` — D4 row 10 (AC1).
4. `write-satellite-content/scripts/banned-word-fragment.ts` (new) — D5 + D6 (AC2).
5. `write-satellite-content/subroutines/prep/banned-word-system-prompt.md` — D7 steps (AC2).
6. `.claude/hooks/tests/orchestrator-wrapper.test.ts` — D8 wrapper tests (AC1).
7. `write-satellite-content/test/banned-word-fragment.test.ts` (new) — D8 fragment tests (AC3).
8. Run Verification (AC4). Explicit non-changes: blueprint test, `per-site-dispatch.ts`,
   both data files, all `layout_plan_path` entries, the "unchanged declarations" test.

## Docs affected

- `.claude/workspaces/seo/satellite-network/runbook.md` (human operator doc): row 10 gains the D4 resolve-and-assign instruction.
- `.claude/skills/write-satellite-content/subroutines/prep/banned-word-system-prompt.md` (agent subroutine doc): steps 1-5 invoke the D5 script and state both file shapes.

## Verification

```bash
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/write-satellite-content/test/
bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts
```

## Open limitation

- L1: the writer still requires `layout_plan_path` after this leaf, so content-weave
  keeps halting without a layout plan until layout-plan-retirement lands.

## Credentials and dependencies

- Credentials: none (brief + standing design: no auth, no secrets, no browser); no env check required.
- Dependencies: none; execution needs no ordering.
