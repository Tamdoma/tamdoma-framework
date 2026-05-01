# Position

The planning synthesis settled the contract decisions; implementation should now bind those decisions to concrete repo surfaces. Three things drive the right execution shape:

1. **Existing precedents in the host skill are unambiguous.** `libraries/url-normalisation.md` is a flat markdown file with no frontmatter and four short sections (Inputs, Rules, Outputs). `subroutines/data/csv-normalise.md` carries YAML frontmatter (name, parent_skill, version, subroutine_kind, description, inputs, outputs_written, outputs) plus a body of Purpose, Required Inputs, Procedure, Outputs, Verification, HALT Conditions. Implementation should mirror these shapes exactly. This is not a stylistic preference — the skill's existing tooling (registration, doctor, dispatch) reads these conventions, and any drift means re-tooling those surfaces too.
2. **`target_site_tokens` is currently typed as optional on the `BacklinkPull` contract.** `subroutines/data/csv-normalise.md` line 54 declares `target_site_tokens?:` even though `prep/target-resolution.md` step 8 HALTs `EMPTY_TARGET_SITE_TOKENS` on missing required arrays. The planning synthesis decided "trust upstream — narrow at the input contract." The right execution of that decision is a documented input-precondition HALT in `anchor-classification.md` (`HALT: MISSING_TARGET_SITE_TOKENS`), not a runtime defensive guard and not a modification to `csv-normalise`'s shape. This is the same pattern `csv-normalise` itself uses with `HALT: MISSING_ANCHORS_CSV` and `HALT: HEADER_REQUIRED_COLUMN_MISSING` — a documented contract halt at the input boundary that exposes a broken handoff cleanly without compensating.
3. **The canonical fixture's `cluster_taxonomy` uses Title Case keys** (`"Bed Bug"`, `"Mice / Rodents"`, `"Pest Control (general)"`, `"Exterminator (general)"`). The planning synthesis specced default IDs as kebab-case. The implementation must pick one — and the fixture is authoritative because reports are already rendered against its key shape. Default fallback IDs should align with Title Case; manifest-provided IDs pass through unchanged in whatever case the manifest declares.

I take five execution-level positions:

1. **Author the library before either subroutine.** The classifier subroutine's documented procedure invokes the library; if the library file does not yet exist when the classifier file is written, every cross-reference in the classifier becomes a forward reference to a not-yet-real artifact. Build the dependency in dependency order: library → classifier → cluster → SKILL.md table.
2. **The library is bucket-agnostic and tier-agnostic — and the file says so explicitly.** The synthesis's structural rule is that the library returns residual + strip evidence, and that the canonical evaluation order in the classifier is the source of truth. The library file itself must encode this constraint as a documented purpose statement: "This library returns residual text and strip evidence; it does not decide buckets, toxicity tiers, or any other downstream classification. Consumers must invoke the library by reference and never re-implement the regex." Without that explicit statement, drift via copy-paste becomes the default failure mode.
3. **`subroutine_kind` for the new subroutines is `"analysis"`.** Existing kinds in the host skill are `data`, `prep`, and `feature`. Introducing `analysis` aligns with the folder layout (`subroutines/analysis/`) and the planning synthesis's name. If meta tooling validates `subroutine_kind` against a closed enum, extend that enum as part of this issue. If meta tooling treats `subroutine_kind` as opaque, no extension needed.
4. **Output is in-memory, no disk artifact.** Match `csv-normalise`'s pattern: subroutines return values to callers; nothing is promoted to disk. Codex's planning rebuttal noted this contract should be explicit — agree, and the subroutine files should state it explicitly under Outputs.
5. **Skip the analysis-scope orchestrator. Keep `SKILL.md`'s scaffold-stop for `scope: analysis`.** The planning synthesis is explicit that downstream issues consume these contracts, and the host `SKILL.md` already documents that analysis and review scopes scaffold-stop "until the corresponding backlink-audit implementation issues land." [06] is one such issue, but [06] only adds the analysis leaves. The orchestrator that wires `scope: analysis` to the new leaves is a downstream concern (likely [12] report rendering or [13] validators). Adding `phases/whole-skill-analysis.md` here would be scope creep and would create a half-wired runtime path before any consumer is ready.

Two operational notes:

- **Library file path harmonization.** The planning synthesis's checklist named `libraries/free-text-stripping/LIBRARY.md` (foldered with uppercase filename). Precedent in this skill is `libraries/url-normalisation.md` (flat, lowercase). Implement as a flat lowercase file. The synthesis-level path naming is harmonized at the implementation contract level — call this out in the implementation addendum log when the file lands. [16]'s planning brief already references `libraries/free-text-stripping/`; [16]'s plan needs a back-edit when [06] lands to point at the harmonized path.
- **Skill-table ordering.** The existing subroutine table in `SKILL.md` is alphabetical by `id`. Inserting `analysis/anchor-classification` and `analysis/anchor-cluster-keywords` places them at the very top of the table, before the `data/*` rows. Insertion order matters because `meta-update-skill-subroutines` may regenerate sort order; if it does, no action needed; if it preserves the current ordering, hand-edit to keep alphabetical.

# Recommended Direction

**Step 1: `libraries/free-text-stripping.md` (new file).**

Match `libraries/url-normalisation.md` shape exactly. Skeleton:

```markdown
# Free-Text Stripping

## Purpose

Canonical implementation of the methodology's anchor-stripping algorithm.
Bucket-agnostic and tier-agnostic. Used by `subroutines/analysis/anchor-classification`
(branded-vs-exact-match disambiguation) and by `[16]/subroutines/analysis/toxicity-tiering`
(tier-1-vs-tier-2 disambiguation, when [16] lands). Single source of truth — no
duplicate regex anywhere in the framework. Returns residual text and strip evidence;
does NOT decide buckets, toxicity tiers, or any other downstream classification.
Consumers must invoke this library by reference and never re-implement the regex.

## Inputs

- `anchor_text`: string. The raw anchor as ingested by `data/csv-normalise`.
- `domain_tokens`: string[]. From `manifest.target_site_tokens.domain_tokens`.
- `brand_tokens`: string[]. From `manifest.target_site_tokens.brand_tokens`.

## Rules

The five strip steps execute in order. Order is load-bearing: full URLs must be
stripped before bare domains (otherwise the bare-domain regex matches the host
inside a URL and corrupts the residual). Bare domains must be stripped before
brand variants (otherwise a brand token inside a host gets eaten before the URL
regex sees it).

1. **URL strip.** Apply `https?://[^\s]+|www\.[^\s]+` and replace each match with a single space.
2. **Bare-domain strip.** For each token in `domain_tokens`, apply `\b<token>\.[a-z]{2,}(/[^\s]*)?\b` (case-insensitive) and replace each match with a single space.
3. **Brand strip.** For each token in `brand_tokens`, apply `\b<token>\b` (case-insensitive) and replace each match with a single space.
4. **Whitespace collapse.** Apply `\s+` and replace each match with a single space; trim leading and trailing whitespace.
5. **Lowercase normalisation.** Lowercase the entire residual.

## Outputs

- `free_text_residual`: string. What remains after all five passes.
- `strip_evidence`: string[]. Names of which passes fired (e.g.
  `["url-strip", "brand-strip:Pest Pro", "whitespace-collapse", "lowercase"]`).
  Used downstream for audit and for the classifier's `bucket_evidence` string.
```

**Step 2: `subroutines/analysis/anchor-classification.md` (new file).**

Match `subroutines/data/csv-normalise.md` shape. Skeleton (frontmatter + body):

```markdown
---
name: "analysis/anchor-classification"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Classify each AnchorSummaryRow into one of five buckets (branded, naked-url,
  exact-match, generic, other-spam) and emit deterministic ClassifiedAnchorSummaryRow[].
inputs:
  required:
    - key: "backlink_pull"
      type: "object"
      description: "Canonical in-memory BacklinkPull from data/csv-normalise."
outputs_written: []
outputs:
  - key: "classified_anchors"
    type: "array"
    description: "ClassifiedAnchorSummaryRow[] preserving the original AnchorSummaryRow plus bucket, bucket_confidence, bucket_evidence, optional other_spam_kind, optional cluster_id."
---

# Subroutine: analysis/anchor-classification

## Purpose

Classify each `BacklinkPull.anchors[]` row into exactly one of five buckets and
emit a `ClassifiedAnchorSummaryRow[]` that preserves the full upstream row.
Exact Match anchors carry no `cluster_id` here; the cluster assignment is the
job of `analysis/anchor-cluster-keywords`.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `backlink_pull` | object | Canonical in-memory BacklinkPull. Must contain `manifest.target_site_tokens` with non-empty `domain_tokens` and `brand_tokens`. |

## ClassifiedAnchorSummaryRow Contract

```typescript
type AnchorBucket =
  | "branded"
  | "naked-url"
  | "exact-match"
  | "generic"
  | "other-spam";

type OtherSpamKind = "spam" | "other";

interface ClassifiedAnchorSummaryRow extends AnchorSummaryRow {
  bucket: AnchorBucket;
  bucket_confidence: "high" | "medium" | "low";
  bucket_evidence: string;
  other_spam_kind?: OtherSpamKind;  // required when bucket === "other-spam"
  cluster_id?: string;              // assigned by analysis/anchor-cluster-keywords, never here
}
```

## Bucket Rules and Classification Order

Rules are evaluated top-down, first-match-wins.

1. **Naked URL.** Anchor matches a URL or bare domain referencing one of `target_site_tokens.domain_tokens`. Confidence: high.
2. **Branded.** Free-text-stripping library invoked. Anchor's residual is empty after URL+domain strip but had brand-token strip evidence; OR the anchor matches `target_site_tokens.brand_tokens` directly without being a URL. Confidence: high if exact-brand-match; medium if brand plus trailing words.
3. **Spam.** Explicit positive signal fired (see Spam Signal Set). Confidence: high if 2+ signals; medium if exactly 1.
4. **Generic.** Free-text-stripping library invoked. Anchor's residual matches the site-agnostic generic set: `click here`, `read more`, `here`, `this article`, `this site`, `website`, `link`, `more`, `learn more`. Confidence: high.
5. **Exact Match.** Free-text-stripping library invoked. Anchor's residual contains any token from `target_site_tokens.service_tokens` or any keyword from the resolved cluster taxonomy. Confidence: high if entire residual is a single service/cluster token; medium if residual contains the token plus modifiers.
6. **Fallthrough.** No rule matched. Emit `bucket: "other-spam"`, `other_spam_kind: "other"`, confidence `"low"`, evidence enumerating which rules tested negative.

## Spam Signal Set (day-1, standalone)

A signal "fires" when its condition is true for the row.

- **`is_spam`.** `AnchorSummaryRow.is_spam === true`. (Treat `null` and `false` as not-fired.)
- **Foreign-language anchor on English-domain target.** Anchor charset / dictionary heuristic detects non-English while the target is English. Documented heuristic: residual contains 3+ non-ASCII letters or matches a documented foreign-language stopword list when the target's `site_slug` is an English-domain TLD.
- **Adult / gambling / pharma vocabulary unrelated to vertical.** Anchor contains documented spam-vocabulary tokens AND none of the target's `service_tokens` appear in the residual.
- **High-volume identical anchor from low-DR domain.** `top_domain_rating < 15` AND `links_to_target >= 5` AND the same anchor text appears on multiple referring domains in the same `BacklinkPull`. (Cross-row signal.)
- **Gibberish entropy.** Residual character entropy exceeds a documented threshold; documented heuristic catches `"a8df9j2k"`-style anchors.

Spam never fires by fallthrough. The Spam rule requires at least one signal.

## Library Invocation Contract

Branded, Generic, and Exact Match rules invoke `libraries/free-text-stripping`
with `(anchor_text, domain_tokens, brand_tokens)`. The library's residual and
strip evidence are inputs to those rules; the canonical evaluation order in this
subroutine remains the source of truth. The library does not decide buckets.

## Confidence Emission

`bucket_confidence` is audit-only metadata. Do not filter or threshold against
confidence in this subroutine, in any consumer subroutine, or in any report.

## Evidence String Format

Short, deterministic, structured:

- `"naked-url:matches-domain-tokens"` 
- `"branded:brand-token-PestPro"`
- `"spam:is_spam-flag,foreign-language"`
- `"generic:click-here"`
- `"exact-match:service-token-pest-control"`
- `"fallthrough:no-rule-matched"`

Never free-form prose. Never includes per-run timestamps or non-deterministic content.

## Procedure

1. Validate `backlink_pull` is present; otherwise HALT `MISSING_INPUT: backlink_pull`.
2. Validate `backlink_pull.manifest.target_site_tokens` is present and contains non-empty `domain_tokens` and `brand_tokens`; otherwise HALT `MISSING_TARGET_SITE_TOKENS` listing every empty required field.
3. Resolve `service_tokens` and `cluster_taxonomy` from `manifest.target_site_tokens` (cluster taxonomy is consulted for the Exact Match rule's keyword set; manifest-first precedence is documented in `analysis/anchor-cluster-keywords`).
4. For each `AnchorSummaryRow` in `backlink_pull.anchors`, evaluate the six bucket rules in order and emit one `ClassifiedAnchorSummaryRow`.
5. Return `classified_anchors: ClassifiedAnchorSummaryRow[]` to the caller.

## Outputs

Returns `classified_anchors` to the caller; does not write to disk.

## Verification

- [ ] Each fixture anchor row in `kit/fixtures/canonical-pull/raw/anchors.csv` resolves to exactly one bucket per the documented order.
- [ ] Branded matches reflect `manifest.target_site_tokens.brand_tokens` exactly; no anchor with brand-token evidence resolves to Exact Match.
- [ ] Naked URL matches reflect `manifest.target_site_tokens.domain_tokens`.
- [ ] Spam never fires from fallthrough.
- [ ] Fallthrough always emits `other_spam_kind: "other"` and never `"spam"`.
- [ ] `bucket_confidence` emits but is not used as a filter or threshold.

## HALT Conditions

- `HALT: MISSING_INPUT: backlink_pull` - Required input absent.
- `HALT: MISSING_TARGET_SITE_TOKENS: [fields]` - `manifest.target_site_tokens` is absent or one of the required arrays (`domain_tokens`, `brand_tokens`) is empty. Mirrors `prep/target-resolution.md`'s `EMPTY_TARGET_SITE_TOKENS` halt at the [06] input boundary.
```

**Step 3: `subroutines/analysis/anchor-cluster-keywords.md` (new file).**

Same shape. Skeleton (frontmatter + key body sections):

```markdown
---
name: "analysis/anchor-cluster-keywords"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Assign cluster_id to each Exact Match ClassifiedAnchorSummaryRow based on
  manifest cluster taxonomy with documented default fallback. Pass through
  non-Exact-Match rows unchanged.
inputs:
  required:
    - key: "classified_anchors"
      type: "array"
      description: "ClassifiedAnchorSummaryRow[] from analysis/anchor-classification."
    - key: "backlink_pull"
      type: "object"
      description: "Canonical in-memory BacklinkPull from data/csv-normalise. Required for manifest cluster_taxonomy access."
outputs_written: []
outputs:
  - key: "clustered_anchors"
    type: "array"
    description: "ClassifiedAnchorSummaryRow[] with cluster_id assigned on bucket === 'exact-match' rows."
---

# Subroutine: analysis/anchor-cluster-keywords

## Purpose

Assign `cluster_id` to each `bucket === "exact-match"` row based on the resolved
cluster taxonomy. Manifest taxonomy wins when present and non-empty; default
fallback fires only when the manifest omits cluster taxonomy entirely. Other
buckets pass through unchanged.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `classified_anchors` | array | `ClassifiedAnchorSummaryRow[]` from `analysis/anchor-classification`. |
| `backlink_pull` | object | Required for manifest cluster_taxonomy access. |

## Cluster Taxonomy Precedence

1. If `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` is present
   and non-empty, use it directly. Pass through whatever casing convention the
   manifest declares (e.g., the canonical fixture uses Title Case keys like
   `"Bed Bug"`, `"Mice / Rodents"`, `"Pest Control (general)"`).
2. If the manifest omits `cluster_taxonomy` or it is an empty object, use the
   documented default fallback taxonomy (Title Case for consistency with
   reports rendered against the fixture).

## Default Fallback Taxonomy

Pest-control-shaped defaults aligned with the canonical fixture's casing convention:

```yaml
default_cluster_taxonomy:
  "Pest Control (general)":  ["pest control", "pest", "pests"]
  "Exterminator (general)":  ["exterminator", "extermination", "exterminate"]
  "Bed Bug":                 ["bed bug", "bedbug"]
  "Bee Removal":             ["bee removal", "bee", "bees", "beehive"]
  "Ant":                     ["ant control", "ant exterminator", "ants", "ant"]
  "Mice / Rodents":          ["mice", "mouse", "rodent", "rat", "rats"]
  "Roach":                   ["roach", "cockroach"]
  "Wasp":                    ["wasp", "hornet"]
  "Tick":                    ["tick", "ticks"]
  "Flea":                    ["flea", "fleas"]
  "Mosquito":                ["mosquito", "mosquitos", "mosquitoes"]
  "Termite":                 ["termite", "termites"]
```

## Overlap Resolution

When an anchor's residual matches keywords in multiple clusters, first-match-wins
ordered by specificity: longer keyword tokens evaluated before shorter, with
ties broken by lexicographic cluster-id ordering for determinism.

## Output Shape

Each row in the input `classified_anchors` produces exactly one row in the
output `clustered_anchors`:

- If `bucket === "exact-match"`, populate `cluster_id` with the resolved cluster ID.
- Otherwise, pass through the row unchanged. `cluster_id` remains absent.

## Procedure

1. Validate `classified_anchors` is present; otherwise HALT `MISSING_INPUT: classified_anchors`.
2. Resolve cluster taxonomy by precedence above.
3. For each row in `classified_anchors`, if `bucket === "exact-match"`, invoke
   `libraries/free-text-stripping` to obtain the residual, then match the
   residual against the resolved cluster taxonomy with overlap resolution.
   Otherwise, emit the row unchanged.
4. Return `clustered_anchors` to the caller.

## Outputs

Returns `clustered_anchors` to the caller; does not write to disk.

## Verification

- [ ] Manifest-provided cluster_taxonomy wins over defaults when present.
- [ ] Default fallback fires when `cluster_taxonomy` is absent or empty.
- [ ] `cluster_id` assigned only on `bucket === "exact-match"` rows; absent on all others.
- [ ] Overlap resolution is deterministic.
- [ ] Casing of `cluster_id` matches the source taxonomy (manifest or default).

## HALT Conditions

- `HALT: MISSING_INPUT: classified_anchors` - Required input absent.
- `HALT: MISSING_INPUT: backlink_pull` - Required input absent.
```

**Step 4: `SKILL.md` updates.**

Insert two new rows in the subroutine table at the alphabetical position before `data/ahrefs-anchors-pull`:

```
| `analysis/anchor-classification` | Classify BacklinkPull.anchors into five-bucket taxonomy with typed Spam discriminator. | Analysis scope needs deterministic anchor classification for downstream consumers. | ordered-only | backlink_pull | ClassifiedAnchorSummaryRow[] |
| `analysis/anchor-cluster-keywords` | Assign service-intent cluster_id to Exact Match anchors based on manifest taxonomy with documented default fallback. | Analysis scope needs cluster assignments after classification. | ordered-only | classified_anchors, backlink_pull | ClassifiedAnchorSummaryRow[] with cluster_id on exact-match rows |
```

Append to `libraries.required` block in the YAML frontmatter:

```yaml
libraries:
  required:
    - path: libraries/url-normalisation.md
      purpose: Shared procedural rules for canonical target_url and site_slug derivation.
    - path: libraries/free-text-stripping.md
      purpose: Canonical anchor-stripping algorithm shared by analysis/anchor-classification and (when it lands) [16]/analysis/toxicity-tiering. Single source of truth; no duplicate regex.
```

Keep `SKILL.md`'s analysis-scope behavior unchanged (still scaffold-stop). The new subroutines are registered for downstream callers but not auto-dispatched.

**Step 5: Run `meta-update-skill-subroutines`.**

Per framework convention.

**Step 6: Hand-walk verification.**

For each fixture anchor row, trace the documented evaluation order. Record results under `## Review addendum` in `implementation/plan.md`.

**Step 7: Synthetic default-fallback verification.**

Construct a synthetic case with `cluster_taxonomy` absent from the manifest. Trace one Exact Match anchor through the classifier and cluster subroutine. Confirm the default Title Case taxonomy fires.

**Step 8: Cross-reference back-edit to [16].**

When [16]'s planning brief is touched in a future issue, harmonize its `libraries/free-text-stripping/` references to `libraries/free-text-stripping.md`. Note as a [16]-side follow-up; do not edit [16] from this issue.

# Risks

- **`subroutine_kind: "analysis"` is novel.** If any meta tooling validates against a closed enum, that tooling needs extending. Mitigation: when running `meta-update-skill-subroutines`, watch for validation errors; if they appear, extend the enum as part of this issue's check phase.
- **Library file shape mismatch with the synthesis plan.** Synthesis named `libraries/free-text-stripping/LIBRARY.md`; precedent is flat. The implementation's flat-file shape is correct for this skill, but [16]'s planning brief still references the foldered path. Mitigation: noted under "Cross-reference back-edit to [16]" — apply when [16] is next touched.
- **Skill table sort order regression.** If `meta-update-skill-subroutines` rewrites the subroutine table, ensure the alphabetical ordering invariant is preserved. Mitigation: read the regenerated table and compare to expected order; hand-fix if needed.
- **Fixture's default-fallback gap.** The canonical fixture's manifest declares `cluster_taxonomy`, so the default fallback path is never exercised by the canonical fixture alone. Mitigation: a synthetic case in Step 7 covers the gap; document the synthetic case in `## Review addendum`.
- **Fixture's fallthrough gap.** The fixture's `INDEX.md` does not name a cluster of rows that exercise `bucket: "other-spam"` with `other_spam_kind: "other"`. Mitigation: hand-walk identifies whether any fixture row falls through; if none do, document the gap and recommend a fixture extension in a follow-up issue rather than modifying the fixture from [06].
- **Cross-vertical pollution risk if the manifest ever has both partial taxonomy and partial defaults.** Manifest-first means defaults silence when manifest is non-empty — even if the manifest's taxonomy is incomplete for the actual vertical. This is the planning synthesis's intended behavior (Codex's argument: explicit declaration over silent merge), but a maintainer should still document that an incomplete manifest taxonomy means missing classifications, not auto-supplemented ones. Mitigation: include this contract in the cluster subroutine's Verification list.
- **Empty-tokens handoff edge case.** `csv-normalise.md` types `target_site_tokens` as optional. A test path that constructs a `BacklinkPull` directly (bypassing `target-resolution`) could produce a malformed input. Mitigation: HALT `MISSING_TARGET_SITE_TOKENS` exposes this cleanly; the subroutine never compensates.
- **`is_spam: null` semantics.** `AnchorSummaryRow.is_spam` is `boolean | null`; null means "Ahrefs didn't say." The Spam rule must treat null as not-fired, never as suspicious. Mitigation: explicit in the Spam Signal Set documentation.

# Simpler Alternative

Author all three files with minimal contracts and skip the structured Verification and HALT Conditions sections, deferring those to the C-ready check phase. Rejected because the Verification and HALT Conditions sections are the contract — without them, the subroutine files describe intent without enforcement, and the C-ready check has no surface to compare against. The simpler-looking shape produces a weaker contract.

A second simpler alternative: combine `anchor-classification` and `anchor-cluster-keywords` into one subroutine. Rejected because the planning synthesis explicitly separates them (cluster runs only on Exact Match rows, takes the classifier's output as input), and combining them obscures the input/output handoff that downstream consumers ([07], [10], [12], [13]) bind to.

A third simpler alternative: skip the `subroutine_kind: "analysis"` introduction and use `subroutine_kind: "data"` for both new subroutines. Rejected because `data/*` describes data ingestion (CSV → BacklinkPull), not analysis transformations on the ingested data. Mislabeling the kind would force every later analysis subroutine to inherit the wrong taxonomy.

# Checklist

**Pre-implementation reading**
- [ ] Re-read `libraries/url-normalisation.md` to confirm flat-file shape and section convention.
- [ ] Re-read `subroutines/data/csv-normalise.md` to confirm frontmatter shape and body section convention.
- [ ] Re-read `subroutines/prep/target-resolution.md` to confirm `EMPTY_TARGET_SITE_TOKENS` halt language for HALT-pattern alignment.
- [ ] Re-read `kit/fixtures/canonical-pull/manifest.json` for cluster_taxonomy casing convention.
- [ ] Confirm `meta-update-skill-subroutines` handling of unknown `subroutine_kind` values; identify any closed-enum validation surface.

**Library authoring (Step 1)**
- [ ] Author `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` matching the `url-normalisation.md` shape exactly.
- [ ] Document the five-step algorithm order; state explicitly that order is load-bearing.
- [ ] Document inputs (`anchor_text`, `domain_tokens`, `brand_tokens`) and outputs (`free_text_residual`, `strip_evidence`).
- [ ] Document the bucket-agnostic / tier-agnostic constraint and the no-duplicate-regex rule for consumers.
- [ ] Cross-reference [16]'s `subroutines/analysis/toxicity-tiering` as a future consumer.

**Classification subroutine authoring (Step 2)**
- [ ] Author `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md`.
- [ ] Frontmatter declares `subroutine_kind: "analysis"`.
- [ ] Document the six-step classification order top-down, first-match-wins.
- [ ] Document `ClassifiedAnchorSummaryRow` extending `AnchorSummaryRow` with `bucket`, `bucket_confidence`, `bucket_evidence`, optional `other_spam_kind`, optional `cluster_id` (assigned by cluster subroutine, not here).
- [ ] Document the typed `other_spam_kind: "spam" | "other"` discriminator: required when `bucket === "other-spam"`, absent otherwise.
- [ ] Document the day-1 spam signal set (Ahrefs `is_spam`, foreign-language mismatch, adult/gambling/pharma vocab, sub-15 DR + ≥5 identical anchors, gibberish entropy).
- [ ] Document explicitly that fallthrough → `other_spam_kind: "other"`, never `"spam"`.
- [ ] Document the library invocation contract: residual + strip evidence are inputs to Branded, Generic, and Exact Match rules; canonical evaluation order is the source of truth.
- [ ] Document `bucket_evidence` as short, deterministic, structured strings — never free-form prose.
- [ ] Document `bucket_confidence` as audit-only metadata.
- [ ] Document HALT conditions: `MISSING_INPUT: backlink_pull`, `MISSING_TARGET_SITE_TOKENS: [fields]`.

**Cluster subroutine authoring (Step 3)**
- [ ] Author `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md`.
- [ ] Frontmatter declares `subroutine_kind: "analysis"` with `inputs.classified_anchors` and `inputs.backlink_pull`.
- [ ] Document manifest-first precedence: manifest cluster_taxonomy wins when present and non-empty; default fallback fires only when manifest omits cluster_taxonomy entirely.
- [ ] Document the default fallback taxonomy in Title Case, aligned with the fixture's convention (`"Bed Bug"`, `"Mice / Rodents"`, `"Pest Control (general)"`, etc.).
- [ ] Document overlap resolution: first-match-wins, longer tokens before shorter, lexicographic tie-break for determinism.
- [ ] Document `cluster_id` assigned only on `bucket === "exact-match"` rows; passthrough on others.
- [ ] Document HALT conditions: `MISSING_INPUT: classified_anchors`, `MISSING_INPUT: backlink_pull`.

**SKILL.md update (Step 4)**
- [ ] Insert two new rows in the subroutine table at the alphabetical position before `data/ahrefs-anchors-pull`.
- [ ] Append `libraries/free-text-stripping.md` to the `libraries.required` frontmatter block.
- [ ] Confirm `SKILL.md`'s analysis-scope behavior is unchanged (still scaffold-stop).
- [ ] Confirm no other `SKILL.md` content drifts.

**Registration (Step 5)**
- [ ] Run `meta-update-skill-subroutines`.
- [ ] Confirm the registration produces no diff beyond the three additions and any deterministic reformatting.

**Hand-walk verification (Step 6)**
- [ ] Walk every cluster of rows in `kit/fixtures/canonical-pull/raw/anchors.csv` through the documented six-step classification order.
- [ ] For each documented bucket, identify at least one fixture row that resolves there. Document divergence if any.
- [ ] Confirm cluster_taxonomy from the fixture's manifest produces expected `cluster_id` assignments on `bucket === "exact-match"` rows.
- [ ] Document the hand-walk in `implementation/plan.md` `## Review addendum`.

**Synthetic default-fallback verification (Step 7)**
- [ ] Construct a synthetic case with the fixture manifest's `cluster_taxonomy` removed.
- [ ] Trace one Exact Match-shaped anchor through both subroutines.
- [ ] Confirm the documented default Title Case taxonomy fires.
- [ ] Document the synthetic case in `implementation/plan.md` `## Review addendum`.

**Fixture coverage gap analysis**
- [ ] Identify whether any fixture row falls through all six rules (would emit `other_spam_kind: "other"`). If none, document the gap and recommend a fixture extension in a follow-up issue.
- [ ] Identify whether the fixture exercises every spam signal independently. Document gaps.

**Cross-reference notes**
- [ ] Note that [16]'s planning brief references `libraries/free-text-stripping/` (foldered) and needs path harmonization to `libraries/free-text-stripping.md` (flat) when [16]'s implementation phase is next touched.
- [ ] No edits to [16]'s files from this issue.

**Regression preservation (Step 8)**
- [ ] Verify `csv-normalise.md` is unchanged.
- [ ] Verify `target-resolution.md` is unchanged.
- [ ] Verify `url-normalisation.md` is unchanged.
- [ ] Verify existing fixture rows in `kit/fixtures/canonical-pull/` are unchanged.
- [ ] Verify no existing HALT conditions in upstream subroutines change.
- [ ] Verify `SKILL.md`'s analysis-scope scaffold-stop behavior is unchanged.

**Sign-off**
- [ ] Hand-walk verification recorded in `implementation/plan.md`.
- [ ] Synthetic default-fallback case recorded in `implementation/plan.md`.
- [ ] All Risks above mitigated or documented as acceptable residual.
- [ ] User approves before C-ready.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on essentially every structural decision: skill-relative paths, the flat library file shape per `url-normalisation.md` precedent, the frontmatter+body subroutine shape per `csv-normalise.md` precedent, preserving `subroutine_kind: "analysis"` instead of mislabeling, two SKILL.md table rows plus one `libraries.required` entry, scaffold-stop preservation for `scope: analysis`, all the planning-synthesis rules (five buckets, typed `other_spam_kind`, manifest-first cluster taxonomy, library bucket-agnosticism, audit-only confidence, no defensive validation duplicating [04]), default Title Case for the cluster fallback, and synthetic hand-walks for fallthrough Other and default cluster fallback. There is no real fork at the contract level.

Codex contributes one sharp execution detail and three useful refinements; I push back on one and accept the rest.

**Push back — the meta-skill enum update is documentation hygiene, not a registration blocker.** Codex's position frames it as "execution-critical" — that updating `meta-update-skill-subroutines` to accept `subroutine_kind: "analysis"` is required because the meta skill currently documents the enum as `feature | prep | unit`. I verified Codex's documentation reading — the closed enum text appears in:

- `.claude/skills/meta-update-skill-subroutines/SKILL.md` line 180 (`One of: feature, prep, unit`)
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` line 34 (`Type: feature, prep, or unit`)
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` line 28
- `.claude/skills/meta-update-skill-subroutines/subroutines/writer/subroutine-file.md` line 36 (`[feature|prep|unit]`)

But live evidence shows the enum is documentation-only, not enforced:

- The host skill already ships `subroutine_kind: "data"` in four files (`csv-normalise.md`, `ahrefs-anchors-pull.md`, `ahrefs-backlinks-pull.md`, `ahrefs-referring-domains-pull.md`). `"data"` is not in the documented closed enum, yet these files exist, are registered, and dispatch correctly via `phases/whole-skill-pull`.
- The actual schema validator at `subroutines/spec/validate-schema.md` (Step 4 — Content Gating) does NOT validate `subroutine_kind` against any closed set. It validates `target_category` against a closed set (`meta`, `development`, `writing`, etc.) — that's a different field. `subroutine_kind` passes through opaque.
- The writer at `subroutines/writer/subroutine-file.md` Step 4.1 generates frontmatter blocks that include `name`, `parent_skill`, `version`, `description`, `inputs`, `outputs_written`, `outputs` — and crucially do NOT include `subroutine_kind` in the generated output. The `subroutine_kind: "data"` lines in existing host-skill files were added manually post-generation, or the files were authored manually entirely. The writer's Step 3 template-selection table does have a closed `{feature, prep, unit}` mapping with HALT_TEMPLATE_NOT_FOUND, but since `data` already passes through and the writer doesn't emit `subroutine_kind` to the file, this HALT either fires harmlessly (with a fallback to `feature` per Step 3's "Default to `feature` if kind not specified") or the host-skill files bypassed the writer entirely.

The implication for [06]: registration of `analysis/*` subroutines does NOT depend on a meta-skill update. The validator passes, the host skill ships manually-authored frontmatter (mirroring the `data/*` precedent), and the writer is not in the registration path for these files in practice.

**That said, I accept Codex's deliverable framing — the meta-skill update belongs in [06]'s scope as documentation hygiene.** Codex is right that the framework's documented enum should reflect actual taxonomy. Including a narrow update to the meta-skill (extending the documented enum to `feature | prep | unit | data | analysis` in the four locations above) is the right scope. It's not the urgent blocker Codex frames, but it is the right place to fix the drift. Adding it to the deliverables list:

- `.claude/skills/meta-update-skill-subroutines/SKILL.md` line 180 — extend documented set.
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` line 34 (and line 270, 327, 369, 410 for examples) — extend documented set; consider adding an `analysis` example block alongside the existing `feature`, `prep`, `unit` example blocks.
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` line 28 — extend the inline enum comment.
- `.claude/skills/meta-update-skill-subroutines/subroutines/writer/subroutine-file.md` line 36 and Step 3 template table — add `analysis` (and `data` retroactively) to align documentation with actual usage; if the writer should emit `subroutine_kind` into generated frontmatter, that's a separate hygiene fix outside [06]'s scope.

The reframe in synthesis should be: "meta-skill update is included as documentation hygiene aligned with the existing `data` precedent, not as a registration blocker." That keeps the deliverable concrete while accurately representing the runtime impact.

**Accept — verification recording must distinguish fixture-backed checks from synthetic hand-walk checks.** Codex flagged that the canonical fixture covers branded, naked URL, generic, exact-match, and explicit spam, but does NOT cover fallthrough Other or default cluster fallback. The Review addendum needs to label each verification entry by source: `fixture-backed: [row range]` vs `synthetic: [synthetic case description]`. This is a clean refinement on top of what my position said. Adopt the labeling convention.

**Accept — `git --no-pager diff` verification is worth adding.** Codex's checklist item ("Run `git --no-pager diff` and confirm the diff is limited to the issue contract plus required skill/meta-skill files") catches scope-creep regressions that a hand-walk wouldn't. Adopt it. The expected diff after [06] lands is exactly:

- `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` (new)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` (new)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` (new)
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (modified — table rows + libraries.required entry)
- `.claude/skills/meta-update-skill-subroutines/...` (modified — narrow enum text fixes per documentation hygiene)
- `issues/backlink-audit-blueprint/I-draft-06-backlink-audit-classification/...` (issue files updated; eventual rename to C-ready)

Anything outside that diff list is scope creep and should be rolled back.

**Accept — "three rows" wording defensiveness is fine but my actual content is already unambiguous.** Codex flagged that "three rows" could be misread as three subroutine-table rows. My implementation plan and Recommended Direction both spell out "two new rows in the subroutine table" + "one new entry under `libraries.required`." Codex's flag is a useful defensive read; the merged plan should explicitly say "two rows + one libraries.required entry" to forestall the misread.

**Convergent points worth noting.** Codex's position is silent on the `libraries/free-text-stripping/LIBRARY.md` → `libraries/free-text-stripping.md` path harmonization that I called out as a [16]-side back-edit follow-up. That's a Claude-side contribution that survives into synthesis without conflict. Codex also doesn't enumerate the day-1 spam signal set as concretely as I did; the planning synthesis is the authoritative source for that list, and my position carries it forward verbatim. The merged plan should include both the explicit signal list (from my position) and the documentation hygiene meta-skill update (from Codex's position, with my reframe).

**Net.** No structural fork. Codex's "execution-critical" framing of the meta-skill update is documentation-accurate but runtime-overstated; live evidence (the existing `data` kind shipping outside the documented enum, plus the validator not enforcing the kind value) demotes it from blocker to hygiene. With that reframe accepted, both positions land on the same final deliverable list: three host-skill artifacts + SKILL.md updates + a narrow meta-skill documentation update + Review addendum labeled by evidence source + `git --no-pager diff` verification. No real fork remains for the synthesis to escalate.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-01: Claude's initial independent implementation position written from `implementation/plan.md` plus inherited decision context from `../planning/plan.md` plus live repo evidence (`SKILL.md` host scaffold, `libraries/url-normalisation.md` precedent for library shape, `subroutines/data/csv-normalise.md` precedent for subroutine shape, `subroutines/prep/target-resolution.md` for HALT-pattern alignment, `kit/fixtures/canonical-pull/manifest.json` for cluster_taxonomy casing convention). Did not read `implementation/codex.md`. Position notes three execution constraints derived from repo evidence: (1) library shape is flat per `url-normalisation.md` precedent, not foldered; (2) `target_site_tokens` is currently optional in the `BacklinkPull` contract, so the [06] input boundary HALTs `MISSING_TARGET_SITE_TOKENS` rather than narrowing `csv-normalise`'s shape or adding defensive guards; (3) cluster_taxonomy casing follows the fixture's Title Case convention for default fallback consistency. Skill-table ordering convention is alphabetical by `id`, placing `analysis/*` rows at the top of the table.
- 2026-05-01: Wrote owned rebuttal addendum against Codex's independent implementation position. Verified Codex's meta-skill enum documentation claim against live repo: enum text exists in four meta-skill locations (`SKILL.md` line 180, `libraries/subroutine-spec-schema.md` line 34, `kit/subroutine-spec-template.yaml` line 28, `subroutines/writer/subroutine-file.md` line 36) but is documentation-only — the validator at `subroutines/spec/validate-schema.md` doesn't gate on `subroutine_kind` value, the writer doesn't emit `subroutine_kind` into generated frontmatter, and the host skill already ships `subroutine_kind: "data"` in four files outside the documented enum. Reframed Codex's "execution-critical" meta-skill update as "documentation hygiene" while accepting Codex's deliverable framing (include the narrow meta-skill update in [06]'s scope to fix the documented-vs-actual drift). Accepted Codex's verification refinements: (1) label Review-addendum entries by evidence source (fixture-backed vs synthetic), and (2) add `git --no-pager diff` verification step with expected diff scope. Acknowledged Codex's "three rows" defensive flag — my content already says "two rows + one `libraries.required` entry," but the merged plan should make this explicit. Noted that my position contributes the [16] library-path harmonization back-edit follow-up that Codex's position is silent on. Did not read Codex's `## Rebuttal Addendum`.
