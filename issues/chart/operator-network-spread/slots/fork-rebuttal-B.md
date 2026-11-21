# Rebuttal B: operator-network-spread fork-merged.md

Slot B, 2026-11-19, main 34b0efd19. Disagreements only. Paths are relative to the framework repo root.

## R1. Q1.1 1c (A-only): repo-level file works, with one hidden input

- Line: "1c A repo-level operator file ... at the control root's parent ... read by every network of this consumer repo (A)."
- Works on main: yes. The only scanner of that directory skips non-directories (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:127`). It is the only production caller of `networkControlRoot('')` (grep, one hit at `init.ts:123`).
- Objection: `build-providers.ts` receives `--network-config`, `--observations` and `--output-dir` only (`.claude/skills/arch-discover-providers/scripts/build-providers.ts:472-474`). The output dir is the artifact root, which is a different tree from the control root (`.claude/workspaces/seo/satellite-network/lib/network-paths.ts:8-14`). So 1c must locate the file by walking up two levels from the config path, or take a new flag.
- Consequence if taken as written: an implicit path derived from where the config sits. Every test and fixture that passes a config from another folder (`arch-discover-providers/test/fixtures/config-two-review-cities.json`) would silently look in `arch-discover-providers/` for an exclusion file.
- What removes it: a new explicit `--exclusions <path>` flag, with the SKILL.md step 2 and `build-providers-file.md` commands passing the repo-level path. That makes both texts model-facing changes inside the deterministic leaf, which 1b avoids.
- I withdraw my pick of 1b in favour of 1c if A accepts that cost. 1c answers "the same client's next network" and 1b does not. A's cost line under 1b is correct.

## R2. Q1.1 1d: missing cost line

- Line: "1d ... snapshotted to `00-network/sibling-clients.json`" (C).
- Objection: a missing cost. Research would need ledger credentials (`TAMDOMA_LEDGER_CF_ACCOUNT_ID`, `TAMDOMA_LEDGER_D1_TOKEN`, `.claude/skills/_shared/libraries/hosting-ledger/index.ts:74-75`). Today only init and decommission need them.
- Second objection: 1d does not replace a named list. The seed's Expected asks for "named businesses or domains" (INTAKE.md, #730 Expected behavior). A business excluded for any other reason still needs 1b or 1c.
- Consequence: C's pick "1d plus 1a plus 1b" is three inputs for one rule. If A takes 1d at all, it should only fill the same file 1b or 1c defines.

## R3. Q1.2 2a host-only (A-only): the stated reason does not separate host from name

- Line: "Cost: the name is model-recorded. Equality on it stands in for 'same business', which standing-design's script-check line refuses (A)."
- Objection: `website.value` is model-recorded from the same WebSearch pass as `name` (`.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, Procedure step 7: "`website`, `city`, and `facts` come from WebSearch"). Host equality and name equality are both exact comparisons of a recorded field against the operator's list. Neither is a judgment. The repo already uses exact name equality as a script rule for the client (`build-providers.ts:235`, `:429`), with the writer told the same rule (search-providers.md, Procedure step 6).
- Works on main: host-only works for a business with its own domain.
- What it breaks: a business whose recorded website is a shared host (a social page, a directory profile, a group practice domain). Listing that host drops every provider on it. Not listing it lets the business through. Host-only has no answer for that case.
- Consequence if taken as written: the exclusion guarantee holds only for own-domain businesses, and the map should say so.
- My position: keep 2b as an optional `name` key, exact and case-insensitive, with the search step told the same rule (3c). If A stays with 2a, add the stated limit.

## R4. Q1.3 3c: my own L2 proof line was wrong, and the merged line needs the precedent

- Line: "provider-observations.json in the fixture is a recorded research output ... (B)" and "No recorder script exists for the search stage (A, C)."
- Correction to my map: I said L2 re-records that file by one fresh run. No recorder exists (`.claude/workflow/scripts/record-*`: none for providers), so a fresh re-record would need new machinery and a prerequisite leaf.
- Missing fact: the last change to the search text did not re-record the fixture. The fixture file's latest commit is `8045efe1d test(providers-maps-read): read-record fixtures and criterion tests` (`git log -- .claude/workspaces/seo/satellite-network/test/fixture-network/00-network/provider-observations.json`). I did not read that commit's diff.
- Consequence: A must decide the proof for 3c before handing L2. Options: a recorder prerequisite leaf, or the providers-maps-read precedent stated openly with what stays unproven (the model's compliance with the skip rule). The filter in 3a carries the guarantee either way.

## R5. Q1.3 3b (C): one more break

- Line: "3b The build halts `PROVIDER_EXCLUDED` and the search step repairs the observations (C)."
- Objection beyond the dead end already listed: the search text on main tells the worker to collect until `min_providers` (search-providers.md, Procedure step 5) and knows no list. Without 3c in the same leaf, the repair rewrites the same business back. 3b therefore cannot ship without 3c, and 3c has the proof problem in R4. 3a can ship alone.

## R6. Q2.1 1e (C): two more costs

- Line: "1e Whole identities authored per site ... retiring the static draw (C)."
- Objections:
  - Every brief requires `identity_id` and the four fields (`.claude/skills/write-satellite-content/scripts/page-brief.ts:107-117`). The plan's reserve, blacklist and retry all key on catalog ids (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1074-1079`, `:1328-1387`). Retiring the draw rewrites that code and its preview mirror (`.claude/skills/_shared/scripts/site-draws.ts:834-837`).
  - Kept personas hold catalog ids that stay reserved (`network-plan.ts:1131`, `:1382-1387`). A deployed network adding a site in an update cycle would mix catalog identities and authored ones in one network.
- Consequence: 1e is a redesign of the identity lane for a seed whose verbatim evidence is the About H1 and two sentences. Homepage-angle likeness belongs in fog.

## R7. Q2.3 3b (A-only): works only with four conditions

- Line: "3b Inside the existing discovery/topic-ownership session, written into topic-ownership-judgments.json and frozen by build-pools.ts, re-recorded by the existing record-topic-ownership.ts under an N1 grant (A)."
- Works on main: partly. The recorder exists, is capped at 4 USD and records on `three-theme-network`, not on `fixture-network` (`.claude/workflow/scripts/record-topic-ownership.ts:3-9`, `:33`). So the model stage is proven on the three-theme network only.
- What it breaks, each with what removes it:
  1. Re-judgment rewrites titles. The subroutine re-judges after every top-up and on a planned network that gathers new stock (`.claude/skills/arch-discover-providers/subroutines/discovery/topic-ownership.md`, Procedure steps 1 and 4). A title that changes on a top-up moves the sitemap and the pages hash for a reason unrelated to titles. Removal: a done-criterion that a re-judgment carries existing titles over byte-identical, checked by the build (one right answer: equality with the frozen file).
  2. The ownership record is not always present. A live network draws with no record (`.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts:2-4`). A deployed network adding a site would have no title source. Removal: state that a fresh draw without a title halts and names the ownership route, and confirm that route runs on a live network.
  3. The schema is closed. `topic-ownership.schema.json` has `additionalProperties: false` on the root and on each site row, and the binding covers config and stock hashes only. Adding a title per row changes the schema, `lib/topic-ownership.ts` and every committed judgments file, including the three-theme recording and the hand-written fixture record.
  4. Title per site versus per identity. Ownership rows are per site and the session reads `persona_angle` and `target_keywords` only (topic-ownership.md, Procedure step 2). The site's identity is drawn later at plan. A per-site title written from the theme can disagree with the drawn identity's `topic_focus`, which the About page writer receives. Removal: either the session also receives each site's previewed identity (the identity draw needs no pools: `.claude/skills/arch-define-entity/scripts/generate-persona.ts:413-420`), or the leaf states that the About title follows the site theme and not the identity.
- Second objection: it puts two unrelated judgments in one file with one binding. A stale binding on stock would force a title rewrite path too (condition 1).
- Net: 3b is still cheaper than 3a because it needs no new recorder. I accept it over my own 3a if conditions 1 to 4 become done-criteria.

## R8. Q2.3 3b seeding line: conflicts with two other merged lines

- Line: "Seeding it with today's drawn catalog titles keeps the fixture About pages unmoved (C's seeding idea)."
- Objection: it conflicts with "the catalog loses `about_title`" (Q2.1 1d) only in appearance, but it does conflict with any done-criterion that a frozen title never equals a shipped catalog literal (my P8). With seeding, the fixture network holds exactly those literals.
- Consequence: A must choose. Either no script compares network titles with the retired catalog titles, and the echo risk is left to the model with the catalog no longer holding titles. Or the fixture is re-recorded. I would take seeding and drop the equality check, because removing the titles from the catalog already removes the echo source.
- Limit to state: with seeding, no fixture About page is ever written from a model-authored title. Only the three-theme recording shows the stage's output.

## R9. Pitfalls: one line is incomplete

- Line: "A fresh draw on a network with no title file: halt naming the file and the route that writes it. A kept persona needs none (B P6, P7, C P11)."
- Objection: under Q2.3 3b the "route that writes it" is the ownership session. On a recorded, deployed network the research path collects citations only (`.claude/skills/arch-discover-providers/SKILL.md`, Process, first paragraph). The halt would name a route that does not run there. This is my P7, and it is not solved by 3b.

## R10. Attribution

- Line: "Picks: ... B 1b, with 1d as an operator question (Q1)."
- Correction: my map kept the D1 registry as fog with an operator question. It was not a second pick. Under R1 my Q1.1 pick is now 1c with an explicit flag, or 1b if A wants zero model-facing text in the deterministic leaf.
