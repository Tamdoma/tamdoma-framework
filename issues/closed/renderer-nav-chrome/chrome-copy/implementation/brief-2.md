# Brief U2: content-phase chrome docs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u2

## 1. Goal

Document the chrome writing step and the chrome repair lane (plan D4, D6;
brief criteria 1, 3, 4). Doc-only unit; no code. The shared library from
U1 may not exist in this worktree; reference its path and shape from
this brief, do not import it.

## 2. Numbered acceptance criteria

1. `prep.md` gains a chrome step: after `prepare-briefs.ts`, the agent
   writes one `04-content/chrome.json` per site from persona editorial
   identity plus sitemap section-root display titles.
2. New `shared/chrome-copy-instruction.md` states: labels 1-3 words, at
   most 22 chars, keep the destination's meaning; strapline absent
   unless the identity supports it; nothing invented about the
   publisher; includes the exact file shape from §4.
3. `write-satellite-content/SKILL.md` subroutine table gains the chrome
   instruction row and Outputs gains `04-content/chrome.json`.
4. `write-satellite-batch/SKILL.md` `batch.repairs` gains
   `chrome: targeted/repair-chrome`, and Work states chrome repair
   units rewrite only the named site's `chrome.json` (no assembly, no
   page writes).
5. New `targeted/repair-chrome.md` in write-satellite-content
   subroutines: read `path` + `spec_path`, resolve every
   `repair.items` entry, rewrite only `chrome.json`.
6. `bun run skills:scan` passes on the touched skills.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/SKILL.md` (table + outputs)
- `.claude/skills/write-satellite-content/subroutines/phases/prep.md`
- `.claude/skills/write-satellite-content/subroutines/shared/disclaimer-instruction.md`
  (instruction-doc pattern to copy; check exact filename first)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`
  (repair-subroutine pattern to copy)
- `.claude/skills/write-satellite-batch/SKILL.md` (repairs map + Work)

## 4. Change list and needed interfaces

Must land first: none. Owned paths: the five doc files in criteria
1-5. Shared resource: none. Binding facts copied in (do not look them
up elsewhere): file `04-content/chrome.json` with shape
`{_schema_version:"1.0.0", site_id, nav_labels:{route:label},
menu_label, not_found:{heading,body,return_link}, footer_line,
strapline?}`; validator
`.claude/skills/_shared/libraries/chrome-copy.ts`; schema
`write-satellite-content/data/chrome.schema.json`; section roots come
from `sectionRoots` (kind + parent `/`, about last, contact/home
excluded); verify item code `chrome_copy_invalid`, repair kind
`chrome`.

## 5. Do-not, reasons and exceptions

- Do not edit scripts, schemas, or tests; U1/U3 own them. Exception:
  none.
- Do not add a `batch.units` entry for chrome; repair-mode units need
  only `batch.repairs[kind]`. Exception: none.
- Do not widen scope (no menu design, no P2 text); return a mismatch
  with evidence instead of changing scope. Exception: a revised brief
  from B authorizes change.
- Reasons restated: unit ownership, injector semantics, minimal diff.

## 6. Ordered steps

1. `prep.md` chrome step (criterion 1).
2. `shared/chrome-copy-instruction.md` (criterion 2).
3. `write-satellite-content/SKILL.md` row + outputs (criterion 3).
4. `write-satellite-batch/SKILL.md` repairs + rule (criterion 4).
5. `targeted/repair-chrome.md` (criterion 5).
6. `bun run skills:scan` plus §7 gate. About 5 files, under 20 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Changed-test gate, run last:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted scan output. Commit only the
five owned files with message `chrome-copy u2: chrome writing and
repair docs`, return the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
