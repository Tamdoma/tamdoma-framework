# Plan: gallery-restyle-route

Slot A plan.synthesis, 2026-10-26. Source: `brief.md` + `design.md` (locked); Tamdoma/tamdoma-framework#401; prerequisite `gallery-brand-required` merged.

## Decisions

**D1 — classification comes from `publish.json`, never the live index.** Reviewed paths = every `.html` entry in `publish.json.files[]` except `index.html`, plus each file's transitive local dependency closure computed by `readMockupDependencies` (`_shared/scripts/mockup-dependencies.ts`) with the publish directory as root. Every closure path must exist in `files[]` with an equal SHA-256; a missing file, an unrecorded path or a drifted hash refuses and names the paths. A dependency shared with the gallery stays reviewed. Gallery-only = `files[]` paths outside the reviewed set, excluding `index.html` — `_font-delivery.json` and gallery logo/font assets land here.

**D2 — prep script `restyle-prepare.ts`, zero writes on refusal.** CLI: `--deliverable-dir <dir> --presentation <path>`. Sequence: read `session.json` (`readReviewSession`); refuse when `session.active_round`'s `round-NNN` lacks `publish.json`, or when any round folder newer than `active_round` exists under `_lens-review/` or `_lens-publish/` (the broader reading: a newer mirror-directory round is also an inconsistent later publish). Verify every reviewed path and the recorded gallery-only paths per D1. Refuse when `index.html` is absent from `files[]` — no previous gallery means nothing to restyle. Then generate the new `index.html` through `generate-gallery.ts --files` and validate every local asset the new bytes reference (`localAssetRefs`): each must exist on disk, and any path that is reviewed must carry the recorded hash (a new index must not overwrite reviewed bytes). Only then install: `index.html` and `_font-delivery.json` via atomic temp+rename (or the note's removal when the presentation drops `font_delivery`), then delete stale gallery-only paths. Refusals exit 1 with every offending path named; all writes happen after all checks.

**D3 — `--files` flag on `generate-gallery.ts`.** `--files <json-path>`: a JSON array of `.html` paths relative to the `index.html` directory, used verbatim and in given order as the card list (replaces `readActiveSet`/`intendedHtmlFiles`); `index.html` in the list is an error. `--variants-dir` stays required and remains the `_font-delivery.json` destination and `--state` anchor; publish's calls are unchanged. The generator keeps writing through `writeFileSync` — atomicity is the prep script's install step, not the generator's.

**D4 — rewrite script `restyle-publish-state.ts`.** CLI: `--deliverable-dir <dir>`. Re-derives the D1 classification from `publish.json` (same library), then rebuilds `files[]` as: every reviewed entry unchanged and in original relative order, the `index.html` entry, then current gallery-only entries sorted by path — plus `_font-delivery.json` when the prep-installed note exists. Refuses (exit 1) when `publish.json` is missing or a disk file sits outside the derived set (post-upload drift must not be recorded silently). Written through `writeRoundArtifact` (atomic temp+rename). Every other `publish.json` key — `round`, `review`, `review_link`, and any key this leaf does not model — is copied verbatim. `session.json` and `review-link.latest.json` are never opened for write.

**D5 — served-style check is a script, `restyle-verify-served.ts`.** CLI: `--served <path> --index <path>`. Exits 0 when the served HTML contains the local index's `<title>` text, every `./`-href card link, and every `--gallery-*` declaration line; non-zero naming the missing declaration otherwise. The subroutine feeds it the fetched served bytes and the just-prepared `index.html` — presentation correctness is already bound (the index is generated from it), so the live fetch proves the Worker serves the restyled bytes, and the comparison itself is deterministically testable. A mismatch maps to `HALT: MOCKUP_CONTENT_NOT_SERVED` with `{url, expected_title, expected_link_marker, miss_class?}` — the criterion's named code, no new halt code.

**D6 — `restyle.md` sequencing mirrors publish.** Resolve session facts (publish Step 1 semantics minus round allocation and provision); serialize `gallery_presentation` to the system temp dir (not `_lens-review/gallery-presentation.json` — a refusal must change no file) and run D2; run the Step 2.9 font gate `--dir <_lens-publish/round-NNN>`; availability-gate on `upload` in `integrations/lens/config.yaml` then `bun run integration lens upload --dir <round dir> --agent-acknowledged-write true --connector-handoff <handoff>`; fetch the served index and run D5; run D4; report the recorded `session.review_link` — `ensure-review-link` is never dispatched. Inputs required: `deliverable_dir`, `gallery_presentation`; optional: `gallery_title` (default: the existing index's `<title>` text — the review record is preserved, so the gallery title is too; the session carries no project name to fall back to).

**D7 — SKILL.md route + variant manifest.** `routes:` gains `restyle: [connectors/restyle]`; `variants:` gains a `restyle` entry mirroring D6's manifest (first-entry manifest is what `resolveReceivingManifest` validates). Subroutine table row, description mention, and the local-planning block's restyle-shaped mapping are updated. `lens-client-review`'s blueprint `route:` stays `default` — restyle rides `handoff.route` like `pull`, so `phase-mockup-route-missing-publish` (phase-key check) stays satisfied and `phase-route-unknown` is unaffected.

**D8 — four checkpoint contracts gain one sentence.** In each `lens-client-review` checkpoint contract (ecommerce, local-business, national-brand, advertising-landing-page): a restyle relay is dispatched to `lens-client-review` with `route: restyle` on the handoff — a same-phase dispatch, legal while this gate is pending — which repaints the active round's gallery in place and reports the recorded review link.

### Design open questions, answered

1. **Closure helper:** `readMockupDependencies` (per-status list) rather than `mockupDependencyFiles` (throwing set) — the prepare script must refuse naming every missing/changed path, not stop at the first thrown.
2. **Style comparison:** against the generated index's style declarations (D5), which the generator binds to the presentation values — equivalent to comparing presentation values directly while staying byte-simple.
3. **Gallery-hash consumers:** confirmed none — `select-mockup.ts` resolves picks against `files[]` paths/hashes of published HTML (unchanged); `check-review-evidence.ts` recomputes its gallery exemption from the staged index at publish time; `pull`/`resolve`/`verify-closures` read annotations/resolve/session rows only.

### Brief/design conflicts noted for review

- Brief C1 says "changes no file": interpreted as the preparation script itself — the subroutine still serializes `gallery_presentation` to a temp path (D6), leaving `_lens-review/` untouched.
- "Newer round folder": checked under both `_lens-review/` and `_lens-publish/` (D2), broader than the brief's literal review-state reading; a newer publish-dir round is the same refused state.
- `generate-gallery.ts` keeps non-atomic `writeFileSync` writes; the atomicity the design demands is enforced at the prep install step. Flag if the reviewer wants atomicity inside the generator instead.

## Read-first

- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — generator, `parsePresentation`, `--files` insertion point, font-note write
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `readReviewSession`, `scanRounds`, `writeRoundArtifact`, atomic write convention
- `.claude/skills/_shared/scripts/mockup-dependencies.ts` — `readMockupDependencies`, `localAssetRefs` sibling in `stage-publish-set.ts`
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `localAssetRefs` for the new index's reference check
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 1 session facts, Step 2.9 font gate, Step 3 upload contract, Step 5 identity round-trip shape
- `.claude/skills/dev-lens-connector/subroutines/connectors/pull.md` — single-shot route subroutine shape + manifest
- `.claude/skills/dev-lens-connector/SKILL.md` — routes map, variants manifests, halt codes, invariants
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `gallery_presentation`/`deliverable_dir`/`gallery_title` already present; no schema change
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` — existing codes cover restyle (`MOCKUP_CONTENT_NOT_SERVED`, `LENS_RUNNER_COMMAND_FAILED`, `INVALID_HANDOFF`); no new code needed
- `.claude/workspaces/website/blueprints/{ecommerce,local-business,national-brand}-website.md` + `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — checkpoint contract paragraphs
- `.claude/workflow/scripts/contracts-verify.ts` (`checkMockupPublicationRoute`, `checkPhaseRoutes`) — why `route:` stays `default` on the phase
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; admission validates only the route's first-entry manifest

## Interfaces

```ts
// scripts/restyle-prepare.ts
//   --deliverable-dir <dir> --presentation <json-path>
//   exit 0: index.html (+ optional _font-delivery.json) installed, stale
//           gallery-only paths removed
//   exit 1: refusal naming every offending path; zero file changes

// scripts/restyle-publish-state.ts
//   --deliverable-dir <dir>
//   exit 0: publish.json files[] rewritten (reviewed preserved + index.html
//           + current gallery-only sorted + _font-delivery.json when present)
//   exit 1: publish.json missing or drift file outside the derived set

// scripts/restyle-verify-served.ts
//   --served <path> --index <path>
//   exit 0 when served HTML carries index's title, card links and
//   --gallery-* declarations; exit 1 naming the missing declaration

// generate-gallery.ts addition
//   --files <json-path>: string[] of .html paths relative to index dir;
//   verbatim card list and order; supersedes active-set resolution

// shared derivation (inside scripts/libraries or duplicated minimal):
//   classifyRoundFiles(publishJson, publishDir):
//     { reviewed: Map<path, sha256>, indexEntry, galleryOnly: path[] }
```

## Waves

Every unit lands on the leaf branch after the committed test changeset (`test/restyle.test.ts`, 8 cases, all red at planning — module-not-found / missing `--files` support).

### Wave 1 (3 units, disjoint paths, no shared test resource, no ordering)

- **U1 — scripts.** Paths: `.claude/skills/dev-lens-connector/scripts/restyle-prepare.ts`, `restyle-publish-state.ts`, `restyle-verify-served.ts`, `generate-gallery.ts` (`--files` flag), plus shared classification helper if factored into `scripts/libraries/`. Implements D1–D5.
- **U2 — connector contract docs.** Paths: `.claude/skills/dev-lens-connector/subroutines/connectors/restyle.md` (new), `.claude/skills/dev-lens-connector/SKILL.md`. Implements D6–D7.
- **U3 — blueprint checkpoint text.** Paths: the four blueprint files under `.claude/workspaces/`. Implements D8.

## File/criterion checklist

| file | unit | criterion |
|---|---|---|
| `restyle-prepare.ts` | U1 | 1, 2, 4 |
| `restyle-publish-state.ts` | U1 | 3, 4 |
| `restyle-verify-served.ts` | U1 | 5 |
| `generate-gallery.ts` (`--files`) | U1 | 2 |
| `restyle.md`, `SKILL.md` | U2 | 5 |
| four blueprints | U3 | 5 |
| `test/restyle.test.ts` | A (committed 7c6151391) | 1–5 |

Docs affected (one line each): `restyle.md` new subroutine; `SKILL.md` routes/variant/subroutine-table/description/local-planning additions; `generate-gallery.ts` header comment (`--files` input); four blueprint checkpoint contract paragraphs. No other agent or human doc affected.

## Criterion → observation

**C1 (refusal naming the cause, zero file changes).** Boundary: `restyle-prepare.ts` in a temp deliverable dir. Proof: `bun test ./.claude/skills/dev-lens-connector/test/restyle.test.ts` — four cases: missing `publish.json`; a newer incomplete `_lens-review/round-002` plus a newer `_lens-publish/round-003`; a changed reviewed dependency shared with the gallery (`shared/style.css` — the case that catches classification from the live index, which would hide the drift); a deleted reviewed HTML. Each asserts non-zero exit, the named path in output, and a whole-directory hash manifest equality (zero file changes). Conditions traced: "refuses when any reviewed path is missing or differs" — the changed-dependency case fails if the closure uses the mutable index or skips `files[]` membership; "changes no file" — the manifest check fails on any stray write including `_lens-review/gallery-presentation.json`. Failure caught: a restyle that silently rebuilds a broken or superseded round (#401's unsafe repair path). Seconds. Rerun: `akrogon run-check --name restyle-tests -- bun test ./.claude/skills/dev-lens-connector/test/restyle.test.ts`. Red observed: `Module not found ".../restyle-prepare.ts"` in all four cases (check log `check-restyle-tests-1793048350333-1203980.log`).

**C2 (new index from published set, reviewed bytes identical, stale gallery assets gone).** Boundary: same script, valid round. Proof: same file — index carries `--gallery-accent:#112233;`/`--gallery-font:Georgia, serif;`, keeps the existing `<title>`, shows `Round 1`, links `./imported/x-abc123/page.html`, `./variant-1-alpha.html`, `./variant-2-beta.html` in `publish.json.files[]` order while the fixture's `state.md` records a changed selection (`variant-2-beta.html` — the changed-selection case); reviewed files re-hash identical; `gallery/old-asset.png` removed, `gallery/keep.png` retained via `logo_path`. Conditions traced: "links exactly the round's published HTML in published order even when the workspace selection changed" — the fixture's live `state.md` selection is a different file; a decision reading `readActiveSet` links `variant-2-beta.html` only and fails the link-order assertions; "every reviewed file stays byte-identical" — per-file hash equality; "gallery-only assets the new index no longer references are removed" — `old-asset.png` deletion asserted. Failure caught: a restyle that re-publishes current working state instead of the round's recorded set. Seconds; same rerun command. Red observed: same module-not-found; the generator-side case separately shows `No variant HTML files found` because `--files` is unsupported (check log `check-restyle-generate-files-1793048233404-1194054.log`).

**C3 (publish.json rewritten, round/reviewed/review/link preserved, session files untouched).** Boundary: `restyle-publish-state.ts` after prep. Proof: same file — `files[]` carries the new `index.html` hash and `gallery/keep.png` hash, drops `gallery/old-asset.png`, keeps every reviewed path+hash; `round`, `review`, `review_link` preserved; `_lens-review/` manifest equality outside `round-001/publish.json` proves `session.json`/`review-link.latest.json` byte-untouched. Conditions traced: "reviewed paths and hashes unchanged" — per-path assertions against disk and record; "review record and review-link URL unchanged" — verbatim key assertions; "session and latest-link untouched" — manifest equality. Failure caught: a rewrite that re-records the round as new or mutates the selection-resolution record clients annotate against. Seconds; same rerun command. Red observed: `Module not found ".../restyle-prepare.ts"` (gate to this test) — rewrite assertions unreachable, same log.

**C4 (rerun from each interruption point converges).** Boundary: prep + rewrite sequence. Proof: same file — final manifests equal across (a) interruption after preparation (prep run twice), (b) interruption after the upload point (prep→rewrite is the resume; upload itself is the operator-verified live step and stateless w.r.t. this artifact set), and (c) interruption after the rewrite (full prep→rewrite rerun). Conditions traced: "passes the source check from any interrupted state" — the second prep run inside each scenario would fail on the hash-verification gate if the first run left reviewed bytes changed or classification index-dependent; "same final files and publish.json" — manifest equality across independent fixture runs (deterministic outputs). Failure caught: a half-applied state the rerun cannot converge (the #401 stale-hash trap). Seconds; same rerun command. Red observed: same module-not-found.

**C5 (route declared; no ensure-review-link; style checked; four contracts).** Contract criterion per standing design — proven by existing checks staying green: `akrogon run-check --name contracts -- bun .claude/workflow/scripts/contracts-verify.ts` and `akrogon run-check --name skill-shape -- bun .claude/hooks/scripts/scan-skill-shape.ts`. `phase-mockup-route-missing-publish` unaffected (phase `route:` remains `default`); `phase-route-unknown`/`handoff-route-invalid` admit `restyle` once declared. The style-declaration comparison itself is proven by `restyle-verify-served.ts`'s case in `test:lens-connector` (served index + injected widget tag passes; one drifted `--gallery-accent` fails naming the declaration). The live upload/fetch and the korvat restyle are operator-run post-merge per the lock. Seconds. Red observed: `Module not found ".../restyle-verify-served.ts"` in the served-check case.

No slow-run leaf; no restart boundaries. No model or outside stage — rerun triggers are the deterministic commands above.

## Implementation notes

- 2026-10-26 check.repair: apply D4's unexpected-file refusal during preparation before installation/upload as well, preserving the resumable final-state outcome required by brief criterion 4 and the design's interruption convergence guarantee.
- 2026-10-26 check.repair: include validated assets referenced by the regenerated index when deriving the rewrite's current gallery-only set, as required by brief criterion 3's new gallery asset hashes and the design's allowance for new gallery assets without changing reviewed bytes.

- Tests committed first (`7c6151391`), all eight red for missing implementation — recorded above beside each criterion.
- `bun install` run in this worktree before checks (fresh checkout; `js-yaml` resolution for `generate-gallery.ts` imports).
- `LENS_PROJECT_API_KEY_PROD`/`LENS_PROJECT_ID_PROD` are runtime-only for the operator's live upload; `akrogon status` reports no `Missing:` env lines, and leaf tests consume no credentials.
