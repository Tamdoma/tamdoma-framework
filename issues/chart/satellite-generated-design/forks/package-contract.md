# Package contract

## Question

Q4. Confirm the agreed shape of the per-site design package and the renderer's role.

### Carries

- K2, K3, K6, K10, K11, K13, K14, K16 from map-merged.md, corrected by the rebuttals.

## Findings (agreed after rebuttals)

- K2: the model writes chrome and page templates with bindings. The renderer keeps head, schema, canonical, binding expansion, assets and safety checks. (A,B,C)
- K3: the session draws the logo and the mark, and the favicon is derived from the mark. The catalogs are retired. (A,B,C)
- K6: one shared validator runs at save and at build, and the save check renders real pages. (A,B,C)
- K10: one automatic repair per design cycle, and ordinary revision increments cannot reset it (`design-prep.ts:403,416`). Then the site is blocked to the operator. (B; C changed to one, A accepts the cycle wording)
- K11: fonts come only from the design, `@font-face` carries weight and style, and preload follows the measured first-screen use. (A,B,C)
- K13: the model writes no script. The renderer keeps its trusted menu behaviour for Escape, focus return and focus-out (`render-page.ts:196-221`, `phone-chrome.test.ts:223,236`), and the menu layout is free. (B; C and A changed)
- K14: hub children bind title and URL plus any verified summary, image and date. Absent facts stay absent. Headings that print template part names fail. (B,C)
- K16: declare the package files as outputs, with `manifest.json` as the unit path. Delete the catch-all in `fileBytes` and the bypass in `closeDesignPhase` / `record-homepage-chain.ts:791`. (B; C and A changed)

## Taken

Operator, 2026-10-26: "1a"

All eight agreed findings above are binding as written.

## Proofs

- P1 font fetch (2026-10-26, unpaid, read-only). Command: `bun .claude/skills/design-satellite-homepage/scripts/fetch-font.ts hanken-grotesk body "Arial, sans-serif" <scratchpad>/fontprobe`. Identity: anonymous public reads from `api.fontsource.org/v1/fonts/` and `cdn.jsdelivr.net/npm/@fontsource/`. Bun 1.4.4. Observed: exit 0, Fontsource 5.3.0, OFL-1.1, 18 woff2 files named `<family>-latin-<weight>-<normal|italic>.woff2` plus LICENSE. Weight and style can be decoded from the file name for K11 (#410). Cleanup: the scratch folder was deleted and its absence was checked. Limits: proves one family's naming and the endpoints. It does not prove that every family follows the same naming or that variable-font files exist.
