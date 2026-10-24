# brief-1: planted look-alike instantiation library

Worktree: /home/ivan/.akrogon/worktrees/framework/homepage-chain-recording-u1
Leaf branch base: homepage-chain-recording @ 77c567b4f

## 1. Goal

Plan D6/U1: the shared planted-look-alike rule. One library `lib/homepage-lookalike.ts` plus the committed `planted/` input spec. A second unit (brief-2) lands the seed beside it; you do not touch `seed/`.

## 2. Numbered acceptance criteria

1. `instantiatePlantedLookalike({srcDesignDir, dstDesignDir, paletteOverride, revision})` copies `home.html`, `home.css`, `fonts/` and `licence*` files byte-identical into `dstDesignDir`, writes a `manifest.json` from the source manifest with `palette` replaced by `paletteOverride`, `revision` set to the argument, `repairs_used: 0`, `acceptance: null`; returns `{ written: string[] }` (relative paths).
2. It throws when `paletteOverride` equals the source manifest's palette (shallow equality on values), when `srcDesignDir` lacks `home.html`/`home.css`/`manifest.json`, or when `dstDesignDir` already contains a `manifest.json`.
3. `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` (already committed, red at base) passes unchanged. You write and edit no test; a wrong test returns a mismatch.
4. `fixture-network/homepage-chain/planted/PLANTED.md` records the rule in prose: inputs (source design dir, palette override, target site facts precondition), the verbatim-copy set, the manifest rewrite, and the precondition that site-2's home body carries the same copy-group ids as site-1's. Include `planted/palette.json` — a palette shaped like a `HomepageDesignManifest.palette` (object of token-name → colour value) chosen to read distinct from a typical generated palette (e.g. `{ink:"#1b2a52", paper:"#f5efe3", accent:"#8a4b1f"}`; exact values are the author's, the distinctness rule governs).

## 3. Read-first list

- `.claude/skills/_shared/libraries/homepage-design.ts` — `HomepageDesignManifest` interface, `parseHomepageDesignManifest`.
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — `BINDING_RULE`, `verifyDesignFonts` (the sha256 entries the manifest must carry).
- `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` — the committed test (do not edit).
- `.claude/workflow/scripts/record-satellite-write-stage.ts` — script style (header comment, fail() helper).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns:
- `.claude/workflow/scripts/lib/homepage-lookalike.ts` (new)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/planted/PLANTED.md`, `palette.json` (new)

Consumed later by brief-3 (command) and brief-5 (spine). Signature locked by the committed test:

```ts
export function instantiatePlantedLookalike(input: {
  srcDesignDir: string; dstDesignDir: string;
  paletteOverride: Record<string, unknown>; revision: number;
}): { written: string[] };
```

## 5. Do-not, reasons and exceptions

- Do not edit the committed test files — planned tests are A's; wrong expectations return a mismatch with evidence.
- Do not add a schema or a second copy of the manifest type — import from `_shared/libraries/homepage-design.ts`.
- Do not make the palette "derived" from the source; the committed override is the deliberate distinctness, derivation would couple them.
- Do not write under `seed/` — that tree is brief-2's.

## 6. Ordered steps

1. Read the test and `homepage-design.ts` manifest type; write `lib/homepage-lookalike.ts` (file copy + manifest transform; ~80 lines).
2. Run the test below; green.
3. Write `planted/PLANTED.md` and `planted/palette.json`.

Advisory: 2 source files + 2 fixture files, under 20 turns.

## 7. Commands

- `bun test ./.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts`
- `bun run hooks:typecheck` (if the repo script exists; else `bunx tsc -p tsconfig.hooks.json --noEmit` is NOT required — skip typecheck if the script is absent)

Keep output via `akrogon run-check --name lookalike -- <cmd>` and cite the printed `check lookalike: <exit> <path>` line.

## 8. Done-when, evidence and report

Test green; planted inputs committed. Commit on this worktree's detached HEAD with message `feat(homepage-chain-recording): planted look-alike instantiation rule`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
