# Position

The planning brief is fully decided, so the implementation question is purely *how to build the inert primitives at lowest net complexity while staying byte-additive*. My position: this leaf is one new module plus one config file plus one population pass, and all three should be built by **cloning the idioms already in `.claude/workflow/scripts/classify-merged-issue-roots.ts`** rather than inventing any new shape. That script already is, in miniature, what `lifecycle.ts` must become: a single `#!/usr/bin/env bun` file that exports pure functions and types, shells to git through `execFileSync`/`spawnSync` with `-C <root>`, carries an inline `runSelfTest()` gated by `--self-test`, and self-executes under `if (require.main === module)`. Reusing that exact skeleton is the strongest host-fit available and keeps the "one cohesive module" decision honest.

Two execution-shape choices are not spelled out in the planning brief and I am taking explicit positions on them, because they decide whether the leaf is truly inert:

1. **The self-test must exist but must NOT be registered in `package.json`.** `classify-merged-issue-roots.ts` earns its place in the `framework:verify` chain through `docs:classify-merge`. If I add `lifecycle.ts --self-test` to any npm script, the module stops being inert the moment the leaf merges, which directly violates the non-goal "No `framework:verify`-wired script imports the new module in this leaf." So the self-test ships runnable-on-demand (`bun issues/.scripts/lifecycle.ts --self-test`) and leaf 02 is what wires it into the verify chain. Inertness is enforced by *non-registration*, not by omitting the test.

2. **YAML goes through `js-yaml` directly, never through `.claude/hooks/infrastructure/frontmatter-utils.ts`.** `js-yaml@4.1.1` (+ `@types/js-yaml`) is a top-level `package.json` dependency, so any Bun script in the repo can `import * as yaml from 'js-yaml'`. The repo *does* have a shared `parseYamlObject` helper, but it lives under `.claude/`. Importing it would chain the portable, init-shippable `issues/.scripts/` module back into `.claude/` — breaking both the portability rationale that justified the module's placement and the `framework:verify`/`issues/` source boundary the planning brief deferred to leaf 02. Direct `js-yaml` is the only placement-consistent choice.

Everything else follows the approved planning decision unchanged; I am not relitigating placement, granularity, format, `branchForSlug`, population scope, or the resolved `created` semantics.

# Recommended Direction

## Module skeleton — `issues/.scripts/lifecycle.ts`

Mirror `classify-merged-issue-roots.ts` line-for-line in structure:

```ts
#!/usr/bin/env bun
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import * as yaml from 'js-yaml';

export const ISSUE_PHASES = [
  'P-draft', 'P-synth', 'I-draft', 'I-synth', 'I-ready', 'C-ready', 'C-fix', 'D-merge',
] as const;
export type IssuePhase = (typeof ISSUE_PHASES)[number];
```

- `ISSUE_PHASES` is the single ordered source of truth; `IssuePhase` is `(typeof ISSUE_PHASES)[number]`. Named `ISSUE_PHASES`/`IssuePhase` (not bare `PHASES`/`Phase`) per the planning naming guard so it never collides with blueprint "phases."
- Re-use the existing prefix-parse semantics: either re-export the legacy `parseIssueRootName` shape verbatim, or define `ISSUE_PHASES`-driven parsing and prove byte-identical behavior against the legacy parser in the self-test. The latter is cleaner because it makes `ISSUE_PHASES` the one list and treats the legacy hard-coded `ISSUE_STATE_PREFIXES` array as the thing being subsumed.
- `allowedTransitions`: encode the lifecycle edges as a `Record<IssuePhase, IssuePhase[]>` and an `isAllowedTransition(from, to)` predicate. Edges follow the prefix ladder already documented in the skill (`P-draft→P-synth→I-draft→I-synth→I-ready→C-ready→D-merge`, plus the `C-ready→C-fix→C-ready` repair cycle). This is data, asserted by the self-test — not wired into any runtime path.
- Schema parsers (`parseIssueState`, `parseSeriesState`, `parseIssuesConfig`): each takes the raw file string, runs `yaml.load`, and validates the shape **once** at that boundary, returning a typed record. Inside the module, trust the parsed types. No `?.`, no re-guarding. On malformed input, throw an `Error` naming the offending file and field — no success-shaped fallback.
- `branchForSlug(slug: string): string` returns `` `worktree-${slug}` ``. This folds the three duplicated derivations (`classify-merged-issue-roots.ts:187`, `audit-reference-index-drift.ts:232`/`:404-405`) into one source. Worktree *home* resolution stays out (leaf 05).
- `createdFor(repoPath, root)`: `execFileSync('git', ['-C', root, 'log', '--diff-filter=A', '--follow', '--format=%aI', '--', repoPath])`, split on newlines, take the **last** (oldest) entry. Empty result → `throw new Error(\`created undecidable: no git add for ${repoPath}\`)`. ISO-8601 (`%aI`) keeps the value sortable and unambiguous.

## Schema shapes

Per-issue `state.yaml` (standalone issue — schema defined now, zero such issues exist to populate):

```yaml
slug: <slug>
phase: I-draft          # must be one of ISSUE_PHASES
created: 2026-05-31T08:17:00+00:00   # first tracked introduction of the current representative path
```

Series-master `issues/<series-slug>/state.yaml`, keyed by **clean** leaf slug:

```yaml
series: issue-state-refactor
created: 2026-05-31T08:17:00+00:00
leaves:
  state-foundation: { phase: I-draft, created: 2026-05-31T08:17:00+00:00 }
  read-cutover:     { phase: P-draft, created: 2026-05-31T08:17:00+00:00 }
  # ... one record per SERIES.md leaf
```

`issues/config.yaml` (grounding only, no discovery behavior):

```yaml
issues_root: issues
scripts_dir: issues/.scripts
worktree_root: .claude/worktrees
branch_prefix: worktree-
```

The `created` inline comment ships the resolved Option A definition verbatim in the schema parser doc and in the written files, so leaf 02 cannot misread it as true conception.

## Population mechanics (the part with real edges)

The two live series have different physical sources for "current phase," and population must read each from its real source — this is the single most error-prone part of the leaf:

- `issue-state-refactor`: phase lives on the **seed filename** inside each phase folder. `parseIssueRootName('I-draft-01s-state-foundation')` → `{ state: 'I-draft', slug: '01s-state-foundation' }`.
- `pr-blueprint-phasing`: phase lives on the **leaf-root folder name**; there is no surviving seed `.md`. `parseIssueRootName('D-merge-04s-pr-prompt-intake')` → `{ state: 'D-merge', slug: '04s-pr-prompt-intake' }`.

`parseIssueRootName` is therefore the shared bridge for both shapes — it already strips `.md` and matches the prefix table, so it works unchanged on a filename or a folder name. The slug it returns still carries the `NN<p|s>-` execution marker, but the master key must be the **clean** leaf slug (`state-foundation`, `pr-prompt-intake`) shown in the `SERIES.md` Leaf column. So population applies one marker split:

```ts
const leafMarker = /^(\d{2})([ps])-(.+)$/;   // 01s-state-foundation -> ["01","s","state-foundation"]
```

Master-vs-physical assertion: for every leaf row in `SERIES.md`, resolve exactly one physical artifact, parse its prefix, and assert the phase written to the master record equals that parsed prefix. Zero or multiple physical matches for a leaf is a hard error naming the leaf — this is what makes "exactly one matching state record per materialized leaf" verifiable rather than assumed.

Resolve the issues root from `issues/config.yaml` (`issues_root`) rather than `__dirname` arithmetic, so the population path is portable for leaf 06 instead of hardcoding this repo's depth.

## Inertness proof

- `git diff --stat` must show additions only — zero `R` (rename) rows. Population writes new `state.yaml` files and new `config.yaml`/`lifecycle.ts`; it touches no existing folder name, seed filename, `SERIES.md` State column, or prefix-routing code.
- No existing skill/script gains an import of `lifecycle.ts`.
- The self-test asserts the new parser is byte-identical to the legacy `parseIssueRootName`, validates all eight transitions, round-trips all three schemas, and reproduces both live series shapes from fixtures.

# Risks

- **`js-yaml` portability (leaf 06, not now).** Direct `js-yaml` is correct in *this* repo, but when `issues/.scripts/` ships to a bare project via `init-issues`, that project must also carry `js-yaml`. Flag it as a leaf-06 packaging dependency; do not solve it here.
- **Clean-slug keying is a silent-corruption trap.** If population keys the master by the marker slug (`01s-state-foundation`) instead of the clean slug, every record still *writes* successfully but no longer matches the `SERIES.md` Leaf column, and leaf 02's reader joins on the wrong key. The marker-split + assert-against-`SERIES.md` step is mandatory, not optional polish.
- **Active `pr-blueprint-phasing` worktree.** `worktree-pr-prompt-intake` is live for a leaf of the series whose master `state.yaml` this leaf writes. Population must record the **durable folder-name prefix** (`pr-prompt-intake: D-merge`) from the main/worktree checkout it runs in, not anything transient about the mid-merge worktree. The series-master file is additive at the series root and does not touch the worktree's leaf folder.
- **`created` is a bulk-import date, by design.** Every target resolves to the `add issues` commit, so the value is honest-but-coarse ("first tracked at current path"). The schema's inline definition is the only thing preventing leaf 02 from over-trusting it. Risk is misuse downstream, not derivation failure.
- **Windows CRLF.** Write `state.yaml`/`config.yaml` with `\n` line endings and a trailing newline so `git diff --stat` stays clean and matches the repo's other generated YAML.
- **Typecheck coverage.** `hooks:typecheck` is scoped to `tsconfig.hooks.json` and will not see `issues/.scripts/`. Bun type-checks `.ts` at run, so the self-test still catches type errors; wiring `lifecycle.ts` into a tsc project is a leaf-02 concern, consistent with the deferred import decision.

# Simpler Alternative

If the operator prefers test discovery over a self-executing flag, replace the inline `runSelfTest()` with a colocated `issues/.scripts/lifecycle.test.ts` run by `bun test`. This is idiomatic in the repo too (`default-browser-policy.test.ts`, `pre-gate-core.test.ts`) and Codex's "tests/fixtures allowed" softening permits the second file. I still recommend the inline `--self-test` form because it preserves the "one cohesive module / keep it one file" planning decision and matches the exact script this module is cloning — but the `.test.ts` split is a clean fallback and equally inert as long as it is not added to `framework:verify`.

A second, smaller simplification: `issues/config.yaml` could ship only `issues_root` and `branch_prefix` (the two values the module actually consumes this leaf) and let `scripts_dir`/`worktree_root` land when a consumer needs them. I lean against trimming because the planning brief calls for "explicit Tamdoma grounding paths," and these four are the grounding set — but a minimal two-key config is defensible under YAGNI.

# Checklist

### Module — `issues/.scripts/lifecycle.ts`
- [ ] Create the file with the `classify-merged-issue-roots.ts` skeleton (`#!/usr/bin/env bun`, `fs`/`path`/`execFileSync`, `if (require.main === module)`).
- [ ] `ISSUE_PHASES` ordered const + `IssuePhase` union derived from it.
- [ ] Prefix parser whose output is asserted byte-identical to legacy `parseIssueRootName`.
- [ ] `allowedTransitions` table + `isAllowedTransition`; data only, unwired.
- [ ] `parseIssueState` / `parseSeriesState` / `parseIssuesConfig` via `js-yaml`, validate-once-at-boundary, throw-with-path on malformed input.
- [ ] `branchForSlug(slug)` → `worktree-${slug}`.
- [ ] `createdFor(repoPath, root)` via `git log --diff-filter=A --follow --format=%aI`; throw naming the path if empty.

### Config
- [ ] Write `issues/config.yaml` with `issues_root`, `scripts_dir`, `worktree_root`, `branch_prefix`; no discovery logic.

### Population (additive; renames nothing)
- [ ] `issues/issue-state-refactor/state.yaml` — phase per leaf from the **seed-filename** prefix; clean-slug keyed; current states (`state-foundation: I-draft`, the other five `P-draft`).
- [ ] `issues/pr-blueprint-phasing/state.yaml` — phase per leaf from the **folder-name** prefix (`pr-prompt-intake: D-merge`, `pr-angle-checkpoint: P-draft`, ...).
- [ ] No standalone per-issue `state.yaml` (none exist beyond the two series).
- [ ] Apply the marker split (`^(\d{2})([ps])-(.+)$`) to derive clean leaf slugs; assert each master record matches its physical prefix and that `SERIES.md` has exactly one physical artifact per leaf.
- [ ] Derive `created` from git first-add per representative artifact; halt naming the path on any non-derivable target.

### Preservation / inertness
- [ ] Every existing folder + seed filename byte-unchanged.
- [ ] No runtime path imports `lifecycle.ts`; self-test NOT registered in `package.json`.
- [ ] `SERIES.md` State column untouched.
- [ ] `git diff --stat` shows additions only — zero rename rows.

### Verification
- [ ] Inline `--self-test`: phase parsing, legacy-parser parity, all transitions, branch derivation, all three schema round-trips, both series shapes from fixtures.
- [ ] Confirm no prefix-routing or rename logic changed.

### Recorded tensions (not leaf-01 work)
- [ ] Record missing `issue-series-structure.md` (`reference-index.md:328`) for follow-up.
- [ ] Record the `issues/.scripts/` → `framework:verify` import-vs-adapter decision as leaf 02's call.

## Rebuttal Addendum

Codex's independent implementation position and mine converge on almost everything load-bearing: one cohesive `issues/.scripts/lifecycle.ts`, `ISSUE_PHASES`/`IssuePhase` from one ordered tuple, the transition table, legacy-parity `parseIssueRootName`, `branchForSlug(slug)` with no path logic, `js-yaml` with validation confined to the parser boundary and typed values trusted inside, pure-YAML files, populate-from-actual-physical-shape with a master-vs-physical assertion, `created` from `git log --diff-filter=A` first-add with fail-don't-fabricate and the "first tracked introduction of the current representative path" meaning preserved, the embedded `--self-test` lane in the `classify-merged-issue-roots.ts` style, and inertness (this leaf must not become a read-cutover leaf) as the prime risk. None of that is in dispute.

Two schema-shape choices in Codex's position go past the approved planning decision; one verification idea of Codex's is better than mine and I adopt it.

**1. Per-leaf `state.yaml` files for series leaves — over-models, and contradicts the approved acceptance wording (material).** Codex's checklist calls for both the series-master files *and* "one `state.yaml` in each materialized issue/leaf root … for every materialized leaf in both live series." The approved planning Judge Synthesis settled this exact question the other way: "One master `issues/<series-slug>/state.yaml` keyed by leaf slug; acceptance = exactly one matching state record per materialized leaf **(not necessarily a per-leaf file)**," and the planning population checklist writes only the two series masters plus "a per-issue `state.yaml` for any standalone prefixed root (none exist in the current tree beyond the two series)." Codex reads "exactly one matching state **record**" as "one **file** per leaf"; planning explicitly defined a record as a master entry, not a file. Writing both creates a dual source of truth — each leaf's phase/created would live in the master *and* in a per-leaf file with no rule for which wins on drift — which is exactly the "unneeded lifecycle metadata that later leaves would have to preserve" that Codex's own Risk #2 warns against. It is also physically ambiguous for `issue-state-refactor`: its leaves are flat seed *files* with no per-leaf folder, so a per-leaf `state.yaml` has no clean home (`01-foundation/state.yaml`? a sibling of `planning/`/`implementation/`?), whereas the master record keyed by clean slug has exactly one unambiguous home. Smallest safe fix: master records only, keyed by clean leaf slug; reserve standalone per-issue `state.yaml` for genuine standalone prefixed roots — of which there are currently zero.

**2. Storing `branch` in `state.yaml` — re-scatters the value `branchForSlug` exists to centralize (moderate).** Codex's schema carries a `branch` field, populated via `branchForSlug(slug)`. But `branch` is a pure function of the slug, and the slug is already the record's key. The whole justification for putting `branchForSlug` in the module — folding the duplicated `worktree-${slug}` derivations at `classify-merged-issue-roots.ts:187` and `audit-reference-index-drift.ts:232`/`:404-405` into one source — is undercut the moment that derived value is frozen into every state record: the branch then lives in the function *and* in N data files, the exact scatter this leaf removes. Any reader needing the branch is already importing the module and can call `branchForSlug(slug)`. Smallest safe fix: keep `branch` out of the stored schema and derive on read. (Again Codex's own Risk #2 — over-modeling the YAML — argues against Codex's own checklist line here.)

**3. Endorsed: Codex's explicit "no runtime import" check beats my prose assurance (credit).** My position enforced inertness by *not registering* the self-test and asserting that no runtime path imports the module. Codex makes that a concrete verification step — an automated check that no existing framework or skill code imports `issues/.scripts/lifecycle.ts` (an `rg` over `.claude/`, `package.json`, hooks, and skill scripts returning zero hits). That is a reg-testable inertness proof rather than a manual claim, and it should live in the self-test or the verification checklist. Adopted.

Net: the two positions are fully mergeable. The only real synthesis decisions are the two schema-shape questions above, and both resolve on DRY plus the inherited acceptance wording — no user call required.

## Addendum Log

- 2026-05-31: Initial independent Claude implementation position written from the approved planning synthesis (`../planning/plan.md`) and live repo grounding. Takes explicit positions on two execution-shape questions the planning brief left implicit — self-test ships runnable-on-demand but unregistered to preserve inertness, and YAML goes through top-level `js-yaml` rather than the `.claude/` helper to keep the module portable. No active worktree for this series, so written in the main checkout.
- 2026-05-31: Claude implementation rebuttal addendum written against Codex's independent implementation position only (Codex's rebuttal addendum left unread, still pending). Converged on module shape, YAML boundary discipline, populate-from-physical-shape, git-anchored `created`, and the embedded `--self-test`. Pushed back on two over-modeling points — per-leaf `state.yaml` files for series leaves (vs master records, against the approved acceptance wording) and storing a derivable `branch` field — and adopted Codex's explicit no-runtime-import verification check. Leaf stays `I-draft` pending Codex's rebuttal addendum.
