# Implementation report: site-chrome-once

Slot A, implement. Delegated run: wave 1 U1+U2 in parallel, wave 2 U3 serial (plan wave table).

## Base and head

- Refresh at pass start: no-op — branch already at `origin/main` `7751577f`.
- Refresh after last unit: branch rebased onto `origin/main` `4817c44c` (main moved); prior base `7751577f`, new base `4817c44c`; prior head `0763522b` (post-rebase `cc2933cc`), new head `c39d8ce0`. `AKROGON_BASE` refreshed to `4817c44c`. No conflicts.

## Commits on the leaf branch (against `4817c44c`)

- `e057304c3e` test: layout-mounted bindings proofs (8 rewritten template-anchor cases + `layout-mounted-refused` + `layout-id-collision`; `Test-Change:` per file)
- `cdda2fa600` feat: drop composition chrome and pageComposition, teach `mount:"layout"` — worker U1, 20 files (all 12 `Test-Change:` trailers for fixture files)
- `e963dcd66f` feat: kit layouts mount `mount:"layout"` components once — worker U2, 5 files
- `cc2933ccf8` docs: drop stale `slot="nav"` teaching and chrome-source mentions — A repair of the U2 mismatch + stale docs the diff made stale (`page-assembly.md` SECONDARY chrome line, `layouts.md`/`typed-nav-rendering.md` slot references, Gate 5 item renumber 9→8 to keep the list sequential)
- `c39d8ce0b7` feat: bind layout-mounted components via `mount:"layout"`, refuse section bindings — worker U3, `check-candidate-bindings.js`

## Changed files and reasons

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — `mounted` set gains every `components` key whose map entry carries `mount === "layout"` (the `composition.chrome` read deleted); `layoutMounted` flag computed on the resolved section component (covers `variant: image` `imageVariant` resolution); `layout-mounted` refusal reports `<page> <consumer> layout-mounted <component> design-create-compositions` and `continue`s before binding/action checks in both single-page and template modes; doc comments name `mount: "layout"` as the mounted source (D1–D3).
- `.claude/skills/design-create-compositions/kit/contracts.md`, `subroutines/build/template-composition.md`, `SKILL.md`, `subroutines/finalize/composition-validator.md`, `subroutines/prep/page-planner.md` — `chrome` teaching deleted; fragment/validator prose names `mount: "layout"` map entries (D5).
- `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/{positive,geo-surface-multiple-negative,pages-required-negative}.json` — `chrome` object deleted from teaching fixtures (D5).
- `.claude/skills/design-create-components/kit/contracts.md` — `mount` field (schema example + field row), `### Layout Mount Contract` (consumers: check-candidate-bindings anchors/id-collision/refusal; kit layouts mount-once), popup `form_name` contract line citing `forms/formspark` `form_name` for `form_key site/quote` (D6, C4).
- `.claude/skills/design-create-components/kit/quickref.md`, `subroutines/phases/whole-skill-default.md` — `pageComposition` bullet and Step 7b deleted; `mount` teaching line beside Step 7's emitted map (D6).
- 9 hooks fixture `component-map`/`_component-map.json` files — every `category: "chrome"` entry gains `"mount": "layout"`; `category`/`source` byte-identical (D10a).
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — slot fallbacks replaced by placeholder imports + `<Header/>`/`<MobileNav/>`/`<Footer/>` mounts, `<ActionBar/>`/`<ContactPopup/>` overlays before `</body>` with mount-once teaching comments (D7).
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — one header-comment line naming `mount: "layout"` as the mounted set (D7); `chrome` prop/`SiteChrome` untouched (D9).
- `.claude/skills/dev-build-astro/{kit/README.md,subroutines/phases/whole-skill-default.md,subroutines/phases/page-assembly.md,libraries/typed-nav-rendering.md,subroutines/phases/layouts.md}` — prose readers now teach the layout mount-once rule; stale `slot="nav"` lines removed (D8 + A repair).
- `test/action-check-fixtures/cases/*` (test commit) — 8 rewritten template-anchor cases, `layout-mounted-refused`, `layout-id-collision`.

## Proof results

- C1 refusal: `check c1-layout-refused: 0 .../check-c1-layout-refused-1795482919453-920725.log` on `c39d8ce0` — 61 cases PASS including `layout-mounted-refused` (`home nav layout-mounted comp-header-main design-create-compositions`, exit 1).
- C2 anchors/collision: `check c2-anchor-collision: 0 .../check-c2-anchor-collision-1795482923593-925831.log` on `c39d8ce0` — `template-anchor-pass` resolves `#site-nav` through the `mount` map only (composition carries no `chrome`); `layout-id-collision` reports `id-collision site-nav` per member.
- C1/C2 deliberate break: `check c1-refusal-break: 1 .../check-c1-refusal-break-1795482971304-980952.log` — `mount === 'never'` flip turns `layout-mounted-refused`, `layout-id-collision`, `template-anchor-pass`, `conditional-absent`, `orphan-member`, `unmounted` red; revert confirmed green (`check c1-layout-refused-post-break: 0`, 61 PASS).
- C3/C4 cheap (contracts:verify, skills:scan, sections:scan, mockup-prefix self-test, typecheck): `check c3-cheap: 0 .../check-c3-cheap-1795483009322-1001073.log` on `c39d8ce0`. Model-choice wording of the contract/pattern text is for the reviewing seat to read.
- `akrogon verify` on committed head `c39d8ce0b79c5bb7ac22f1e359d6a5f89270c56d`: **green**.

## Worker outcomes

- U1 `71da3b90` → lane `cdda2fa6` (cherry-pick): all 8 criteria; residue grep held only the two mandated `mount`/`chrome` teaching lines.
- U2 `8c336527` → lane `e963dcd6` (cherry-pick): all 5 criteria; returned one mismatch on `page-assembly.md:376` naming template compositions as chrome source — judged correct and repaired by A (`cc2933ccf8`) together with the stale `slot="nav"` docs (`layouts.md:85`, `typed-nav-rendering.md:97`) the slot deletion made stale, plus Gate 5 item renumber.
- U3 `4f32aba4` → lane `c39d8ce0` (cherry-pick): all 4 criteria; 61-case runner green.

## Known limitations / unverified criteria

- C3's model-choice leg (pattern teaching wording) and C4 (contract line wording) carry no mechanical test by design — the reviewing seat reads them; `c3-cheap` proves the files exist and keep valid markers.
- `Gate 5` numbered list now runs 1–8 sequentially after item 8's deletion (A's follow-up kept it sequential, same as Gate 6).
- No blockers; nothing unverified.

No credentials missing; no paid runs (all checks are local). Wall times: worker waves minutes; `c3-cheap` ~2 min; `akrogon verify` ~2.5 min.

## check.fix round (2026-11-24)

Input: `review-B.md` `Handed to A` — B F1 (EmDash conversion drops layout-mounted overlays) and B F4 (popup contract names the wrong formspark source). A's own F1/F2 and B's F2/F3/F5 were repaired by B before the handoff (commits `ec60406e`, `2f427b9b`, `1d74e86a`, `d7662647`, `af9a47f6`).

Repairs:

- **B F1** — A wrote the regression case first (`af8f0c9b31`: fixture gains `ActionBar.astro` + mount; new test asserts the converted layout keeps `ActionBar` and drops unmounted `ContactPopup`), shown red on the defect head (`check bf1-overlay-red: 1`). Worker repair `cc7847b266` → lane `113d709b2e`: `pattern-emdash-layout.astro` mounts `ActionBar`/`ContactPopup` with the comment clause; `write-profile.ts` strips each overlay whose import the source `BaseLayout` did not carry (the source layout is the contract's realization at conversion time — no component map input exists). Worker evidence: `bf1-overlay-case` 0, `bf1-write-profile-file` 0 (57 tests), `bf1-break` 1 (deliberate inverted-strip break red), `bf1-overlay-post-break` 0.
- **B F4** — A's `eee865c712`: the contract line now names the actual sources — POST action URL from the `form_id` in the `form_key site/quote` provision receipt entry, `_redirect` carries the `form_key`, `form_name` stays caller-supplied display — verified against `forms/formspark` (input table marks `form_name` caller-supplied; receipt resolves `form_id`/`botpoison_public_key`; `?form=` takes `form_key`) and Buffalo's `popupForm` wiring.

Verification on head `113d709b2e`: `check c3-cheap: 0` (`check-c3-cheap-1795484695200-1591414.log`), `akrogon verify` green. C1/C2 inputs unchanged since their green runs (`verify-action-check-fixtures` untouched by this round); the write-profile file is the repair's own proof, run by the worker on identical content (`bf1-write-profile-file` 0).

Note: B's prior review evidence lives in `review-B.md`; the five repair commits B made are part of the lane head.

## check.fix round 2 (2026-11-24, finding F6)

Input: `review-B.md` check.repair round 2 `Handed to A` — F6: the first overlay repair emitted a fixed root-path import and a bare mount; Buffalo's real wiring (`components/overlays/ActionBar.astro` + `phone`/`phoneHref` props) produces a dead import or unbound mount.

Repairs:

- A wrote the strengthened case first (`10e0c227c8`/`b813e06562` after rebase): fixture's ActionBar moved to `components/overlays/` with required props, mount `phone={barPhone} phoneHref={barPhoneHref}`; assertions demand the verbatim import, the prop-bearing mount, the hoisted `const barPhone` line, and no `ContactPopup`. Shown red on the defect head (`check bf6-overlay-red: 1`, `check-bf6-overlay-red-1795485277462-4006189.log`).
- Worker repair `aa113cdcf3` → lane `799a824e25` (after main refresh to `4080c568`): `write-profile.ts` per-overlay carry-or-drop — TypeScript-AST scan of the source frontmatter finds the overlay import (specifier ending `/<Name>.astro`), captures the mount local and first mount element verbatim (props kept), transitively hoists the frontmatter statements binding the mount's free identifiers (deduped, imports after last import, decls before `---`), and drops the overlay with a logged reason when the import, mount or a binding is unresolvable. Evidence: `check bf6-overlay-case: 0`, `check bf6-write-profile-file: 0` (57/57), `check bf6-break: 1` (mount-only-loss break red), `check bf6-overlay-post-break: 0`; `tsc --noEmit -p tsconfig.skills.json` clean.

Verification on rebased head `799a824e` (base `4080c568`): `check c3-cheap: 0` (`check-c3-cheap-1795486450861-2764755.log`); `akrogon verify` green (receipt `check-cheap-1795486493261-2937389.log`). C1/C2 inputs unchanged; the write-profile file runs stand on identical content.

## check.fix round 3 (2026-11-24, findings F7+F8)

Input: `review-B.md` check.repair round 3 `Handed to A` — F7 (inline type specifier on a mount binding drops the overlay `unbound identifier: BarOffice`; Buffalo's `FooterOffice` shape) and F8 (the carry hoists a `src/data` import into the generated layout — the convert contract's `DATA_IMPORT_REMAINS` boundary the fit gate only tolerated because replacement removed it).

Repairs:

- A wrote both strengthened cases first (`8c8f093083`/`9c5175bde6` after rebase): fixture's `barOffice` typed via `import ActionBar, { type BarOffice }` (Buffalo's shape), mount `phone={barOffice.phone}`; second case copies the fixture, makes the office binding flow through `src/data/shared/office.json`, and expects exit 1 + `DATA_IMPORT_REMAINS` + the source layout untouched. Both red on the F6 head (`check bf78-red: 1`, `check-bf78-red-1795487493717-1833039.log` — the F7 path drops the overlay, the F8 path converts exit 0).
- Worker repair `5e9f36f4ab` → lane `ba87e2b45b` (after main refresh to `6c71a5c9`): the binding walk moved to `scripts/lib/overlay-bindings.ts` (`scanLayoutOverlays` → carry/drop per overlay); `freeIdentifiers` skips `ts.isTypeNode` subtrees and `statementBoundNames` excludes `import type` clauses and type-only specifiers (F7); the writer drops a carry whose hoisted import resolves under `src/data` (backstop), and `collectConvertFitFindings` gains `overlayBindingFindings` pushing `DATA_IMPORT_REMAINS` on `src/layouts/BaseLayout.astro` for each carry overlay whose closure reaches `src/data` — the fit-gate refusal (F8). Evidence: `check bf78-overlay-cases: 0` (2/2), `check bf78-write-profile-file: 0` (58/58), `check bf78-gate-break: 1` (gate disabled → exit 0 with the data import written), `check bf78-type-break: 1` (`unbound identifier: BarOffice` drop), `check bf78-post-break: 0`; `tsc --noEmit -p tsconfig.skills.json` clean.

Verification on rebased head `ba87e2b45b` (base `6c71a5c9`): `check c3-cheap: 0` (`check-c3-cheap-1795488460896-438065.log`); `akrogon verify` green on `ba87e2b45b`. C1/C2 inputs unchanged.

## check.fix round 4 (2026-11-24, findings F9+F10)

Input: `review-B.md` check.repair round 4 `Handed to A` — F9 (type specifier on a *different* import — Buffalo's `import Footer, { type FooterOffice }` — leaves `barOffice: FooterOffice` emitted unbound, TS2304 at `astro check`) and F10 (`await import('../data/…')` inside a hoisted binding bypasses the declaration-only specifier scan → dynamic data import survives into the generated layout). B repaired F11 itself (nested-path assertion restored).

Repairs:

- A wrote the strengthened cases first (`260d54b6c9`): fixture now mirrors Buffalo exactly — `Footer.astro` exports `FooterOffice`, the layout imports it on the Footer line and types `barOffice: FooterOffice`; the mount case asserts the emitted `import { type FooterOffice } from '../components/Footer.astro';` specifier clause; new dynamic case wires `barOffice` through `await import('../data/shared/office.json')` and expects exit 1 + `DATA_IMPORT_REMAINS` + untouched layout. Both red on the F7/F8 head (`check bf910-red: 1`, `check-bf910-red-1795489455232-150525.log`).
- Worker repair `80be3be28b` → lane `01f50c2f4d` (base `6c71a5c9`, no main movement): `overlay-bindings.ts` splits value/type binding spaces (`srcTypeBindings`), adds `typeSubtreeUses` (type-position needs resolve and hoist a reduced `import { type X }` clause or a local declaration; `typeof` operands stay value uses; `AMBIENT_NAMES` extended with TS/DOM globals), and `overlayDataImportSpecifier` scans `importLine + mountText + hoistedStatements` via `importSpecifiers` — covering `await import()`; `hoistedStatements` became `{pos, text, isImport, reduced}` for source-less reduced clauses; `write-profile.ts` dedupes hoists by `pos` with verbatim superseding reduced. Evidence: `check bf910-overlay-cases: 0` (3/3), `check bf910-write-profile-file: 0` (59/59 ×2), `check bf910-type-break: 1`, `check bf910-dynamic-break: 1`, `check bf910-post-break: 0`; `tsc` clean.

Verification on head `01f50c2f4d` (base `6c71a5c9`): `check c3-cheap: 0` (`check-c3-cheap-1795492423633-3862466.log`); `akrogon verify` green on `01f50c2f4d`. C1/C2 inputs unchanged.
