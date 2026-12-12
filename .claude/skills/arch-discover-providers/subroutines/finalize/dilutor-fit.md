# Dilutor Fit

## Purpose

Produce `<output_path>/dilutor-eligibility.json`: for every planned page, the citation URLs judged eligible to serve as its dilutor links, bound to the config, the drawn pages and the frozen citations, plus, on a plan-source run, the chosen client-link words for every listed site. `scripts/dilutor-fit.ts` owns the draw, the coverage and binding checks and the schema; this subroutine owns the judgment and surfaces halts verbatim. The hard network plan reads the artifact before allocating dilutors and refuses a fresh plan whose binding no longer matches or whose listed sites have no words.

## The fit rule

A citation is eligible for a page when a reader of that page's subject would find the citation's stated topic relevant evidence. Judge each citation only on its title and URL against the page's `subject`/`display_title`; mark exactly the eligible subset, at least `count` URLs per page when the pool allows.

## Procedure

The page source is the caller's (replan-fit-selection): plan research passes `--pages plan` on the bound commands below — preview, freeze and check then bind the pages network-plan will emit, with its final titles. Recorded-network maintenance omits the flag and binds the recorded sitemaps; `--capture` takes no source. After a planned network's topical stock refresh (`finalize/build-pools-file`, planned-network route), judge again with `--pages plan` before the replan.

1. Preview, from the repo root:

```bash
bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --preview \
  --network-config <network_config_path> \
  --output-dir <output_path> \
  --out <output_path>/fit-input.json
```

Exit code 0 writes `fit-input.json` with `binding`, one `pages` entry per planned page (`site_id`, `slug`, `display_title`, `page_kind`, `subject`, `count`) and every citation as `{url, title}`. A plan-source preview also carries `client_name` once at the top level and `client_link_sites`: every site whose client-link words must be chosen, each with `site_id`, `about` (the config site's `persona_angle`), `anchor_type` (`branded` or `partial_match`) and `placement` (`footer` or `home`). Rank sites (the link is the client's name) and naked sites (the bare domain) are never listed, and a recorded preview carries no list. An update-cycle preview instead carries `client_link_sites: []`, so step 2 judges no words for it. Exit code 1 is `HALT: DILUTOR_FIT_PREVIEW_FAILED` naming the uncertified input or the site whose draw failed; fix the pools or providers, never the fit itself. A refusal whose remedy is a corrected pool or provider record returns to the step of this skill that wrote that record under the repair rule at `common-boilerplate.md#halt-protocol`, then the preview reruns; after the bound is spent it still surfaces verbatim.

2. Judge every page in `fit-input.json` against every citation in it, applying the fit rule above, and write `<output_path>/fit-judgments.json`:

```json
{ "pages": [{ "site_id": "site-1", "slug": "home", "eligible": ["https://example.com/a"] }], "client_links": [{ "site_id": "site-1", "anchor_text": "<words>", "reason": "<why these words>" }] }
```

One `pages` entry per planned page, no page left out, every URL copied verbatim from `fit-input.json`. `count` is the page's configured dilutor count and the minimum to mark when the pool allows it; a page that cannot reach it keeps exactly its judged subset, and the plan then halts `INSUFFICIENT_AUTHORITIES` naming the page, subject, need and candidates. One citation may be eligible for several pages. Surface every `HALT:` line verbatim and never patch observations or judgments to force coverage.

On a plan-source run, also choose the client-link words for every site in `client_link_sites`, with the whole listed network in view at once: judge each entry on its listed fields (`about`, `anchor_type`, `placement`) against the one `client_name`. Branded words always contain the client's real name (a place or focus may be added to it); partial_match words are a natural short phrase for that site's about line. Record one `client_links` entry per listed site with `site_id`, `anchor_text` and a `reason` naming the evidence, in the same judgments file. No two sites need different words by rule, and no script compares them: the choice is yours, made once for the network, not per page.

3. Freeze:

```bash
bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --freeze \
  --network-config <network_config_path> \
  --output-dir <output_path> \
  --judgments <output_path>/fit-judgments.json \
  --now <iso-8601 timestamp>
```

Exit code 0 writes `dilutor-eligibility.json` with the judged `client_links` kept verbatim beside the pages. Exit code 1 is one of `HALT: DILUTOR_FIT_JUDGMENTS_INVALID` naming the offending page, URL or site (a page outside the preview, a page judged twice, a page with no judgment, a URL outside `citations.json`, a listed site with no words or no reason, or words for a site that is not listed) or `HALT: DILUTOR_FIT_INVALID` naming the schema failure. Surface it verbatim, re-judge, and rerun; never edit `fit-input.json`, `fit-judgments.json` or `citations.json` to pass.

4. Confirm the artifact is current:

```bash
bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --check \
  --network-config <network_config_path> \
  --output-dir <output_path>
```

`OK <n> pages` (exit 0) completes the step. `MISSING dilutor-eligibility.json`, `STALE <config|citations|pages>`, `MISSING_WORDS <site_id>...` and `INVALID <detail>` exit 1 and mean the artifact is absent, bound to inputs that have since changed, missing the chosen words for the named listed sites (plan source only; redoing this fit step clears it), or schema-invalid; rerun from step 1 wherever the named axis moved. On an update cycle no sites are listed, so a word-less bound file checks `OK` there.

## Output

The `wrote` line of `--preview`, the judged `fit-judgments.json`, the `wrote` line of `--freeze`, and the `--check` verdict; or the verbatim halt.
