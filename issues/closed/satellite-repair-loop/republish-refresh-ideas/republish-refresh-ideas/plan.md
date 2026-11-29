# Plan: republish-refresh-ideas

Slot A plan.synthesis, 2026-11-28. Brief and design at this leaf folder. No credentials (`akrogon status` shows no `Missing:` lines, `env_names: []`). `grounding.index` = `docs/reference-index.md` read; relevant area: `.claude/skills/AREA.md` skills plus satellite-network workspace. Checks config: `cheap` = `bun run framework:verify:cheap`; merge `verify`. No model or paid stage in this leaf.

## Design open questions, resolved

- `idea_id` rule: `refresh-<slug>-<first 8 hex of randomUUID()>`. Readable in ledgers, collision-proof within an entry; the ledger schema requires only minLength 1 and nothing else consumes the id's shape.
- `rationale` value: the constant `'Operator-requested rewrite through republish --refresh'`. Required non-blank prose per schema; both angle and rationale are schema-optional-freeform strings consumed only as model-facing brief content (no downstream code branches on them — verified: the only `.angle`/`.rationale` readers are brief-schema shape and an unrelated probe record).

## Decisions

- D1: CLI grammar for `republish.ts`: positional `network_id site_id`, then flags: `--confirm` (any position among flags, exactly one required) and strict repeatable pairs `--refresh <slug> --angle <text>`. A malformed structure (dangling `--refresh` without its following `--angle <text>`, or an unknown token) exits nonzero with the existing `MISSING_INPUT`-style usage error; `--confirm` missing keeps `MISSING_CONFIRM`. Parsing pairs is a pure exported function so `republishSite` and the CLI cannot diverge.
- D2: Input-only refresh validation (blank angle after trim -> `REPUBLISH_REFRESH_ANGLE_BLANK`; the same slug twice in one invocation -> `REPUBLISH_REFRESH_DUPLICATE`) lives in `republishSite` before any ledger write, central for CLI and library callers. Within-invocation duplication is read as duplication under the design's pitfall rule (it is not reopening locked scope: the design names only the entry-state case; this closes the adjacent implementation choice the same way).
- D3: `source_body_sha256` is `pageBodySha256(join(networkArtifactRoot(networkId), siteId, '04-content', 'pages', slug + '.md'))` — the same file and function prepare-briefs.ts `pageHash` uses (`join(artifactRoot, siteId)` where artifactRoot is `networkArtifactRoot`). Hashing is computed once per pair before the write; it cannot go stale inside the ledger lock because the page file is not the ledger. Real open limitation: a live body edited concurrently with the republish run makes the written hash stale by the same race every producer of hash-bound ideas already accepts; not addressed here.
- D4: All ledger-state-dependent refresh validation runs inside the pure synchronous mutate callback of `updateNetworkLedger` (in this order before any state assembly: for each pair, page exists under the artifact root -> `REPUBLISH_REFRESH_SLUG_UNKNOWN` naming the slug; slug present in `04-content/weave-manifest.json` pages -> same code naming the slug; slug already held by a pending refresh idea in the site's entry -> `REPUBLISH_REFRESH_PENDING` naming the slug). A halt inside mutate happens before `writeJsonAtomic`, so the ledger bytes are unchanged; a halt in the pre-validation happens before the lock. Duplication is detected against the locked ledger, never the pre-read, so a concurrent appender cannot slip a second pending refresh past the check.
- D5: New and add placements carry the refresh ideas directly on the created entry's `ideas` list (`CycleIdea` rows, outcome pending, planned_slug null) instead of a second `appendCycleIdeas` pass; the append placement uses `appendCycleIdeas` on the open entry. `suggestions_sha256` stays exactly as today (locked by link-allocator D8 only for new_article entries; refresh-only entries are invisible to that check, verified link-allocator.ts:205).
- D6: A no-pairs invocation is byte-for-byte today's behavior including the `already_open` write-free early return. With pairs on the append placement the outcome stays `already_open` (no new union variant — the outcome names entry placement, not idea count) and the mutation appends the ideas with no republish phase-log event, matching the existing rule that `already_open` writes no phase-log row. The CLI line reports the appended refresh count when pairs were given.
- D7: `deployedEntryPlacement` is unchanged; the swap opener reuses it and gains refresh behavior for free because the refresh write happens in republish's own mutation, not in the placement check.

## Read-first list

1. `.claude/skills/admin-satellite-republish/scripts/republish.ts` — target file; placement, write order, CLI block.
2. `.claude/hooks/tests/republish.test.ts` — fixture style, `writeFixture`/`readLedger`, ledger byte-comparison pattern, `runRepublishCli`.
3. `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `UpdateIdea` refresh kind, `appendCycleIdeas`, `openUpdateCycle`, `addOpenCycleSite`.
4. `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkArtifactRoot`, `siteArtifactRoot`.
5. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `pageBodySha256` (line 1514), `parseMarkdownDocument`.
6. `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `pageHash`/`manifestSlugs`/`SOURCE_MISSING` test (the consumer this leaf must agree with).
7. `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `runBound`/`writeLedger`/`writePage`/`writeWeaveManifest`/`writePools` fixture helpers, AC4.5 refresh test, the live republish-and-swap describe.
8. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — cycle_idea refresh shape (angle and rationale required strings).
9. `.claude/workspaces/seo/satellite-network/runbook.md` — line 42 command row, `## Rework` table (lines 68-77).
10. `.claude/skills/admin-satellite-republish/SKILL.md` — description frontmatter and step 3.
11. `learnings/LESSONS.md` — read; no lesson applies (lessons concern paid runs, parallel fixture pinning and browser timing; this leaf is a free ledger mutation).

## Interfaces needed (all exist)

- `pageBodySha256(pagePath)` — content-weaver-contract.ts.
- `appendCycleIdeas`, `openUpdateCycle`, `addOpenCycleSite`, `UpdateIdea` — update-cycle.ts.
- `networkArtifactRoot` — network-paths.ts.
- `updateNetworkLedger`, `readNetworkLedger` — satellite-ledger.ts.
No new machinery.

## Criterion proofs and red-first tests

### C1 — refresh idea written (open and append placements)

Test: new cases in `.claude/hooks/tests/republish.test.ts`:
- open placement: deploy log + snapshot + a real page at `<repoRoot>/seo/satellite-network/<networkId>/site-1/04-content/pages/page-one.md` plus a weave-manifest listing it; `republishSite(networkId, 'site-1', now, [{slug:'page-one', angle:'seasonal pricing angle'}])`; assert outcome republished, exactly one idea, kind refresh, slug, angle verbatim, rationale constant, `source_body_sha256 === pageBodySha256(<the same page file>)`, `idea_id` matches `/^refresh-page-one-[0-9a-f]{8}$/`, outcome pending, planned_slug null, and `validateLedger` passes.
- append placement: seed an open entry (first republish or fixture cycle), run with pairs for two slugs, assert `already_open` outcome and the entry holds both appended ideas in pair order and no phase-log republish row was added for the append.
Proof command (covers C1+C3+C4): `akrogon run-check --name republish-criteria -- bun test ./.claude/hooks/tests/republish.test.ts`
Size: seconds. Rerun trigger: any change to republish.ts, update-cycle.ts, network-paths.ts or content-weaver-contract.ts — the leaf's own test inputs, replayed directly (no recordings, no consumers beyond this suite).

Red-first demonstration: the open-placement test passes a 4th argument the current signature ignores; the ledger shows `ideas: []` and the test fails on the ideas length and hash assertions. Recorded below.

### C2 — written refresh idea accepted by prepare-briefs (not SOURCE_CHANGED)

Test: one case added inside `describe('planRun on a live republish-and-swap ledger')` in `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (reuses `runBound`, `writeConfig`, `writeSite`, `writePage`, `writeWeaveManifest`, `writePools`, `writeLedger`):
- seed site-1 (config, sitemap, pools, providers, persona), page `page-a` with a fixed body, weave-manifest listing it; ledger holds an already-open cycle entry for site-1; deploy log row + `publishSnapshot` are not needed for placement because the entry is already open — the run exercises the append placement.
- real `republishSite(NETWORK_ID, 'site-1', undefined, [{slug:'page-a', angle:'seasonal'}])` through `runBound`.
- real `planRun(NETWORK_ID)` (and, as belt, `runPrep` exit 0): assert the emitted unit `site-1/page-a` exists with `review_only`, the brief's `update.ideas` holds the idea with `source_body_sha256` equal to `pageBodySha256` of the fixture page, and the written ledger keeps the idea `status: pending` with no rejection row (a SOURCE_CHANGED or SOURCE_MISSING rejection would flip outcome.rejected and drop the unit).
Proof command: `akrogon run-check --name prep-refresh-accepts -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
Size: minutes (the file's full suite; no narrower stable selector exists for one case). Rerun trigger: changes to republish.ts, prepare-briefs.ts, update-cycle.ts.

Red-first demonstration: current `republishSite` drops the 4th argument; the entry keeps zero ideas, `planRun` emits no unit for the idea-driven entry (firstBuild is false because the weave-manifest exists), and the assertions on unit presence fail. The hash-agreement property is the mechanism of the test itself — if implementation hashed raw file bytes instead of `pageBodySha256`, prepare-briefs would reject SOURCE_CHANGED and the unit would vanish (the design's pitfall 7); this failure is observable in the same assertions, so the missing-implementation red covers the deliberate-break demonstration at planning, and implement records the green. Recorded below.

### C3 — halts with named codes, ledger bytes unchanged

Test cases in `republish.test.ts`, each byte-comparing the ledger before/after:
- unknown slug (no page file): `REPUBLISH_REFRESH_SLUG_UNKNOWN` naming the slug.
- page exists but absent from weave-manifest: `REPUBLISH_REFRESH_SLUG_UNKNOWN` naming the slug (same code — matching prepare-briefs' single SOURCE_MISSING reason for both).
- blank angle (`'  '`): `REPUBLISH_REFRESH_ANGLE_BLANK` — validated even before page checks (input-only rule D2).
- repeated slug with a pending refresh in the open entry: first invocation appends it, second invocation with the same slug halts `REPUBLISH_REFRESH_PENDING` and the ledger bytes are unchanged, while a different slug would still append.
- same slug twice in one invocation: `REPUBLISH_REFRESH_DUPLICATE` (decision D2).
- CLI surface: `runRepublishCli` with `--confirm --refresh page-one --angle seasonal` exits 0 and prints the refresh line; blank-angle CLI exits nonzero naming the code.
Same proof command as C1.

Red-first demonstration: current implementation ignores the pairs entirely, so every halt expectation fails with 'expected rejection' and the ledger-unchanged assertions pass trivially for the wrong reason — the named-code assertions are the red. Recorded below.

### C4 — no `--refresh` behaves as today

Proof: the existing republish tests stay green, same command as C1. No new test. The new tests never alter fixture helpers shared with the existing cases (new local helpers only).

### C5 — runbook Rework row + angle-adds-no-facts line

Docs only; proof is the reviewing seat's read. No test.

## Condition checks against decisions (per plan.synthesis rule)

| Condition | Decision | Case or traced reason |
|---|---|---|
| halt before any ledger write leaves bytes unchanged | D4 | C3 byte comparisons cover every halt kind; structurally guaranteed because all halts precede writeJsonAtomic — mutate is pure-sync and throws before return |
| hash agrees with what prepare-briefs checks | D3 | C2's unit-emission assertions — a wrong hash flips the idea to SOURCE_CHANGED, observable in the same assertions; red at planning coincides with missing implementation as reasoned above |
| duplicate detection uses locked ledger, not pre-read | D4 | C3 repeated-slug case exercises the mutate path (the pre-read holds no duplicate state: the duplicate arrives only through the first invocation's own write, which the mutation of the second run observes); a pre-read-only check cannot exist for the new-entry placement at all since there is no prior entry, so no wrong-check implementation passes the suite |
| no-pairs behavior unchanged | D6 | the 17 existing republish tests (baseline 17 pass at a1eaa34974) run in the same proof command |
| angle verbatim in the idea | D1/D2 | C1 asserts exact angle string equality |

## Waves

Wave 1 (up to 3 units; the two units are disjoint in owned paths, share no test resource, neither depends on the other):

- U1: product change in `.claude/skills/admin-satellite-republish/scripts/republish.ts` — parsing helper, validation, idea building, write wiring, CLI block. Owned paths: republish.ts only.
- U2: docs — `.claude/workspaces/seo/satellite-network/runbook.md` (command row line 42 refresh mention; new Rework table row: "Operator-requested refresh rewrites of named live pages | plain entry, no `--at`, after `/satellite-republish <network> <site> --confirm --refresh <slug> --angle <text>`; optional recorded-network citations and topic-facts refresh first — the angle adds no facts") and `.claude/skills/admin-satellite-republish/SKILL.md` (frontmatter description sentence and step 3 losing "no ideas"/"with no ideas", plus the halt codes). Owned paths: the two doc files.

The test files (republish.test.ts, prepare-briefs.test.ts) are owned by this planning pass, already committed before any product code, so no unit owns them.

## Restart boundaries

Not a slow-run leaf; both proof commands are free, local, seconds-to-minutes. Any interruption restarts at the same proof command.

## Verification checklist

1. `akrogon run-check --name republish-criteria -- bun test ./.claude/hooks/tests/republish.test.ts` green (C1, C3, C4).
2. `akrogon run-check --name prep-refresh-accepts -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` green (C2).
3. Reviewing seat reads runbook.md Rework row + SKILL.md (C5).

## Implementation notes

(none yet)

## Red-first records (plan.synthesis, 2026-11-28)

- C1/C3/C4 command `akrogon run-check --name republish-criteria -- bun test ./.claude/hooks/tests/republish.test.ts`: red for the missing behavior — 17 pass, 8 fail, all 8 fails are the new refresh cases. Signature evidence: `republished site-1 -> update cycle republish-604f42bf-...` printed for a pairs invocation with no refresh mention and `ideas.length` 0 vs 1 — the current implementation ignores the 4th argument and the extra CLI tokens. Log: `implementation/check-republish-criteria-1795903014259-1158962.log`.
- C2 command `akrogon run-check --name prep-refresh-accepts -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: red for the missing behavior — 63 pass, 1 fail, the new case: `rows.length` 0 vs 1 because republishSite appends nothing. Log: `implementation/check-prep-refresh-accepts-1795903018372-1159382.log`.

Neither red was compared against any expectation beyond its own failing output, per the plan.synthesis rule.
