# Sub-brief 2: record design plan inputs at save, admit saved designs only while they hold, compute the preview's design redo line (unit U2)

## 1. Goal

Decisions D7, D8, D9 of `plan.md` (same folder — read it first). A saved site-design package is admitted as finished by `design-prep` only while the plan inputs it was designed under still hold (site name + page list). The save gate writes that record; the preview's `homepage design redo:` line computes which sites redo and why. Done-criterion 6.

## 2. Numbered acceptance criteria

1. `check-site-design.ts` writes `<site>/05-design-system/site-design/plan-inputs.json` on every accepted pass (both its per-site and `--network` flows): `{ _schema_version: '1.0.0', site_name: <persona.json business_name or null>, page_paths: <sorted sitemap pages[].url_path> }`.
2. `design-prep.ts` emits a fresh design unit (`repair = null`, revision `prev+1`) for a packaged affected site whose recorded `plan-inputs.json` differs from the current inputs, or is absent/unreadable. Unparseable current sitemap counts as differ. Matching record → no unit, today as before.
3. `planPreviewReport`'s `homepage design redo:` line is computed per affected site: `homepage design redo: <site_id> (<reasons>)` rows — reasons `no saved design`, `plan inputs changed`, `operator request` — or `homepage design redo: none`. Same computation the admission check uses.
4. Committed tests define the contract (never edit): `design-prep.test.ts` `walk c6` arms, `package-output-signatures.test.ts` `walk c6` record test, `network-plan.test.ts` `walk c6` chain arm (run by A; if your preview/admission output can't satisfy it, return a mismatch).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/site-design.ts` — `SITE_PACKAGE_DIR`, `hasSitePackage(siteRoot)` (~L203), manifest helpers. Put the shared record type + compare here.
- `.claude/skills/_shared/scripts/check-site-design.ts` — the save gate; find where a site pass exits 0 in both flows.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the admission loop (~L540-700): `readPackage` (L517), request consumption, the `repair === 'not-repair'` → `continue` tail (~L671).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planPreviewReport` (~L784-966): per-site loop has `staged` (StagedFile bytes for the proposed tree) and `recordedPages`; persona bytes stage under `stageDir/<siteId>/`; static line at ~L915.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` `walk c6` describe + `planInputs`/`personaName` fixture options; `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts` last describe; `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` `walk c6` (reads `homepage design redo:` line, expects `site-1`).

## 4. Change list and needed interfaces

Shared record (new, in `_shared/libraries/site-design.ts`):
```ts
export interface DesignPlanInputs { site_name: string | null; page_paths: string[] }
export function designPlanInputsDoc(personaBytes: Buffer | null, sitemapBytes: Buffer | null): DesignPlanInputs | null
  // loose reads: persona business_name (null ok), sitemap pages[].url_path sorted; null on missing/unparseable sitemap
export function designPlanInputs(siteRoot: string): DesignPlanInputs | null  // reads 01-persona/persona.json + 03-ia/sitemap.json
export function readDesignPlanInputsRecord(siteRoot: string): DesignPlanInputs | null // SITE_PACKAGE_DIR/plan-inputs.json, loose
export function planInputsDiffer(recorded: DesignPlanInputs | null, current: DesignPlanInputs | null): boolean
  // recorded null → true; current null → true; else field compare
export const DESIGN_PLAN_INPUTS_FILE = 'plan-inputs.json'
```

- `check-site-design.ts`: where a site's package passes (exit 0 path, both flows), write `join(siteRoot, SITE_PACKAGE_DIR, DESIGN_PLAN_INPUTS_FILE)` with `{ _schema_version: '1.0.0', ...designPlanInputs(siteRoot) }`.
- `design-prep.ts` admission loop: after the request arms, before the `repair === 'not-repair'` drop — when `pkg !== null` and `planInputsDiffer(readDesignPlanInputsRecord(siteRoot), designPlanInputs(siteRoot))`, set `repair = null` (fresh create; falls into the existing display-copy gate when home-display is absent).
- `network-plan.ts` `planPreviewReport`: replace the static `'homepage design redo: missing homepages, or sites with an operator request'` line. Per affected site compute reasons against the proposed tree: `no saved design` (no manifest under `artifactRoot/<site>/05-design-system/site-design/`), `plan inputs changed` (`planInputsDiffer(readDesignPlanInputsRecord(siteRoot), <proposed inputs>)`), `operator request` (`operator_named_sites` in `<artifactRoot>/00-network/homepage-design-request.json`, loose read). Proposed inputs = `designPlanInputsDoc` over the staged persona bytes (`stageDir/<siteId>/01-persona/persona.json`, falling back to staged StagedFile bytes) and the staged `03-ia/sitemap.json` StagedFile bytes; where a site has no staged file, read the recorded one. Line shape: `homepage design redo: none` or `homepage design redo: <site> (<reason1>, <reason2>)` lines.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` file header comment: add the `plan-inputs.json` record path where the package contract is described (~L18).
- `.claude/skills/arch-plan-satellite-network/SKILL.md`: check whether it spells the old static `homepage design redo:` line; update only if stale.

Owned paths: `site-design.ts`, `check-site-design.ts`, `design-prep.ts`, `design-prep.ts` header, `network-plan.ts` (preview section only), `arch-plan-satellite-network/SKILL.md` (conditional). No prerequisites from other units. U3's `walk c6` chain test consumes your preview line + admission.

## 5. Do-not, reasons and exceptions

- Do not edit any test — the committed tests are the contract; a wrong one is a mismatch with evidence.
- Do not change the manifest schema or what the design worker writes — the record is a sidecar written by the save gate, not by the model.
- Do not add a second checker — extend the existing admission compare only.
- Do not rename or widen other preview lines; the criterion's site lists come from `pages:`/`content redo:` which already work.
- Restated: a scope or interface conflict returns as a mismatch; the exception is a revised brief from A.

## 6. Ordered steps

Advisory: 4-5 files, under 20 turns.

1. `site-design.ts`: the five exports above.
2. `check-site-design.ts`: write the record on accept.
3. `design-prep.ts`: admission arm + header comment.
4. `network-plan.ts`: computed `homepage design redo:` lines.
5. `SKILL.md` staleness check.
6. Run the commands below; everything must be green.

## 7. Commands

```sh
bun install --frozen-lockfile --backend=copyfile   # once, if node_modules missing
akrogon run-check --name u2-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
akrogon run-check --name u2-record -- bun test ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts
akrogon run-check --name u2-planner-regression -- bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'replan c'
```

## 8. Done-when, evidence and report

All three runs green on your commit: the two `walk c6` suites pass and no `replan c<n>` regresses. One commit for the whole unit. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
