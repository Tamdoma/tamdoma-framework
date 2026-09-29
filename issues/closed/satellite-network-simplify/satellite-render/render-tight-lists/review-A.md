# Review A: render-tight-lists

- Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9` (AKROGON_BASE)
- Reviewed head: `ce0e1b6550c7b1f96a034209234c829cf349d4f5`
- Debate: no — no positions-A/rebuttal-A expected or present.

## Findings

No Fix findings. No Nits.

## Verification evidence

D1/AC1: `paragraph_open` now reads `(tokens, idx) => (tokens[idx].hidden ? '' : '<p class="text-role-body">')`. Confirmed against installed markdown-it 15.0.2: `markTightParagraphs` (dist line 2377) sets `hidden` on both `paragraph_open` and `paragraph_close`, and `renderToken` early-returns `""` on hidden (line 1423). Live run: `markdownBodyToHtml("- **A** b c.\n- **D** e f.\n")` emits `<li class="text-role-body"><strong>A</strong> b c.</li>` with zero `<p` and balanced output.

D2/AC3: hidden is set only at dist lines 2380-2381 (tight paragraphs) and 2630 (`reference_definition`, no custom rule). Checked every other open rule in `markdownBodyToHtml`: `heading_open`, `list_item_open`, `blockquote_open`, `table_open`, `th_open`, `td_open` can never be hidden; `link_open` delegates to default `renderToken` so inherits the hidden check; `fence`/`code_block` are leaf tokens never hidden. Report's D2 table matches. No further mismatches.

D3/AC2/AC4: tight test asserts `text-role-body` on `<li>`, rejects `<p` inside `<li>` spans, asserts `<p`/`</p>` count parity. Loose test asserts `<p class="text-role-body">` wraps items with `opens === closes === 2`. Matches AC4 shape.

D4/AC5: byte-neutrality confirmed structurally — `markdownBodyToHtml` is invoked only from `renderPage` on page bodies; across all 96 fixture `.md` files, markdown lists appear only in `06-images/helper-prompt.md` files which are never rendered. For list-free input the hidden flag is never set, so output is identical. No pin/expectation update required; none hand-edited (diff is the 2 files only).

Docs (checklist step 4): grep of `dev-render-satellite/SKILL.md` and `kit/quickref.md` finds no claims about list/paragraph HTML; SKILL.md:122's semantic-carrier contract is unchanged — text still carries `text-role-body` (now on `<li>` directly in tight lists). No documented behavior changed.

No AREA.md files in the diff, so the area-path listing check does not apply.

## Checks run this review

- `bun run test:render-satellite` — 31/31 pass.
- `bun run skills:typecheck` — pass. `bun run hooks:typecheck` — pass.
- `bun run test:renderer-expectations` — FAIL at `verifyVersion(1.0.0)` site-1: `dist_tree_hash` and `manifest_sha256` drift, `tokens_sha256` matches. Pre-existing input drift, structurally independent of this diff: `verifyVersion` renders with the frozen `renderers/1.0.0/render.js`, which still contains the pre-fix `paragraph_open` (line 17101), so this leaf's code is never executed on the failing path. Byte-neutrality (above) additionally excludes this diff as the cause. Fixture-input owner owes the re-pin; D5 locks it out of scope here.
- `bun run lint` (the failing `framework:verify` leg) — 10 biome errors in `.claude/hooks/infrastructure/*` plus 996 warnings across untouched files, untouched `biome.json`; independent of a 2-file diff. Touched files emit info-only diagnostics. Repair is outside locked scope (D5).

Configured blocking checks (`checks.test` = `hooks:parity` + `contracts:verify`) are reported green on this head in the implementation report; no code change since gives reason to rerun.

AC6 reads as "no new failures in the touched surface" under the red-baseline precedent: both red legs reproduce for reasons this diff cannot influence, and every green-able leg passes.

## Merge evidence (slot A merge pass)

- Remote `origin/main` at `58f3701e…` — already an ancestor of reviewed head `ce0e1b655`; no rebase, AKROGON_BASE unchanged.
- `bun run hooks:parity` — 17/17 pass.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun run hooks:selftest` — 1895/1895 pass.
- `test_changed` with AKROGON_BASE set — parity + contracts green.

## Verdict

ready — fix is one guarded expression matching markdown-it's own default behavior; tests, audit table, and byte-neutrality evidence all hold.
