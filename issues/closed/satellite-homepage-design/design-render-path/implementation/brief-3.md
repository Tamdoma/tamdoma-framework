# Brief 3 — design-render-path U3: rendered-review profile expectation from saved design

## 1. Goal

Make `verify-rendered-review.ts` derive the designed-homepage `design_profile` expectation from the site's saved design so the committed test passes. Plan decision D14, criterion 7.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/test-audit-satellite-network/test/design-review-profile.test.ts` exits 0.
2. `bun run test:audit-satellite-network` exits 0 (no regression — historical sites keep current checks).

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/test/design-review-profile.test.ts` — the pinned contract.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:269-360` — `measuredProfileFailures` + `requireProfileMeasured` (:300-360, called :715).
- `.claude/skills/_shared/libraries/homepage-design.ts` — wave-1 module: `hasHomepageDesign`, `parseHomepageDesignManifest` (read manifest at `05-design-system/homepage-design/manifest.json`).
- `.claude/skills/dev-render-satellite/templates/styles.ts:48` — `fontStack`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`; its skill docs if they describe the profile check (one line for the designed-homepage rule).

Add and export:

```ts
export function expectedDesignProfile(
  siteRoot: string,
  urlPath: string,
  profile: { fonts: { heading: { family: string }; body: { family: string } }; spacingRem: { md: number }; radiusRem: number },
): { heading_family: string; body_family: string; spacing: string; radius: string }
```

Semantics:

- `urlPath === "/"` AND `hasHomepageDesign(siteRoot)`: `heading_family` = `fontStack(<family of the manifest font with role "heading">)`; `body_family` same for `role "body"`. A role the design declares no font for falls back to the profile stack. `spacing`/`radius` = `profile.spacingRem.md + "rem"` / `profile.radiusRem + "rem"` (site stylesheet still emits `--profile-*` on the homepage; plan D14/D17).
- Any other page, or no design: the current profile expectation, unchanged.
- `requireProfileMeasured` calls `expectedDesignProfile(siteRoot, page.url_path, profile)` per captured page instead of the single `expected` constant — the rest of the loop (missing-block recapture, `RENDERED_PROFILE_DEFECT` field naming) stays byte-for-byte.

Docs: one line where the skill documents the profile check that designed homepages take expectations from the saved design.

## 5. Do-not

- Do not edit the test file — wrong test is a mismatch back to A.
- Do not change `measuredProfileFailures`, capture manifests, or measurement code — expectations only.
- Do not weaken historical-site checks: no design dir → identical behavior to today.
- Mismatch instead of interface changes; exception: a revised brief from A.
- Restated: expectations-only change, tests stay.

## 6. Ordered steps

1. Add `expectedDesignProfile` + wire it into `requireProfileMeasured` (criteria 1).
2. Run unit test, iterate green.
3. Run `test:audit-satellite-network` (criteria 2).
4. Doc line.
5. Commit `feat(design-render-path):`.

Size: 1 file + doc; under 15 turns.

## 7. Commands

- `akrogon run-check --name 'u3-profile' -- bun test ./.claude/skills/test-audit-satellite-network/test/design-review-profile.test.ts`
- `akrogon run-check --name 'u3-audit' -- bun run test:audit-satellite-network`

Run `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` first if needed.

## 8. Done-when, evidence and report

Green check lines, commit id, report lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
