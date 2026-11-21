# Brief 2: U2 docs (network-about-titles)

## 1. Goal

Agent docs route the new `discovery/about-titles` step and describe the new title freeze, verdict and persona input. Plan decision D14 plus the "Doc checklist (U2)" in `/home/ivan/Work/infra/tamdoma/framework/issues/open/network-about-titles/network-about-titles/plan.md` (binding; read D1-D8 and D14 for the behavior the docs describe).

## 2. Acceptance criteria

1. `arch-discover-providers/SKILL.md` `routes.default` and `routes.finalize` list `discovery/about-titles` immediately before `discovery/topic-ownership`; the subroutine catalog has its row; the step-2 exit-4 text, the description's outputs, the artifacts list and checklist line `:164` name the title verdict (`MISSING about-titles.json <site>`, `INVALID about-titles.json <detail>`) resuming at `discovery/about-titles`, after which the preflight reruns and is obeyed (so `finalize/dilutor-fit` and `finalize/topic-facts` follow).
2. New `subroutines/discovery/about-titles.md` (Purpose, Procedure, Script checks, Output, same style as `topic-ownership.md`):
   - Purpose: write one About title per site that draws fresh in this plan; wording is the model's own choice, grounded in that site's config (working_title, persona_angle, target_keywords, site_type, target city, client industry). Titles never copy a catalog or another network's title.
   - Procedure: (1) run `bun scripts/build-pools.ts --check --pages plan --network-config <network_config_path> --output-dir <output_path>`; the `MISSING about-titles.json <site>` lines name the sites to title; an `INVALID about-titles.json <detail>` line names the title to replace. (2) Write `<output_path>/about-titles-research.json` as `{ "titles": { "<site_id>": "<title>" } }` (schema `schemas/about-titles.schema.json`); an existing research file is a resume: keep its entries and add titles only for sites the check still names. (3) Run the freeze `bun scripts/build-pools.ts --about-titles <output_path>/about-titles-research.json --network-config <network_config_path> --output-dir <output_path>`; it prints `keep`/`append about-titles.json <site>` and `wrote <path>`. (4) Rerun the check; no title verdict may remain. On initial discovery (pools not yet frozen) this step runs from `discovery/topic-ownership` after its step 1 stock freeze; on a planned or live network it runs directly on the exit-4 title verdict.
   - Script checks: function only — schema, keys are config sites, a title for each fresh site, not empty, not a formula (About, About Us, Our Story, About <name>), normalized distinct from every other title in the file and from the persona titles of sites that do not draw fresh (unaffected peers, kept deployed personas); frozen titles carry over byte-identical and are never replaced. No script judges wording.
   - Halts: `HALT: ABOUT_TITLES_INVALID: ...` (names site and holder), `HALT: ABOUT_TITLES_SCOPE_UNCERTIFIED: <missing inputs>`; surface verbatim, replace only the named title.
3. `subroutines/discovery/topic-ownership.md` step 1 ends: after the stock freeze, run `discovery/about-titles` to completion, then step 2.
4. `subroutines/finalize/build-pools-file.md`: the exit-4 list gains the title verdict (resumes at `discovery/about-titles`, reported before the eligibility, facts and ownership verdicts); the exit-1 list gains `ABOUT_TITLES_INVALID` and `ABOUT_TITLES_SCOPE_UNCERTIFIED`; the freeze command appears with: its own mode, no draw gate, allowed on recorded live networks, carry-over; the owned build's draw gate needs the frozen titles.
5. `arch-discover-providers/kit/quickref.md`: preflight line `:16` and Topic ownership lines `:20-27` carry the same routing and verdict.
6. `arch-define-entity/SKILL.md` and `arch-define-entity/kit/quickref.md`: handoff gains optional input `about_title` (non-blank string; network-plan passes the network title for every fresh draw; the persona's `editorial_identity.about_title` is that value; without it the persona carries none); the identity catalog `data/editorial-identities.json` no longer carries `about_title`. Remove any claim that the catalog supplies the title or that the catalog check runs on load.
7. Grep check: `grep -rn "about_title\|about-title\|about title" .claude/skills/*/SKILL.md .claude/skills/*/kit .claude/skills/*/subroutines` — every hit matches the new state. `arch-differentiate-satellite-anatomy` lines saying "about takes persona.editorial_identity.about_title when present" stay as they are.

## 3. Read first

- plan.md D1-D8, D14, Doc checklist.
- `.claude/skills/arch-discover-providers/SKILL.md`, `kit/quickref.md`, `subroutines/discovery/topic-ownership.md` (style model), `subroutines/finalize/build-pools-file.md`.
- `.claude/skills/arch-define-entity/SKILL.md`, `kit/quickref.md`.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Change list

Owned paths: the seven doc files above (one new). Shared test resource: none. Prerequisites: none (the interfaces are fixed in plan.md; code lands in parallel). Worktree created at commit: 970d0715a5c09cc7832ea25b59ad705cbbff9b47 (worktree /home/ivan/.akrogon/worktrees/framework/network-about-titles-u2).

## 5. Do-not, reasons, exceptions

- Do not edit code, schemas, tests or data files: U1 owns the code in parallel; tests are A's.
- Keep edits to the claims about titles, routing and verdicts; do not rewrite unrelated text.
- Plain short sentences, repository doc style; SKILL.md frontmatter must stay valid YAML.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside as a WIP commit; before returning, `git reset --soft <creation commit>` and make one commit for the unit.
- A scope or interface conflict returns a mismatch to A; exception: a revised brief from A.

Reasons restated: parallel code owner, locked tests, shared stash.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Write `about-titles.md` (criterion 2).
3. SKILL.md routes, catalog, step 2, artifacts, checklist (1).
4. topic-ownership.md, build-pools-file.md, quickref.md (3-5).
5. arch-define-entity docs (6).
6. Grep check (7); run `bun run skills:scan` and `bun run sections:scan` and fix anything they report in owned files.

Advisory size: 7 files, under 28 turns.

## 7. Commands

- `akrogon run-check --name u2-scans -- sh -c 'bun run skills:scan && bun run sections:scan'`

## 8. Done-when and report

All seven criteria met, scans green, one commit. Return the commit id, the grep output and the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
