# Review A: followed-orphans

Initial review, blind of B. Base `a7062d76dbecbdbe44855729464efbd46a31a6fb`, reviewed head `91a889b35` (`fix(followed-orphans): judge sitemap orphans by followed-link reachability` plus test commit `fb375439f`). Diff: `scripts/map-sitemap-membership.ts` (+157/−16), `test/sitemap-membership.test.ts` (+215/−1), `docs/consumer-design-notes.md` (one sentence).

## Judgment against plan, design and criteria

- **D1–D4 (walk).** `canonicalKey` = fragment-strip + `new URL().href` on http/https only; unparseable/non-http returns null and forms no edge — matches design's graph identity and B/E correction. Seed = canonicalized `manifest.site` + every internal page whose **destination-keyed** raw Hyperlink row count < `Inlinks`, matching `link_export_incomplete`'s count semantics (correction B: pre-follow-filter). Traversal: `HTTP Redirect` unconditional; `Hyperlink` only when `Follow` is true case-insensitively and the source row has no `nofollow`/`none` token in `Meta Robots *`/`X-Robots-Tag *`; source without an `internal_all.csv` row judged on `Follow` alone (D/E). Self-links excluded by canonical equality — the `#fragment` self-link row dies correctly.
- **D5–D6 (partial outcome).** Missing `Follow` or unmatched start writes the section with `orphans: []` plus exactly one `data_not_available` finding through the existing `appendGap` shape; `Follow` stays out of `LINK_REQUIRED_COLUMNS`; `gap()` (resetMembership) unchanged for required-column/zero-member gaps. Precedence: missing-column check fires first, so a both-missing bundle yields one finding — consistent with the brief's "one finding" wording.
- **D7–D8 (shape).** `cause` on every `orphans[]` item, `source_robots: "not_captured"` only when no robots column exists, summary stays `"merged"` on the partial path since the section writes.
- **Criterion coverage.** All six criteria have tests at the real boundary (`mapSitemapMembership` → `findings.json`), green on head (`check fo-implement-tests`: 18 pass). Red-at-base evidence in `check followed-orphans-tests-before2` (8 fails); per-condition violation reds recorded in plan.md table. Criterion 4's preflight leg invokes the real `check-ingest-input-completeness.ts` on a `triage-rule-edges` scratch copy — correct runner, exit 0 `{complete:true}`.
- **Tests-vs-criteria.** Committed bundles pin address sets (criterion 6 unchanged-members); `source_robots` absence asserted where columns exist. Test commit precedes product code and carries `Test-Change:`; the implement commit touches no test file.
- **Docs.** The rewritten `sitemap_membership` sentence matches the code verbatim in meaning: `cause` enum, `source_robots` condition, partial-outcome fields and recovery. No other doc claims touched; no `AREA.md` in the diff. No stale pointers found.
- **Verify receipt.** `akrogon verify` on `91a889b35`: green (`check-cheap` log kept).

## Traces performed

- Seed keying: `hyperlinksToDestination` increments on canonical destination for every `Hyperlink` row (source validity independent) — same denominator `link_export_incomplete` uses, so a short-export member is always a walk start and can never double-report.
- `followIndex === -1` short-circuits `followableHyperlink` and `assessOrphans` before cause computation — no unreachable `nofollow_only`.
- `isSourceBlocked` token split (`","` + trim + lowercase) → `noindex, nofollow` blocks, `noindex` alone does not, `none` blocks.
- Idempotency: `resetMembership` clears prior section + handler findings before rewrite; reruns converge (existing idempotent test green).
- `nonSelfInternal` requires parseable source, canonical-unequal, and internal host — external rows never reach the cause computation.
- Report: serial-solo justification (1-unit wave), commands with kept-log paths, per-criterion proof table, base/head, limitation on `queue.shift()` and the absent dedicated redirect case — honest and complete; no paid launches, no env requirements (`env: []`, no Missing lines).

## Findings

None blocking. No criteria scenarios missing proof, no contract breaks, no doc drift, no lesson involvement.

## Verdict

`ready`

## Count lines / kept output

No paid or live operations (`check.review` launches none). Evidence read from kept logs: `check fo-implement-tests` (18 pass on head), `check-cheap` (verify receipt), `check followed-orphans-tests-before2` (red at base), violation logs `fo-violation-*`. No new commands needed — no code change, missing evidence or specific concern required a rerun.
