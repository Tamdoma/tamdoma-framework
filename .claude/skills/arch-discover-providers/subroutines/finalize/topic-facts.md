# Topic Facts

## Purpose

Produce `<output_path>/topic-facts.json`: for every planned topic page, verbatim excerpts from captured source text that answer the page's `display_title`, bound to the config, the drawn pages, the frozen citations and the captures. `scripts/topic-facts.ts` owns the page draw, the excerpt-presence and binding checks and the schema; this subroutine owns the judgment and surfaces halts verbatim. Only `blog_post`, `article`, `topic_hub`, `question_detail`, `topic_cluster`, `geo_cluster` and `comparison` pages carry facts; every other page kind needs none.

## The excerpt rule

A fact is a verbatim span copied character-for-character from the capture's normalized text that directly answers the page's `display_title` for a reader of that page. Never paraphrase, combine, or retype an excerpt. The freeze re-normalizes the captured text and rejects any span it cannot find. Sources come from the frozen citations first; a targeted WebSearch runs only for topic pages no citation capture answers, and a source found that way enters `topic-facts.json` only, never `citations.json`. Only 2xx captures holding normalized text are usable; the verbatim excerpt rule owns content judgment, so short real text supplies facts.

## Procedure

The page source is the caller's (replan-fit-selection): plan research passes `--pages plan` on the bound commands below — preview, freeze and check then bind the pages network-plan will emit, with its final titles. Recorded-network maintenance omits the flag and binds the recorded sitemaps; `--capture` takes no source. After a planned network's topical stock refresh (`finalize/build-pools-file`, planned-network route), judge again with `--pages plan` before the replan.

1. Preview, from the repo root:

```bash
bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --preview \
  --network-config <network_config_path> \
  --output-dir <output_path> \
  --out <output_path>/facts-input.json
```

Exit code 0 writes `facts-input.json` with `binding`, one `topic_pages` entry per drawn topic page (`site_id`, `slug`, `page_kind`, `display_title`), every citation as `{url, title, publisher?}`, and every capture as `{file, url, chars, usable, error_page_tokens}` where `error_page_tokens` lists the error-page title tokens ('access denied', 'forbidden', 'not found', 'page not found', '403', '404') found in the capture text — evidence for your judgment, never a threshold. Exit code 1 is a preview halt; fix the named pools or providers, never the facts step, and rerun.

2. Capture every citation URL the judgment will use:

```bash
bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --capture \
  --url <https citation url> \
  --output-dir <output_path>
```

Each run writes one record under `<output_path>/captures/` carrying the normalized text, its digest and a `usable` flag; usable means a 2xx status with non-empty normalized text. A transport failure exits 1 and writes nothing; a non-2xx page still writes an unusable record, which counts as an observation, not a source. A non-text body (a PDF, an image, any content-type that is not `text/*` or an XML/JSON type) records an unusable record with no stored text; a PDF is never a usable fact source.

3. Judge every `topic_pages` entry against the captured sources, applying the excerpt rule above, and write `<output_path>/topic-facts-judgments.json`:

```json
{ "pages": [{ "site_id": "site-1", "slug": "anode-rod", "facts": [{ "excerpt": "<verbatim span>", "source_url": "https://example.com/a" }] }] }
```

One entry per topic page, each carrying at least one fact; pages of other kinds carry no entry. The `source_url` of every fact must name a URL with a usable capture on disk.

4. Targeted search, only for topic pages no citation capture answers. Run a WebSearch for the page's subject, capture each chosen source with `--capture --url <url> --publisher <name>` (`--publisher` records the publisher for credit), and add its facts to the judgments. A searched source stays out of `citations.json` so dilutor eligibility is not re-judged. A topic page still unanswered after the search is reported, not silently passed: the freeze halts `TOPIC_FACTS_UNCOVERED` naming every uncovered site, slug and display title together.

5. Freeze:

```bash
bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --freeze \
  --network-config <network_config_path> \
  --output-dir <output_path> \
  --judgments <output_path>/topic-facts-judgments.json \
  --now <iso-8601 timestamp>
```

Exit code 0 writes `topic-facts.json`. Exit code 1 is a halt surfaced verbatim: `HALT: TOPIC_FACTS_UNCOVERED` names every uncovered site, slug and display title in one message; `HALT: TOPIC_FACTS_EXCERPT_ABSENT` names the fact id and source URL whose excerpt the capture does not contain; `HALT: TOPIC_FACTS_INVALID` names the schema failure, a judgment on a non-topic page, a missing capture, a fact on an unusable capture, or a fact whose source carries neither a citation nor a capture publisher — the remedy the halt prints: re-capture the source with `--capture --url <url> --publisher <name>` naming the organization the page prints, then rerun. Surface it verbatim, re-judge or re-capture, and rerun; never edit `facts-input.json`, the judgments file, `citations.json` or a capture record to pass.

6. Confirm the artifact is current:

```bash
bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts --check \
  --network-config <network_config_path> \
  --output-dir <output_path>
```

`OK <n> pages` (exit 0) completes the step. `MISSING topic-facts.json`, `STALE <config|pages|citations|captures>` and `INVALID <detail>` exit 1 and mean the artifact is absent, bound to inputs that have since changed, or schema-invalid; rerun from step 1 wherever the named axis moved.

## Output

The `wrote` lines of `--capture` and `--freeze`, the judged `topic-facts-judgments.json`, and the `--check` verdict; or the verbatim halt.
