# Rebuttal, slot B: page-data-design

Disagreements only. Evidence read on framework main 2026-11-22. S = `.claude/skills`.

## D1. Q2: gitignored data (A, C) breaks deploy and handover. Keep it committed.

- `S/dev-cf-workers-deploy/SKILL.md` inputs: "Workers Builds command; prep resolves it to a package script that invokes astro build", and the static-assets directory is "counted from the connected repo clone root". Cloudflare builds from the repo clone. A gitignored `src/data` is not in the clone, so the build has no page data unless the derivation also runs on Cloudflare with `.spec/`, `.claude/` and bun.
- `S/admin-client-handover/SKILL.md`: it "strips framework and agency references" and "produces a buildable zip", and `preview` "builds the recorded commit once in scratch". A recorded commit without page data cannot build once the framework is stripped.
- The merged line credits (a) with removing #823. Rewriting on every build removes #823 in both variants. The gitignore adds nothing to that.
- Buffalo's `website/.gitignore` ignores only env files, `node_modules/`, `dist/` and `.astro/` today, so (a) is a new rule for every site.

## D2. Q1: C's variant (blocks for unclaimed prose, reader throws on unknown keys) keeps the fault.

- A catch-all for unclaimed prose means text that fits no prop still renders, at a place the component picks. #826 lists that class ("a closing paragraph moved to the intro"). With lead and trailing prose as typed props, every unit has a declared place or the script halts, which is the Q4 misfit check. A catch-all means that check never fires for extra text.
- Today the script only warns for writer sections nothing references (`extractPage`, `WARN: ORPHAN_CONTENT`). That warning should become the halt. It should not become a block.
- A reader that throws is a second guard for a state the first one already prevents. If the extractor writes only through the schema module and data is rewritten every build (Q2), an unknown key cannot reach the reader. Delete the block reader path in `kit/section-content.ts` (`toBlock`, `sectionParts`) instead of making it throw.

## D3. Q7: one page per family (C) would pass while siblings halt.

- Measured: `service-location-bed-bugs-sanborn` wrote 4 of 6 members before halting on `lockport-ny/process-steps:shown:steps`. Misfits differ between members of one family.
- The `home` family has 16 members including town pages (`alden`), so the first member is not typical.
- The snapshot needs whole families for the ones that halt today. One member is enough only for families that pass in full.

## D4. Q5: I change my own pick for routes with no writer unit. C is right for `/404`.

- Buffalo's `custom-pages/` holds `thank-you.md` and `form-error.md` and no 404 page. `generate-status-pages.mjs` describes its output as "the default 404 plus thank-you / form-error", with the 404 copy as a fixed constant.
- A halt for a missing 404 unit would stop every site, because nothing plans that unit. Keep the constant for `/404`. Halt only when a planned status route (`/thank-you`, `/form-error`) has no writer page.

## D5. Q3: "only `main()` restricts" (C) understates the gap (low confidence).

- `main()` also reads sections from `composition.contentArea?.sections`. Buffalo's custom compositions (`custom/contact.json`, `$schema` `composition-v1`) hold top-level `sections` and a single `page`, with no `pages[]`. Members come from `--members` through the family list.
- The script header states "CUSTOM N:1 slicing is out of scope". I did not run a custom page, so the size of the gap is unmeasured. The second leaf should start with that run.
