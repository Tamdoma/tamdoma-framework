# review-A — jsonld-slot-fill check.review

Base reviewed: `7ecb37d31d`. Head reviewed: `f1555ba18` (tree identical to verified `f62756366e`; last two commits are the amended-trailer manifest commit — same tree — and a trailer-only empty commit).

Verification evidence (all green, cited in `implementation/report.md`):
- `check jsonld-fill: 0` — 8/8 criteria cases on the corrected file.
- `check jsonld-markers: 0` — 3/3 audit cases.
- `check satellite-fixture-network: 0` — CHAIN_EVIDENCE_STALE cleared at 1.13.2.
- `check review-contracts: 0` — 11/11, slots.md↔enum agreement.
- `check renderer-expectations-bun143: 0` — every frozen bundle reproduces on Bun 1.4.3; runtimes appended by the runner itself.
- `akrogon verify` → `verify leaf f62756366e...: green`.

## Judgment

- `fillSchemaPayload` (site-dist.ts): marker = `{$ref:"content-weaver:<slot>"}` keyed on parent property; fills `description`/`articleBody`/`text`/`itemListElement`; DROP propagates to nearest `@type` carrier (covers nested FAQPage/ItemList); `@id` refs stripped in a second pass; uncovered markers halt `SCHEMA_SLOT_UNRESOLVED` naming site, slug, `payload[i].prop` path. Matches D3 and the design fill rules. Called inside `collectSources`, reached by `renderSitePackage` (550) and `checkPackagePagesRender` (823).
- `bodyPlainText` (render-page.ts): same markdown-it grouping as `parseBodyBlocks`; images contribute nothing; fence/code content kept; blocks joined `" "` matching the committed `expectedPlain`. Design's "one new extractor over parseBodyBlocks" honored.
- `jsonld-markers.ts`: `hasSitePackage` gate (pooled skip — Correction 2), substring scan, `AuditHalt` naming site + dist-relative page + recorded pin and semver-max repin. Called first in `checkSchemaValidity` — order verified live (planted fixture's ld+json lacks `_identity_binding_hash`, so the refusal firing proves precedence).
- Version/doc/freeze surfaces: `RENDERER_VERSION` 1.13.2, `PACKAGE_MIN_RENDERER` unchanged; enum dropped exactly the four unused slots; `slots.md` lists only live slots with per-slot rules and a prefix-free retired note; `process.md` Downstream Contracts names renderer owner + audit refusal; `arch-discover-page-schema/SKILL.md` and `dev-render-satellite/SKILL.md` updated; `renderers/1.13.2/` + expectations + `runtimes.json` produced by the freeze/record scripts, not hand-written; audit-evidence manifest re-captured live.
- Design exclusions held: no template/`schema-mapper`/`network-plan`/stored-schema edits; no pooled-path change.
- Docs/index: no `AREA.md` in the diff; `docs/reference-index.md` does not index `chrome-repeat.ts`, so `jsonld-markers.ts` needs no entry. Documented behavior lines updated where behavior changed; no stale claims found.
- Report: planned commands run, proofs current on head, wall times recorded; slow-run record covers the bun-1.4.3 runtime fix and one retryable CDP timeout (marked inconsistent-equivalent: run 3 green).

## Findings

No Fix.

Nits (deferred, no criterion impact):
- N1 `jsonld-markers.ts` `rendererPin` would throw a bare `SyntaxError` if `build-record.json` were corrupt (inside `JSON.parse`). Reproduction needs a corrupt record; every other build-record consumer fails first on a corrupt file, so the halt path it would short-circuit is theoretical today. Promote if a real corrupt record reaches the scan.
- N2 `collectIds` collects every `@id` in a dropped subtree — a sibling `@id`-bearing node inside a dropped non-`@type` wrapper would be over-stripped. Unreachable: every marker-bearing wrapper in the templates is itself the `@type` node. Promote if a hand-written payload exercises it.

Verdict: ready
