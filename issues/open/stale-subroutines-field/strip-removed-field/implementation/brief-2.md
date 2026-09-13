# Sub-brief 2: markdown strip of the removed field

## 1. Goal

Remove every `handoff.subroutines` reference and every `inputs.subroutines` declaration from `.claude/skills/` markdown, re-keying dispatch prose on the resolved route. Plan decisions D1, D2, D5, D7.

## 2. Acceptance criteria

1. `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` prints nothing.
2. `grep -rn -B1 'key: subroutines' .claude/skills --include='*.md'` prints nothing.
3. `test-verify` (non-empty `default` route), `test-audit-journey-strategy` (`default: []`), and `test-audit-technical-seo` (named routes) each keep both dispatch branches — exact ordered execution on a resolved route with entries, delegated local planning on a resolved route with no entries — keyed on the resolved route, never on a handoff field.
4. `bun run skills:scan` exits 0 with zero regressions.

## 3. Read-first

- `.claude/workflow/skill-shape-contract.md` — mode-independent dispatch (`:84-92`), direct-mode preservation (`:107-110`), local planning bounds (`:113-127`)
- `.claude/skills/_shared/common-boilerplate.md` — canonical dispatch wording (`:78-91`); mirror it
- `.claude/skills/_template/SKILL.md` — template dispatch blocks (`:171,175`)
- `.claude/skills/test-verify/SKILL.md` — input entry (`:29`), dispatch paragraph (`:102`), stale branch (`:120`), execution contract (`:203,205`)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

Two mechanical passes over `.claude/skills/` markdown:

Pass A — manifest strip: delete the whole `- key: subroutines` entry (key + `type:` + `description:` lines) under `inputs` in these 29 files:

```
admin-bootstrap-operator-ds/SKILL.md        arch-create-analytics-config/SKILL.md
arch-create-wireframe/SKILL.md              arch-design-landing-wireframe/SKILL.md
design-bootstrap-image-slots/SKILL.md       design-create-components/SKILL.md
design-create-compositions/SKILL.md         design-create-design-system/SKILL.md
design-create-mockup/SKILL.md               design-pick-from-pool/SKILL.md
dev-anonymize-dom/SKILL.md                  dev-build-redirects/SKILL.md
dev-cf-domain-purchase/SKILL.md             dev-cf-pages-deploy/SKILL.md
dev-cf-workers-deploy/SKILL.md              dev-create-pitch/SKILL.md
dev-index-urls/SKILL.md                     dev-lens-connector/SKILL.md
meta-create-extension/SKILL.md              meta-create-skill/SKILL.md
meta-create-skill/kit/partitioned-skill-template.md
meta-update-skill-subroutines/SKILL.md      test-audit-backlink-portfolio/SKILL.md
test-audit-deliverable/SKILL.md             test-audit-journey-strategy/SKILL.md
test-audit-technical-seo/SKILL.md           test-verify/SKILL.md
write-content/SKILL.md                      write-draft-landing-copy/SKILL.md
```

Pass B — prose rewrite: in the 47 files from `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` (the 29 above plus `_shared/subroutines/loading/kit-quickref.md`, `_template/SKILL.md`, `admin-satellite-network-decommission`, `arch-create-analytics-config/subroutines/prep/load-handoff.md`, `arch-create-ia`, `arch-define-entity`, `cast-draft-changelog`, `cast-satellite-status-report`, `design-bootstrap-image-slots/kit/quickref.md`, `dev-cf-workers-setup`, `meta-create-skill/kit/orchestration.md`, `meta-create-skill/subroutines/phases/whole-skill-default.md`, `test-audit-satellite-network`, `test-content-quality`, `write-network-link-plan`, `write-satellite-content`, `write-satellite-publish-cadence`), rewrite each `handoff.subroutines` mention to resolved-route wording:

- "when `handoff.subroutines` is non-empty / present and non-empty" → "when the resolved route carries entries"
- "when `handoff.subroutines` is omitted or empty" → "when the resolved route carries no entries"
- "extract `handoff.subroutines`" / input bullets describing it → drop the bullet or name the resolved route as the selector
- Keep the surrounding sentence structure; change only what the field removal requires. Where a doc already says "the handoff carries no `subroutines` field" (e.g. `common-boilerplate.md:91`), leave it — that statement is true.

Preserve exactly: `context_loading.targets.subroutines`, `targets.full`, `targets.subroutines[...]` keys, `routes:` maps and their entry lists, `subroutines/` folder paths, `Route: local-plan:` log lines, and the `subroutines` catalog tables. `kit-quickref.md:56` keeps `targets.full`/`targets.subroutines` — only the `handoff.subroutines` phrase becomes "the resolved route carries entries".

`test-verify/SKILL.md` is the single owner of its `:120` stale branch: "If `handoff.subroutines` is omitted or empty, local-plan…" becomes "If the resolved route carries no entries, local-plan from the objective and resolved inputs before choosing an advertised verification route." Its `:102` and `:203,205` blocks get the same re-keying.

## 5. Do-not, reasons and exceptions

- Do not touch executable files under `.claude/skills/` (`scripts/`, `*.ts`, `*.mjs`) — `pairing.ts` and `run-bootstrap.mjs` are a recorded chart follow-up.
- Do not touch `scan-skill-shape.ts`, its test, or any hook file — sibling leaf owns the scanner rule; sub-brief 1 owns the validator.
- Do not remove `context_loading.targets.subroutines`, `targets.full`, `routes:` entries, or `subroutines/` paths — live contract keys.
- Do not delete either dispatch branch or collapse them into one — both are contract-required (`skill-shape-contract.md:88-92`).
- Do not reword unrelated prose — minimal diffs only.
- Do not write under `issues/` in the worktree.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

Reasons restated: executable consumers and the scanner are out of leaf scope; live keys must survive; both branches are contract-required; minimal diffs keep review possible. Exception: a revised brief from B.

## 6. Ordered steps

1. Pass A: strip the 29 `- key: subroutines` entries. Verify criterion 2.
2. Pass B: rewrite `handoff.subroutines` prose file by file. Verify criterion 1 after each batch.
3. Re-read the rewritten dispatch/local-planning blocks in `test-verify`, `test-audit-journey-strategy`, `test-audit-technical-seo` and confirm both branches keyed on the resolved route (criterion 3). Quote them in the report.
4. Run `bun run skills:scan` (criterion 4) and the `test_changed` command from section 7; paste output.

Advisory size: ~50 files, under 200 turns. Most edits are one to six lines each; batch greps between passes, not per file.

## 7. Commands

`AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then:
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Targeted: `bun run skills:scan`; the two greps in criteria 1-2.

## 8. Done-when, evidence and report

Criteria 1-4 verified with pasted output; report quotes the three representative rewritten blocks verbatim.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
