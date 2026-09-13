# Review B: annotation-leak-rules

Base: `6ede1eae4652d6fe0bb2b01e897bc7af886b00bf` (AKROGON_BASE)
Reviewed head: `d37bcfed` (feat `2a311aa4` + artifact drop `d37bcfed`; plan commit `dc94e377` dropped from branch per convention)
Debate: `debate: "no"` — no positions/rebuttals expected or present.

## Scope checked

Diff vs base: 7 files — `index.js` (walker), `authoring-lexeme-denylist.json` (new), `markdown-leak-walker.md`, fail/pass fixtures, both `verification-gates.json`. No `AREA.md` files in the diff; area-index check not applicable.

## Verification evidence (rerun by B on reviewed head)

- `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js .../markdown-leak/fail` → exit 1, stderr contains `html-comment-leak` (4 findings) and `authoring-lexeme-leak` (3 findings) alongside existing rules.
- Same command on `.../markdown-leak/pass` → exit 0, `markdown-leak-dist: ok`, with raw `<!-- footer nav -->` present in the fixture.
- `verify-markdown-leak.js --self-test` → exit 0 for both `dev-build-astro` and `dev-create-pitch`.
- `bun run hooks:parity` → 36/36 pass; `bun run contracts:verify` → ok (pre-existing warnings in `test-audit-backlink-portfolio`); `bun run hooks:selftest` → 1507 pass, 0 fail.
- Edge probe `scanHtml` on `<p>say —&gt; emdash arrow</p>` → `html-comment-leak` finding (see F1).

## Findings

### F1 — Fix: typographic closer matches prose em/en-dash arrows

`index.js` `html-comment-leak` pattern `/<!(?:-{2,}|[—–]+)|(?:-{2,}|[—–]+)>/g`: the second alternative `(?:-{2,}|[—–]+)>` matches any em/en-dash followed by `>` in visible text. Reproduced: `scanHtml` on `say —&gt; emdash arrow` reports `html-comment-leak`. `—>` is a legitimate typographic arrow in real prose (unlike ASCII `-->`, which is rare in copy), so the gate fails clean consumer pages — a wrong-behavior defect against done-criterion 1's intent (flag comment markers, not typography). The observed production corruption always carried the `<!—` opener, so the closer does not need to fire standalone for the typographic form.

Suggested repair (smallest): keep ASCII `<!--`/`-->` standalone, but require the `<!` opener for the typographic form — e.g. `/<!-{2,}|-{2,}>|<![—–][\s\S]*?[—–]>/g` — and add a `—>` arrow line to the pass fixture as regression coverage. Equivalent tightenings are acceptable; the criterion is that `—>` in prose no longer trips the rule while `<!— … —>` still does.

### N1 — Nit: lexeme rules also scan writer-content attributes

`authoring-lexeme-leak` runs on `alt`/`title`/`aria-label` values (probe: `alt="placeholder image"` → `authoring-lexeme-leak:alt`). The brief said "applied at the text-stripping step"; the implementation applies it at the shared `collectPatternFindings` pass, which covers attributes too. This is arguably desirable (an authoring word in an attribute is still a leak) and consistent with every other rule; recorded as a Nit only because it is broader than the brief's literal wording.

### N2 — Nit: double-escaped entities not caught

`&amp;lt;!--` decodes once to `&lt;!--` and is not flagged. Single-pass `decodeEntities` is the existing contract; the observed leaks were single-escaped. Accepted limitation, no change requested.

## Verdict

`fix` — F1 is a reproducible false positive on legitimate prose.
