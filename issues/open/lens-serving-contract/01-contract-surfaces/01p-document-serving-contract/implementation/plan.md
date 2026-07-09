# Implementation Plan

Parent seed: `issues/open/lens-serving-contract.md`
Series: `issues/open/lens-serving-contract/`
Phase: `01-contract-surfaces`
Issue root: `issues/open/lens-serving-contract/01-contract-surfaces/01p-document-serving-contract/`

## Inherited Intent Snapshot

- Requested change: Publish the Lens mockup serving contract (preconditions, propagation bound, 404 semantics) in `integrations/lens/README.md`.
- Execution outcome sought: a publish-lane operator hitting a mockup 404 opens Publishing Mockups and, from the serving-contract subsection alone, names the failed precondition and their next action.
- Why this implementation matters now: the parent incident cost 45+ minutes of blind probing against unpublished preconditions and an undifferentiated 404; planning is approved and the content is settled except one cross-repo value.
- Constraints and exclusions: inherited from `planning/plan.md` — no `.claude/skills/dev-lens-connector/` changes (leaf 02), no `integrations/lens/` code changes, no lens-repo docs, no CSP content; precondition wording must match the settled Lens contract; 404 class strings stay visibly pending until the Lens leaf merges.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning approved and implementation synthesis approved (`I-ready`).

## Implementation Scope

One file: `integrations/lens/README.md`. Two visible edits:

1. A new `### Serving contract` subsection closing the `## Publishing Mockups` section — placed after the artifact paragraph (currently `README.md:133`), immediately before `## Old /agent/* → /v1 Mapping` (currently `README.md:135`).
2. One pointer sentence appended to the `ensure-domain` bullet in `## Provisioning Commands` (currently `README.md:120`).

No other sentence in the guide changes. This will be the guide's first `###` heading; the file is currently all-H2, and a subsection under an H2 is exactly what the approved planning decision specifies — no existing subsection convention covers it (grounded absence: full README heading inventory re-confirmed at synthesis).

## Non-Goals

- No change to the existing Publishing Mockups paragraphs, including the serving sentence at `README.md:129` — the parenthetical pointer proposed in one consultant position is dropped (see Judge Synthesis).
- No literal `tamdoma-lens/...` sibling-repo path inside the README; the guide states the consumer contract directly, with at most a neutral prose note that the Lens service documentation is the service-side source.
- No connector prose, no code, no tests, no config, no CSP material.
- No restatement of the bootstrap chain, mirror/prune rules, key shapes, or Lens service internals — the subsection references the guide's own existing sentences.

## Deliverables

- The `### Serving contract` subsection containing, in order:
  - Four preconditions as a bulleted list in operator-checkable form: active promoted `mockup_host` (`refresh-mockup-host` reports `promoted: true`, per `README.md:119`); Cloudflare delivers the request to the Mockups Worker with the partner hostname preserved (DNS-only CNAME to the reported `dns_target`, per `README.md:118`); the object exists under the server-derived `/<client_slug>/` key (verified by the upload command's own re-list equality check, per `README.md:129`); any prior host-cache miss has aged out of the Worker's 30-second in-isolate cache.
  - The both-directions decoupling sentence: domain registration (`ensure-domain`) and review links are not static-serving preconditions — they gate review-link start URLs, widget origins, and annotation sessions, and remain required for those flows.
  - The propagation bound scoped to all four facts: once all four preconditions hold, any residual delay is bounded by the 30-second host cache; longer is a fault, not propagation.
  - The meanings-first 404 table (miss class → meaning → operator action), three rows: host/routing miss → host not promoted or hostname not preserved to the Worker → run `refresh-mockup-host`, check the DNS-only CNAME; invalid path → caller URL/path construction bug → check the request shape; no object → nothing at the derived key → re-run `upload`, inspect `remoteAfter`/prune in the upload artifact. Class-string cells read `pending — Lens mockup-serving-contract leaf differentiate-serving-404s` unless the freshness gate resolves them.
- The `ensure-domain` pointer sentence (`README.md:120`), both-directions form: registration gates review-link start URLs and widget origin checks — it is not a static-serving precondition (see Serving contract under Publishing Mockups).

## Risks

- **Mid-flight contract freeze:** Lens `differentiate-serving-404s` is at `I-ready` (re-read at synthesis) and has advanced three times during this leaf's lifetime; it can merge before execution. Mitigated by the mandatory execution-start freshness gate (step 1 below).
- **String invention:** the frozen tuple (`X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object`, body = class value, `X-Lens-Worker: mockups`, `Cache-Control: no-store`) exists only in the Lens leaf's synthesized plan; the live Worker returns undifferentiated `Not found` at all three exits. The README must not present planned strings as shipped contract. Pending cells resolve only under the strict two-fact gate.
- **Duplication creep:** the subsection sits one section below the Provisioning Commands bootstrap chain and one paragraph below the mirror rules; precondition bullets point at those existing sentences (`README.md:118-119,123,129`) rather than restating them.
- **First-H3 novelty:** deliberate, grounded structure choice; the alternative (a fourth bare paragraph) is the buried-in-prose shape planning rejected, and a table-bearing block needs a scannable heading.

## Ordered Execution Structure

1. **Freshness gate (first, at execution time):** freshly read `tamdoma-lens/issues/open/mockup-serving-contract/state.yaml` and the three miss exits in `tamdoma-lens/workers/mockups/src/index.ts`. Replace pending class-string cells with the frozen strings **only when both facts hold**: the Lens leaf `differentiate-serving-404s` has reached `D-merge` (or later disposition) **and** the Worker source carries the differentiated response tuple. If only one fact holds, keep the cells pending and record the mismatch under `## Doc/Code Tensions` here. This branch is decided from live state, never from any snapshot in this plan or the consultant files.
2. **Re-read `integrations/lens/README.md` immediately before editing** to fix current line positions and preserve surrounding text and bullet style.
3. **Add `### Serving contract`** as the final block of `## Publishing Mockups` — after the artifact paragraph, before `## Old /agent/* → /v1 Mapping` — with the Deliverables content in order: precondition bullets, decoupling sentence, propagation bound, meanings-first table. No cross-repo file path appears in the README text.
4. **Append the pointer sentence to the `ensure-domain` bullet** (`README.md:120`), both-directions form, cross-referencing the subsection by name. No other change to that bullet or its siblings.
5. **Verification pass:**
   - `git --no-pager diff -- integrations/lens/README.md` — the diff is exactly one new subsection plus one appended sentence.
   - `rg -n "serv|domain|review link" integrations/lens/README.md` — no other sentence implies domain registration or review links gate static serving; no serving claim contradicts the subsection.
   - Vocabulary pass: the new text uses `mockup_host`, `client_slug`, mirror, prune, promoted, `/v1` exactly as the guide already spells them.
   - Structural sanity read of the new heading and table markup in place (no separate render ritual — the repo has no markdown-rendering convention for this README).

## Judge Synthesis

Both consultants converged on the core: README-only scope, one `### Serving contract` subsection (the guide's first H3 — Codex endorsed Claude's structural finding in rebuttal), one `ensure-domain` pointer, the four operator-checkable preconditions, the four-fact-scoped 30-second bound, the meanings-first table with source-named pending cells, and an execution-start freshness re-check. Five refinements were judged:

- **Placement (Claude adopted):** Codex placed the subsection directly after the first Publishing Mockups paragraph; a markdown heading scopes everything until the next heading, so that placement would nest the pre-validation and artifact paragraphs — pure write-side content — inside the serving subsection. End-of-section placement keeps the three upload paragraphs contiguous and the subsection cleanly scoped.
- **`:129` parenthetical pointer (Codex adopted):** dropped. The planning synthesis settled the visible shape as one subsection plus one pointer line; the serving sentence sits in the same short section two paragraphs above the new heading, so a third touch point buys little discoverability and breaks the settled diff shape.
- **Cross-repo path in the README (Codex adopted):** no literal `tamdoma-lens/docs/operations.md` path in the operator-facing guide; the service-side source lives in this plan's grounding anchors, not in the README text.
- **Freshness-gate strictness (Codex adopted, tightening Claude's gate):** settled strings require state-merged **and** source-shipped together; a single-fact match is a recorded tension, not a silent resolution.
- **Verification (merged):** Codex's `git diff` shape check joins Claude's `rg` sweep and vocabulary pass; Claude's standalone "markdown render check" is narrowed to an in-place structural sanity read, since no local render convention exists.

No fork required an operator choice; every resolution followed markdown semantics, the planning-settled diff shape, or live-state evidence.

## Review Addendum

None yet.

## Regression Checklist

- [x] Existing upload-side contract text unchanged: mirror semantics, prune warning, empty-folder refusal, pre-validation rules, batching/rate-limit prose, artifact shape (`README.md:129-133`).
- [x] Provisioning Commands bullets unchanged except the one appended `ensure-domain` sentence; bootstrap-order sentence (`README.md:123`) untouched.
- [x] Retired `/agent/*` mapping section, Divergence, Artifacts, Write Guard, and CSP sections untouched.
- [x] No files outside `integrations/lens/README.md` modified; no code, test, or config surface touched.
- [x] The new subsection introduces no second copy of the bootstrap chain, key shape, or mirror rules — references only.
- [x] Pending table cells (if the gate keeps them) each name Lens series `mockup-serving-contract`, leaf `differentiate-serving-404s`.

## Rollout Notes

Documentation-only change; no runtime risk. The only rollout-sensitive element is the pending-vs-settled 404 strings, governed by the execution-start freshness gate and, at merge time, by the planning brief's merge-time re-check (fresh read of Lens state and merged Worker source).

## Done Means

`integrations/lens/README.md` carries the serving contract — four checkable preconditions, the decoupling in both directions, the 30-second fault threshold, and a three-row diagnosis table — such that a reachable-host 404 is diagnosable from the guide alone, with exactly one visibly pending cross-repo value or its settled resolution.

## Grounding Anchors

- `integrations/lens/README.md` - the single target file; heading inventory (all-H2), Publishing Mockups three-paragraph structure (:127-133), `ensure-domain` bullet (:120), provisioning contracts (:118-119,123).
- `tamdoma-lens/docs/operations.md` (cross-repo) - settled four-independent-facts serving contract plus the non-precondition sentence (:144-150); source of precondition wording, never cited inside the README.
- `tamdoma-lens/workers/mockups/src/index.ts` (cross-repo) - live serve chain: `HOST_CACHE_TTL_MS = 30_000` (:16); identical `Not found` at all three miss exits (:158,161,165).
- `tamdoma-lens/issues/open/mockup-serving-contract/state.yaml` (cross-repo) - live source-leaf phase for the freshness gate; `differentiate-serving-404s: I-ready` at synthesis.
- `tamdoma-lens/issues/open/mockup-serving-contract/02-serving-hardening/02p-differentiate-serving-404s/implementation/plan.md` (cross-repo) - the planned frozen 404 tuple; frozen only post-merge.

## Doc/Code Tensions

- The planned 404 tuple (`X-Lens-Mockups-Miss: unknown-host | invalid-path | no-object`, `X-Lens-Worker: mockups`, `Cache-Control: no-store`) exists in the Lens leaf's synthesized plan while the live Worker still returns undifferentiated `Not found` at all three exits — the exact gap the freshness gate and pending cells manage; re-confirmed at synthesis (leaf at `I-ready`, Worker unchanged).
- `README.md:129` still carries the unconditional serving promise this leaf qualifies; resolved by the new subsection, not by rewording that sentence.

## Addendum Log

- 2026-07-08: Scaffold created at series materialization; implementation planning pending.
- 2026-07-09: Implementation synthesis. Both consultants plus one rebuttal round each judged; adopted Claude's end-of-section placement on markdown-scoping evidence, Codex's rejection of the `:129` parenthetical and of literal cross-repo paths in the README, Codex's strict two-fact freshness gate, and a merged verification pass (`git diff` shape check + `rg` sweep + vocabulary pass + in-place structural read). Live re-check at synthesis: Lens `differentiate-serving-404s` at `I-ready`; Worker miss exits still undifferentiated. No operator fork remains; awaiting approval.
