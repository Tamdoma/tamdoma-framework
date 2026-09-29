# Brief U3: copy instructions in three docs

## 1. Goal

Implement plan D10, D12: copy instructions for the helper in `kit/README.md`, `subroutines/phases/whole-skill-default.md`, and `kit/quickref.md`. Covers AC4.

## 2. Numbered acceptance criteria

1. `kit/README.md` gains a `page-url.ts` section mirroring the `site-url.cjs` copy wording: byte-unchanged copy to `./src/scripts/page-url.ts`.
2. `whole-skill-default.md` Phase 2 Setup copies the helper byte-unchanged to `[output_path]/src/scripts/page-url.ts`, and Phase 8 Layouts states the generated BaseLayout imports `../scripts/page-url` with `canonicalUrl` defaulted from `pageUrl`.
3. `kit/quickref.md` gains one copy bullet for `page-url.ts` beside the existing asset-URL rule.
4. Section-7 commands exit 0.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/README.md` (the `site-url.cjs` section to mirror, near :50-60).
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (Phase 2 Setup near the templates paragraph, Phase 8 Layouts near the `**Load:**` line).
- `.claude/skills/dev-build-astro/kit/quickref.md` (the `### JavaScript Asset URLs` section).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (shortest working diff; mirror existing wording, do not invent a new doc pattern).
- Open the plan's read-first list only on a gap in this list.

## 4. Change list and needed interfaces

Chunks that must land first: none. Text-only, independent of U1/U2.
Paths this unit owns:
- `.claude/skills/dev-build-astro/kit/README.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/kit/quickref.md`
Shared test resource: none. Consumed output: none (kit file name `pattern-page-url.ts` and consumer path `src/scripts/page-url.ts` are fixed by D1/D10 and copied here).

Binding insertions:
- README: new `### page-url.ts` section right after the `site-url.cjs` section: Purpose one line (shared canonical/og:url/twitter:url derivation via `pageUrl`); Usage: copy `pattern-page-url.ts` byte-unchanged to `./src/scripts/page-url.ts`, do not adapt it; When to use: Setup phase, once per project.
- whole-skill-default.md: in Phase 2 Setup extend the "Use templates" copy sentence with `Copy ../../kit/pattern-page-url.ts byte-unchanged to [output_path]/src/scripts/page-url.ts.`; in Phase 8 Layouts after the `**Load:** ../../kit/pattern-layout-template.astro` line add one sentence that the generated BaseLayout imports `../scripts/page-url` and defaults `canonicalUrl` from `pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)`.
- quickref.md: under `### JavaScript Asset URLs` add one bullet: copy `kit/pattern-page-url.ts` to `src/scripts/page-url.ts` byte-unchanged; layouts derive canonical, og:url, and twitter:url from `pageUrl` only.

## 5. Do-not, reasons and exceptions

- Do not touch code, emitters, the runner, or verifiers: U1, U2, U4, and sibling canonical-gates own them. Exception: a revised brief from B.
- Do not rewrite surrounding prose or restyle sections: additive-only keeps the diff reviewable and avoids stale-claim drift. Exception: a revised brief from B.
- Do not touch `libraries/seo-structured-data.md`: U2 owns its example and prose sentence. Exception: a revised brief from B.

Restated: stay in your three doc paths because others own everything else (revised brief excepted); additive-only wording unless B revises; the SEO library belongs to U2.

## 6. Ordered steps

1. README (AC1): insert the section; grep for `page-url` to confirm one section.
2. whole-skill-default.md (AC2): add the Setup copy sentence and the Layouts import sentence; grep for `pattern-page-url` to confirm two hits.
3. quickref.md (AC3): add the bullet; grep to confirm.
4. `bun install` at the worktree root if needed, then section-7 commands (AC4).

Advisory size: 3 files, under 12 turns; past that, return a mismatch with evidence, not more turns.

## 7. Commands

From the worktree root:

```
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted grep output and section-7 output. No end-to-end artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
