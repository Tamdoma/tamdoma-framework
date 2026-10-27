# Brief U3 — blueprint checkpoint text (gallery-restyle-route leaf, wave 1)

## 1. Goal

Implement plan decision D8: one new sentence in each of the four `lens-client-review` checkpoint contracts naming `route: restyle` as a same-phase dispatch legal while the gate is pending.

## 2. Numbered acceptance criteria

1. Each of these files' `**Checkpoint contract:**` paragraph (the one inside the `lens-client-review` phase section that already names `route: pull`) gains wording covering: when the operator relays a presentation restyle, the orchestrator dispatches `dev-lens-connector` to `lens-client-review` with `route: restyle` on the handoff — a same-phase dispatch, legal while this gate is pending — which repaints the active round's gallery in place and reports the recorded review link.

Files:
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

2. Phase frontmatter `route:` stays `default` everywhere — restyle rides `handoff.route` overrides, exactly like `pull`.
3. `contracts:verify` and `skills:scan` stay green after the edit.

## 3. Read-first

- `plan.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lens-gallery-restyle/gallery-restyle-route/plan.md` — D8.
- The four blueprint files — find the `**Checkpoint contract:**` paragraph inside the lens-client-review section (ecommerce line ~866; grep `route: pull` in each file to locate the exact paragraph; local-business has a second `route: pull` mention at ~1202 for `site-client-review` — do NOT edit that one).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: the four blueprint files above. One added sentence each, inside the existing checkpoint contract paragraph (or immediately after it — match surrounding flow). No prerequisites; disjoint from U1/U2. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit the `site-client-review` fix-loop paragraph in `local-business-website.md` — different subject (built-site review, no gallery).
- Do not touch phase frontmatter, Phase Contracts tables, or any other blueprint sections.
- Do not add the restyle mention to `backlink-portfolio-audit.md` or other blueprints — out of scope; the criterion names exactly these four.
- Prose mismatch (a paragraph that doesn't carry the pull/same-phase wording described) → return a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Grep each file for its lens-client-review checkpoint contract paragraph.
2. Add the sentence to each, consistent with the existing `route: pull` wording.
3. Run the contract checks.

Advisory size: 4 files, under 12 turns.

## 7. Commands

- `bun .claude/workflow/scripts/contracts-verify.ts`
- `bun .claude/hooks/scripts/scan-skill-shape.ts`

Keep output you cite through `akrogon run-check --name <label> -- <cmd>`; `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

Both contract checks exit 0 on your worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
