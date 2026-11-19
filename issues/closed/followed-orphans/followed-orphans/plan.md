# Plan: followed-orphans

Slot A synthesis, 2026-11-18. Brief and design at this folder; binding design picks `1a 2a` with the final-shape corrections.

## Scope

`.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` decides `sitemap_only_orphan` by followed-link reachability instead of "any non-self internal Hyperlink row". Owned surfaces: that script, `test/sitemap-membership.test.ts`, and the `sitemap_membership` sentence in `docs/consumer-design-notes.md`. No prose in `spider-findings-ingest.md`/`spider-findings-triage.md` (leaf ingest-runner), no registry change (`Follow` stays an optional `links-inlinks` column), no `LINK_REQUIRED_COLUMNS` change.

## Read-first paths

- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` — the mapper; `resolveExport`, `appendGap`, `gap()`, `internalByAddress`, `hyperlinkRowsByDestination`, member/bad/missing/orphan classification.
- `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` — existing suite; `bundle`, `run`, `seedFindings`, `seedBundle`, `withTemp` helpers reused; new `followed-orphans` describe appended.
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts`, `scripts/lib/ingest-registry.ts` — CSV parsing and registry parsing (read-only).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — registry table; `links-inlinks` required columns are only `Source`, `Destination` (proves the preflight criterion without edits).
- `.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts` — preflight spawn target for criterion 4.
- `.claude/skills/test-audit-technical-seo/kit/fixtures/{modernmedicalfl-g2b-full,triage-rule-edges,internal-all-robert}` — criterion-6 committed bundles (read-only; tests copy them into tmp).
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` line 106 — the one prose surface.
- `learnings/LESSONS.md` — read; relevant: `bun test` needs `./` prefix (2026-09-13, 2026-10-03), worktree needs `bun install` before tests (2026-09-30 missing-deps — hit: js-yaml resolution failure, fixed by `bun install`).

## Decisions

- **D1 Graph identity.** Nodes are `new URL(stripFragment(value)).href` serializations; only `http:`/`https:` values produce a key (`canonicalKey`), everything else returns `null` and forms no edge. Walk state (`internalByKey`, source-row maps, redirect map, `reached`) is keyed by canonical URL; output keeps the original row strings. Self-links: canonical-equal source and destination never form an edge and never count as a non-self row (kills the `#fragment` self-link row).
- **D2 Walk seeding.** Seeds: the canonicalized `manifest.site` (crawl start, never an orphan) and every `internal_all.csv` page whose raw `Hyperlink` row count **as Destination** (canonical-keyed, same count `link_export_incomplete` uses, pre-follow-filter per correction B) is below its `Inlinks`. A planning bug (source-keyed count) seeded every page and was caught by the C1 test; the destination-keyed count is the only reading consistent with `Inlinks` being inbound.
- **D3 Traversal.** From a reached node: follow every `HTTP Redirect` row whose canonical source matches (unconditional — a crawler-observed redirect, no `Follow`/robots gate), then every `Hyperlink` row that is followable: `Follow` is `true` case-insensitively **and** the source page's `internal_all.csv` row has no `nofollow`/`none` token (comma-split, trimmed, lowercased) in any `Meta Robots *` or `X-Robots-Tag *` column. A source with no `internal_all.csv` row is unblocked (`isSourceBlocked` returns false on undefined). Redirect destinations seed reached nodes; cycles terminate via the `reached` set.
- **D4 Member classification order (unchanged).** bad_member (no internal row, non-indexable, non-200) → `link_export_incomplete` (raw destination Hyperlink count < `Inlinks`) → orphan check. An unreached indexable-200 member gets `cause`: `no_inlinks` (no non-self internal Hyperlink row), `nofollow_only` (non-self rows exist, none followable — Follow false or source blocked), `unreachable` (some non-self row is followable but its source is unreached). Members whose canonical key is missing or reached are never orphans.
- **D5 Partial outcome.** Two triggers, checked after required-column gaps and zero-member gaps (which keep the existing `gap()` reset): `followIndex === -1` (no `Follow` column), or `startMatched === false` (start key matches no `internal_all.csv` `Address` and no `HTTP Redirect` source). The section is written with `members`, `bad_members`, `missing`, `link_export_incomplete` computed normally and `orphans: []`; one `data_not_available` finding (handler `sitemap-membership`, `appendGap` shape) names `Follow` + recovery ``re-export `Links:All Inlinks` `` or `crawl start <site>` + recovery. Summary outcome stays `"merged"`.
- **D6 `appendGap` reuse (Open-for-the-plan resolved).** `appendGap` gains an optional `extra` evidence record (one call site each for the two partial triggers) rather than a sibling helper: same finding shape (`category`, `handler`, `shape: "site"`, `scope: "site"`, `source_file`), missing stays an array, recovery rides as `evidence.recovery`.
- **D7 `source_robots`.** Collected from `internal_all.csv` headings matching `Meta Robots *`/`X-Robots-Tag *`; when the set is empty the section carries `source_robots: "not_captured"`, otherwise the field is absent. Every source is followable on `Follow` alone in the absent case.
- **D8 Interfaces.** `MemberFinding`/`orphans[]` gain `cause`; `SitemapMembership` gains optional `source_robots`; `MapperSummary` keeps `"merged" | "data_not_available"` (partial returns `merged` since the section writes). `toFinding` already spreads extra fields into `evidence`, so findings carry `cause` with no reader change.
- **D9 Tests.** New `describe("followed-orphans walk")` in `sitemap-membership.test.ts` with a shared `followed.ref.test` bundle (synthetic host per design); `cpSync(EDGES)` scratch copy for the preflight case; `ROBERT` bundle seeded via existing `seedBundle`. Existing tests extended with `cause` and `source_robots` absence assertions only.

## Checked conditions (plan-time trace)

| Decision | Condition the done-criterion states | Case that fails on violation | Temporary mapper edit shown red (planning) |
|---|---|---|---|
| D3 Follow gate | only `Follow=true` rows reach | C1 `post-nofollow` → `nofollow_only` | `followIndex === -1` alone in `followableHyperlink`: C1, no-slash, no-robots tests red — `check fo-violation-follow` |
| D2 seed | short-export internal pages are reached | C2 `hub-post` not orphan | seed condition forced false: C2 `hub-post/` in orphans — `check fo-violation-seed2` |
| D1 fragment | `#fragment` rows normalize to the same node | C2 `post-frag` reached; existing self-link case | `new URL(value)` without `stripFragment`: self-link test red (self/`#details` became a live edge) — `check fo-violation-fragment2` |
| D3 robots gate | `nofollow`/`none` source rows block | C1 `post-robots`, `post-none` → `nofollow_only` | `isSourceBlocked` result forced true-path (`return true`): C1, C2, no-slash red — `check fo-violation-robots3` |
| D3 `noindex` alone | `noindex` never blocks | C1 `post-indexonly` not orphan | `noindex` added to `ROBOTS_BLOCKED`: C1, C2, no-slash red — `check fo-violation-noindex` |
| D5 start match | unmatched start ⇒ `orphans: []` + finding | C3 unmatched-start test | `startMatched` dropped from `assessOrphans`: unmatched-start + C2 + no-slash red — `check fo-violation-start` |
| D5 Follow column | missing `Follow` ⇒ `orphans: []` + finding | C4 missing-Follow test | partial trigger skipped (`followIndex === -2`): C4 red — `check fo-violation-nofollow-col` |
| D7 field | no robots columns ⇒ `source_robots` present | C5 `source_robots` assertion | write condition `size === -1`: C5 red — `check fo-violation-source-robots` |

Traced non-violable conditions: "the crawl start is never an orphan" holds by construction — the start key is seeded into `reached`, and `reached.has(destinationKey)` skips the orphan branch; no separate case. "Unparseable address forms no edge and never stops the mapper" holds because `canonicalKey` returns `null` inside the same guarded `new URL` pattern `isInternalSource` already uses, and every graph build step checks `!== null`; the triage-rule-edges bundle (real export) exercises unparsed/foreign rows under the whole-suite run.

## Checklist (waves)

Every wave holds exactly one unit ⇒ serial-solo: A implements the plan itself, no workers.

1. **U1 — mapper + doc.** Owns `scripts/map-sitemap-membership.ts` and `docs/consumer-design-notes.md` (the `sitemap_membership` sentence gains `cause`, `source_robots` and the partial outcome). Test file: `test/sitemap-membership.test.ts` (new cases committed separately, `Test-Change` trailer). Criteria: all six. Depends on: none.

Affected docs: `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` — one sentence, the `sitemap_membership` section description. Agent docs: none.

## Verification

Runner semantics: bun:test, file-scoped, `./`-prefixed path, `--isolate`. All commands run at `AKROGON_BASE` in the leaf worktree.

| Criterion | Proof | Command | Size | Rerun trigger | Observation |
|---|---|---|---|---|---|
| 1 nofollow-only / unreachable causes | new walk-bundle test `a member reached only through a Follow=false row or a nofollow source…` — `sitemap_membership.orphans` address→cause map equals the 4-entry expected set | `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` | seconds | mapper or test change | boundary: `mapSitemapMembership` writing `findings.json`; before state = 0 orphans (any-row rule), after = 4 named causes; catches false-linked orphans (#687) |
| 2 reached/start/hub not orphans | walk-bundle test `the crawl start, a member behind a followed chain…` — orphans list excludes the 6 kept addresses; `link_export_incomplete` contains `hub/` | same file run | seconds | mapper or test change | same boundary; catches false orphans on partial exports and the start-as-orphan bug |
| 3 slashless start + unmatched start | two tests: `a manifest site without the trailing slash…` (same cause map as C1), `a start matching no internal Address…` (section written, `orphans: []`, one `data_not_available` naming the site) | same file run | seconds | mapper or test change | same boundary; catches raw-string start comparison and the missing partial outcome |
| 4 missing `Follow` | test `a link export without a Follow column…` (section, empty orphans, finding names `Follow` + recovery) + test `the completeness preflight accepts…` (`{complete:true}` exit 0 on a `triage-rule-edges` scratch copy with the column stripped) | same file run | seconds | mapper, preflight or registry change | mapper boundary + real `check-ingest-input-completeness.ts` invocation on a full-tier bundle; catches `LINK_REQUIRED_COLUMNS` creep |
| 5 `source_robots` | test `with no robots column…` — field is `not_captured`, `post-robots`/`post-none` reached on `Follow` alone, `post-nofollow` still `nofollow_only` | same file run | seconds | mapper or test change | same boundary; catches the field never being written and robots judged without columns |
| 6 committed bundles unchanged | existing g2b + triage-rule-edges tests (members/bad/missing/orphan address sets pinned), `source_robots` absent assertion, new `internal-all-robert` test (no section, one gap finding naming the link export) | same file run | seconds | mapper or fixture change | real exports end-to-end; catches regressions on real crawl shape (robots columns present, `Follow` mixed true/false, `HTTP Redirect` row in g2b) |

Deliberate-break evidence: planned red shown at `check followed-orphans-tests-before2` (8 fails on the pre-change mapper: missing `cause`, no partial findings, missing `source_robots`, Follow-independent orphans); green reference at `check fo-green-recheck` (18 pass); violation reds per table above.

## Prior passes and count lines

No paid or live launches; `env_names: []`, no `Missing:` lines — no credential blockers. Kept command output: `check followed-orphans-tests-before` (deps-missing + first red), `check followed-orphans-tests-before2` (8-fail red record), `check followed-orphans-tests-mid`, `-mid2` (interim), `check followed-orphans-tests-green` and `check fo-green-recheck` (green reference), `check fo-violation-{follow,seed2,fragment2,robots3,noindex,start,nofollow-col,source-robots}` (condition reds), plus two `no matches` runs caused by wrong cwd (`fo-violation-seed`, `fo-violation-fragment`, `fo-violation-robots` first attempt). Test commit `fb375439f` precedes product code.
