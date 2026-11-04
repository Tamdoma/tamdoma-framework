# review-A: directions-variety-axes

Base `77206757568c`, reviewed head `edaf878509` (5 commits). Judged against plan D1–D7, brief criteria 1–4, report and live surfaces.

## Verification evidence

- `check directions-axes-green: 0` (all 5 axis cases: 10×separate refused, 7/10 static refused, missing/other refused, 5/5+6/4 accepted, 2-site exempt).
- `check prep-axes-green: 0` (create spec + repair spec carry both fields; field-less file → plan repair naming each site; repaired file flows to specs).
- `check instructions-axes-green: 0` (spread-rule verbatim, `SITE_PACKAGE_PINNING` in published block, new spec keys pass).
- `check pinning-green: 0` (sticky-no-rule refused, sticky-with-rule passes incl. `body > header` and `.site-topbar`, static-with-rule refused, absent spec stands down, `pinned` refused, committed packages green under seeded `static` specs).
- `check spine-green: 0` (widened directions fixture passes the real gate).
- `akrogon verify` on `edaf878509` → `verify leaf ...edaf878509: green` (setup + cheap).

## Findings

### Fixes

None.

### Nits

- **N1 — comment placement.** In `check-site-design.ts` the D5 comment block sits between the contact-template comment and its `const contactPage` code, so the contact comment reads as describing the spec read. Style-only; no behavioral consequence. Deferred: any change requires a commit and no seat commits during check.review. Evidence to promote: none — it is cosmetic; B may take it as a one-line Fix if judged worth it.
- **N2 — selector-parse catch.** `checkPackagePinning` wraps `querySelectorAll` in try/catch to treat unparseable selectors as non-matches. Realistic source would be a designer writing a selector node-html-parser cannot parse (e.g. `:is()`); that same rule could still pin the header in a real browser, so a sticky spec could pass falsely or a static spec fail falsely. No committed package or live spec exercises this today, and the false direction requires a handcrafted input — Nit per the source bar. Evidence to promote: a real generated package whose header rule uses a selector the parser rejects.
- **N3 — `*`-selector static refusal.** A `* { position: fixed }` rule matches the header and refuses a `static` spec even though a universal rule is arguable as "pinning the header". No live package carries such a rule; judgment call with no reachable source today.
- **N4 — lockup never machine-checked.** Declared, propagated, but nothing in the package verifies it (no deterministic read of logo artwork). Recorded as the plan's open limit in report.md; no criterion names a lockup check. Nit, not Fix.

## Doc/index checks

- `.claude/skills/AREA.md` (changed): all `.claude/...` paths it names exist (`site-design.ts`, `check-site-design.ts` verified; the `00-network/homepage-design-specs/<site>.yaml` path is a runtime path like its sibling `03-ia/sitemap.json` mention — same established convention).
- Changed behavior doc pages opened: `network-plan.md` (schema + verbatim rule 6), `site-design.md` (spec-fields list + verbatim block), `site-design-repair.md` (verbatim block), `.claude/skills/AREA.md` line. `design-satellite-homepage/SKILL.md` does not enumerate spec fields — no staleness. `check-homepage-directions.ts` CLI gated by `import.meta.main` — import into `check-design-instructions.ts` is safe.
- One deviation recorded in report.md: a spec carrying a `pinning` value other than sticky/static is *refused* (design D5 "any other value"), not stood down. Implemented correctly; the planned test caught the initial stand-down reading.

## Verdict

`ready`
