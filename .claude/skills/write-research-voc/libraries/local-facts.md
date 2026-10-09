# Local Facts

Route `local` runs this method after the VOC pass. It saves outside facts about each place the business serves to `<business_data_path>/facts/local.md`, so writers can name real local details instead of guessing. This file is the one definition of the method and of the facts file format. The facts pass writes no copy and never edits the owner's folder.

## Method

### 1. Current places

Build the current places from the business folder, before any IA exists:

- SAB: one place per area in the business folder's `service_areas` record (the service areas the owner lists, the same record `arch-create-ia` reads as `service_areas`). `location` is `null`.
- PLB: one place per row of each `locations/<city>/geo-areas.md`. `location` is the `<city>` folder name.

Each place records `source_path` (the folder file it came from) and `folder_text` (the owner's own text for that place, copied verbatim).

### 2. Facts decision

Compare the current places with the saved file's `scope.places`, by `place` and `location` only:

| Decision | When | Research | Writes `facts/local.md` |
|---|---|---|---|
| `build` | no `facts/local.md` | every place | yes |
| `reuse` | same places and `refresh` not true | none | no, nothing is written |
| `gap` | places added or removed | added places only | yes |
| `refresh` | `refresh: true` | every place | yes |

On `gap`, keep the saved `entries`, `conflicts` and `sources_tried` rows of unchanged places byte-for-byte, and drop the rows of removed places. `scope.places` is written from the current folder.

The facts decision is separate from the VOC decision. A VOC `reuse` skips only the VOC pass.

### 3. Research per place

- Work one place at a time, with one batched pass per site, never one pass per page.
- First read the owner's own claims about the place: its `folder_text` and, for PLB, `locations/<city>/info.md`.
- An outside source that disagrees with an owner claim becomes a `conflicts` row, never an entry. The owner's folder is never edited.
- A listed conflict is not researched again until the evidence changes or the operator asks for a refresh.
- When two outside sources disagree, the better public source (official, primary or dated) wins. Log both in `sources_tried`.
- Gather a few solid entries per place. There is no retrieval or clock cap.
- For outside reads, follow the orchestrator Browser Access rules (`.claude/workflow/orchestrator.md` Browser Access) and `_shared/subroutines/connectors/browser-automation.md` for pages that need a browser. Close every browser page this run opened.
- Save only facts an outside page states. `excerpt` is copied word for word, with every no-break, thin or zero-width space written as a plain space. Never infer or invent a fact, URL or date.

### 4. Check and save

Write the draft to `<outputs.deliverable_dir>/local-facts-draft.md`. Run the check on it until it exits 0, fixing an entry from its source or dropping it, never inventing one. Then copy the draft to `<business_data_path>/facts/local.md` with ONE Write. The earlier file stays in place until that Write.

### 5. Failure

When the check cannot pass, or the run is stopped, the facts pass fails. `voc/research.md` (already saved by the VOC pass) and the earlier `facts/local.md` stay untouched. The reply says `AREA_FACTS_FAILED <reason>`.

### 6. Reply lines

The reply ends with one line per issue, read from the saved file (on `reuse`, the existing file):

- `NO_AREA_FACTS <place>` for each scope place with no entry.
- `OWNER_CONFLICT <place> <subject>` for each `conflicts` row.

### 7. Execution log

Add these frontmatter facts to the execution log: `facts_decision: build|reuse|gap|refresh`, `facts_reason` (the log already holds the VOC `reason`), `facts_calls` (the number of searches and page fetches), `facts_started` and `facts_finished` (ISO times).

## Facts file format

YAML frontmatter is the record:

```yaml
built: <YYYY-MM-DD>
route: local
scope:
  places:
    - place: <place name>
      location: <locations/<city> folder name, or null for SAB>
      source_path: <folder file the place came from>
      folder_text: <owner's own text for the place, verbatim>
sources_tried:
  - { place: <place>, source: <site or source type>, url: <url>, result: found|none|blocked, reason: <string> }
conflicts:
  - place: <place>
    subject: <what the claim is about>
    owner_value: <owner's claim>
    owner_source: <folder file holding the claim>
    outside_value: <what the outside source says>
    outside_url: <https url>
    retrieved: <YYYY-MM-DD>
entries:
  - id: <place-slug>-<nn>
    place: <a scope place>
    type: history|landmark|neighbourhood|community|geography|market
    statement: <the fact in one plain sentence>
    excerpt: <verbatim text from the url>
    context: <which page and section>
    url: <https url>
    retrieved: <YYYY-MM-DD>
    subject: <what the fact is about>
    qualifications:
      place: <the exact area the fact holds for>
      time: <when the fact holds, or "current">
```

- `type`: `history` (founding, past events), `landmark` (named sites and buildings), `neighbourhood` (named parts of the place), `community` (local groups, events, institutions), `geography` (terrain, water, climate, roads), `market` (local economy and housing facts).
- `conflicts` rows are never entries.
- Every entry `id` is unique and every entry `place` is a `scope.places` place.
- The body below the frontmatter is a short readable summary: one `## <place>` section per scope place listing its entry statements, or saying none were found.
- `bun .claude/skills/write-research-voc/scripts/check-local-facts.ts <path>` checks the file. It prints `usable`, then `NO_AREA_FACTS <place>` for each place without an entry.
