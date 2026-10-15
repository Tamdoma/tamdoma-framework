# Brief U1: pull-rebuild core module and entry

## 1. Goal

Implement plan.md D1–D6 + N1–N3: one deterministic module `scripts/lib/pull-rebuild.ts` (normalize, classify, cluster, shares) and entry `scripts/rebuild-analysis-inputs.ts` in `.claude/skills/test-audit-backlink-portfolio/`, replacing the in-memory `backlink_pull_result` handoff with a rebuild-from-disk boundary.

## 2. Numbered acceptance criteria

1. `bun scripts/rebuild-analysis-inputs.ts --manifest <run>/manifest.json` exits 0, prints the `RebuildResult` JSON on stdout, and writes `classification.csv`, `cluster.csv`, `analysis/shares.json`, `analysis/clustered-anchors.json` at the run root; with `--record-pulled-at` it also writes `manifest.pulled_at` (ISO `…Z`) via the manifest's existing atomic write.
2. A missing raw CSV exits non-zero naming its path (`MISSING_ANCHORS_CSV: [path]` etc.); a missing required column exits `HEADER_REQUIRED_COLUMN_MISSING: [file, columns]`; no output file is written on any refusal.
3. `cluster.csv` rows carry `cluster_signature` per `libraries/run-diff-contract.md:75-88`; target outputs are byte-identical whether or not `raw/competitors/` exists.
4. `analysis/shares.json` = `{schema_version:1, refdomains_total, bucket_shares, cluster_shares, brand_share}`, all shares = referring-domain count / `refdomains_total`.
5. Rows without `cluster_id` remain in `clustered-anchors.json` (every anchor row appears) and in `classification.csv` counts.
6. Competitor host resolves from `manifest.competitors[].host` keyed on `competitor_slug`, else side `manifest.json.target_url`, else refusal `MISSING_COMPETITOR_HOST: [slug]`; the folder slug is never de-hyphenated into a host.
7. Planned tests go green: `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` (10 tests, currently all red).

## 3. Read-first list

- `subroutines/data/csv-normalise.md` — full normalize contract: row types, alias map, HALT names, competitor token rules. The module implements this contract literally.
- `subroutines/analysis/anchor-classification.md` — bucket order, rule ids, evidence string, confidence, spam set.
- `subroutines/analysis/anchor-cluster-keywords.md` — taxonomy precedence, default fallback taxonomy, overlap rule.
- `libraries/free-text-stripping.md` — strip order (URL → bare domain → brand → whitespace → lowercase) and `strip_evidence` shape.
- `libraries/run-diff-contract.md` — `cluster_signature` formula and `member_anchor_set` semantics.
- `scripts/run-ahrefs.ts:201-215` (`readJsonFile`, `writeJsonAtomic`), `scripts/run-ahrefs.ts:152` (`ClusteredAnchorRow`).
- `scripts/test/ahrefs-runner.test.ts` + `kit/fixtures/pull-slice/` (test workspace inputs), `test/pull-rebuild.test.ts` (the spec, do not edit).
- This skill's `ponytail.md`.

## 4. Change list and needed interfaces

Owns only: `scripts/lib/pull-rebuild.ts` (new), `scripts/rebuild-analysis-inputs.ts` (new). No other file.

Exports (implementation may refine internals but these names bound the entry):

```ts
interface RebuiltPull extends BacklinkPull { clustered_anchors: ClusteredAnchorSummaryRow[] }
interface RebuildResult { target: RebuiltPull; competitors: Record<string, RebuiltPull> }
class RebuildRefusal extends Error { code: string }
export function rebuild(manifestPath: string, opts: { recordPulledAt?: boolean }): RebuildResult
export function writeTargetOutputs(runRoot: string, rebuilt: RebuildResult): void
```

Row types are verbatim from `csv-normalise.md` (BacklinkPull, AnchorSummaryRow, ReferringDomainRow, BacklinkRow incl. `link_id = sha1(url_from|url_to|anchor)`, `rel_attributes.nofollow` prefers explicit `is_nofollow` else `!is_dofollow`, `unknown_headers` → row `extra` + `manifest.unknown_headers`, required-column sets, alias map verbatim, number coercion, `is_spam` → `boolean|null`, `spam_score_raw` string passthrough).

Classification (order literal): naked-url (rule `naked-url`) → branded (`brand-token`) → generic (`generic-phrase`) → exact-match (`service-token` on free-text residual) → explicit spam (`spam-signal`) → fallthrough `other-spam` (`fallthrough-other`, `other_spam_kind:"other"`). Confidence: high = direct url/domain/brand/generic/service/spam hit; medium = service residual after one strip op; low = fallthrough. Closed generic list = the phrases `anchor-classification.md` names plus `schedule service`, `schedule now!`, `homepage`, `careers`, `locations`, `financing` (slice rows 1,6,10,12,13,20 land generic). Spam set per doc. Evidence format `bucket=<b>;rule=<id>;matched=<t>;residual=<r>`. `free_text_residual`/`strip_evidence` on every classified row.

Clustering: `cluster_id` only on `bucket === "exact-match"`; taxonomy precedence: present non-empty manifest `cluster_taxonomy` (declared casing kept) → omitted or non-object → default Title Case fallback from `anchor-cluster-keywords.md` → `{}` → no clusters. Overlap: declared cluster order, keywords by descending token length then declaration order, first match wins on `free_text_residual` or anchor text.

Outputs (deterministic byte order):
- `classification.csv`: header `bucket,count`, rows = refdomains sum per bucket, sorted bucket name; bucket names snake_case (`branded`, `naked_url`, `exact_match`, `generic`, `other_spam`).
- `cluster.csv`: header `cluster_signature,normalized_label,member_anchor_set,link_count`; one row per assigned cluster; `member_anchor_set` = distinct member anchors joined `|`, sorted; `link_count` = refdomains sum; sorted by `normalized_label` then signature. `cluster_signature = sha1(normalized_label + "|" + sorted_member_anchor_set.join(","))`, normalized_label = lowercase, punctuation→space, whitespace collapsed.
- `analysis/shares.json`: per D3; `cluster_shares` keyed by `cluster_signature`, each `link_count/refdomains_total`.
- `analysis/clustered-anchors.json`: full clustered row array in anchor order (discovery input; `cluster_id` absent on unclustered rows).
- All writes temp-file + `renameSync` in the same dir. Compute everything, validate everything, then write — a refusal leaves zero partial files.
- Manifest write only when `--record-pulled-at`: `manifest.pulled_at = new Date().toISOString()` via `writeJsonAtomic` (copy that helper's shape from run-ahrefs.ts — do not import run-ahrefs).

Competitors: `raw/competitors/<slug>/` direct children in sorted order; each loads its three CSVs under the same rules with competitor-prefixed HALT codes (`MISSING_COMPETITOR_*`, `COMPETITOR_HEADER_REQUIRED_COLUMN_MISSING: [slug, file, columns]`); host per criterion 6; `target_site_tokens` per csv-normalise.md field table (competitor `domain_tokens` = apex + `www.` of resolved host; `brand_tokens` = side `manifest.json.brand_tokens`, else registrable-domain second-level label; `competitor_domain_tokens: []`; the rest inherited from target). Competitor rows classify/cluster with the competitor's own tokens but the target's inherited `cluster_taxonomy`. Nothing competitor-owned is written.

CSV layer: quoted-cell parser honoring `""` escapes and a writer that quotes fields containing `,`, `"`, or `\n` — required for real Ahrefs shapes. Entry: `main()` parses `--manifest` (required) and `--record-pulled-at`; on `RebuildRefusal` print `CODE: detail` to stderr, `process.exit(1)`; other errors rethrow. Result prints pretty JSON to stdout.

## 5. Do-not, reasons and exceptions

- No edits to `test/pull-rebuild.test.ts`, fixtures, `run-ahrefs.ts`, `smoke-promotion.ts`, `package.json`, or any `.md` file — other units own them; return a mismatch instead.
- No import from `run-ahrefs.ts` or `ahrefs-pull.ts` — the module is standalone; importing the runner would pull the fetch client in.
- No disk write of normalized pulls beyond the four declared artifacts (design: no persisted normalized copy).
- No `try/catch` around parse errors to guess at malformed rows; refuse with the HALT names.
- If the contract in `csv-normalise.md`/`anchor-*.md` conflicts with the test file, the test file is the observable boundary — return a mismatch with the conflicting lines rather than choosing silently.

Restated: stay inside the two owned files; any scope/interface conflict returns as a mismatch with evidence; A authorizes changes only through a revised brief.

## 6. Ordered steps

1. Read the read-first files and `test/pull-rebuild.test.ts` end to end (~6 files).
2. Write `scripts/lib/pull-rebuild.ts` (parse → normalize → classify → cluster → shares → writers). Self-check with `bun -e` imports.
3. Write `scripts/rebuild-analysis-inputs.ts` (arg parse, entry, refusal exit).
4. Run the planned test file; all 10 must pass. Iterate.
5. Commit both files in one commit `feat(pull-rebuild): deterministic rebuild module and entry`.

Advisory size: 2 files (~600–800 lines total), under 40 turns.

## 7. Commands

Worktree: this checkout. Install first:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Planned tests (authoritative): `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts`
Changed-test command: `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 bun run test:changed` — run once at the end after the planned tests are green (it runs the whole leaf set; do not run it repeatedly).

## 8. Done-when, evidence and report

All 10 `pull-rebuild.test.ts` tests pass; entry exercised manually once on the slice manifest with stdout shape verified; one commit naming both files; changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
