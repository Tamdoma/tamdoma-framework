---
name: admin-client-handover
model: claude-opus-5-5
description: |
  Exports a static client site into a clean handover package: strips framework and agency references, substitutes form ids, localizes media, rewrites the CSP, and produces a buildable zip with a DEPLOY.md guide and INVENTORY.md record.
lane: script
user-invocable: true
argument-kind: positional
argument-hint: "<repo> preview|apply|write …"
workspace: admin
---

# Admin Client Handover

Packages a recorded commit of a client repo for handover. Static sites only; `preview` refuses server/hybrid output, non-bun.lock lockfiles, emdash dependencies, and missing project files.

## Commands

```bash
bun .claude/skills/admin-client-handover/scripts/run-client-handover.ts preview <repo> --project <path> --commit <sha>
bun .claude/skills/admin-client-handover/scripts/run-client-handover.ts apply <repo> --answers <file>
bun .claude/skills/admin-client-handover/scripts/run-client-handover.ts write <repo>
```

Run order is fixed: preview, then one or more apply, then write. Everything the script writes stays under `<repo>/.temp/client-handover/`; the repo is untouched outside it. `HANDOVER_NOW=<YYYY-MM-DDTHH-MM-SSZ>` overrides the package timestamp.

## Gate questions

Ask the operator before and during the run:

1. Project path inside the repo and the commit to export (preview flags).
2. `SITE`: the production URL the clean build is checked against.
3. Include `dist/` in the package or not.
4. Per inventory row: owner and action (`keep`, `transfer`, `disconnect`, `remove`).
5. Media: copy to the package, yes or no.
6. Agency footer credit: keep or remove.

Answers land in the `--answers` JSON file the agent writes.

```json
{
  "site": "https://client.example",
  "includeDist": false,
  "footerCredit": "remove",
  "rows": { "form:https://submit-form.com/EXAMPLE-ID": "disconnect" },
  "owners": { "form:https://submit-form.com/EXAMPLE-ID": "agency" },
  "media": {
    "copy": true,
    "include": ["https://media.example/library/photo.jpg"],
    "prefixes": { "https://media.example/library/": "/library/" }
  },
  "extraTerms": ["Built by the agency"]
}
```

Use the exact inventory keys printed by preview in `rows` and `owners`. Answer every row: actions are `keep`, `transfer`, `disconnect`, or `remove`; owners are `agency`, `client`, or `unknown`. Omitted actions remain `keep` and omitted owners appear as `unknown`. `site` is required. `includeDist` selects the optional built-output zip. `footerCredit` is `keep` or `remove`.

With `media.copy: true`, put approved full file URLs in `media.include`. Expand preview's prefix values into file URLs from the same data and include those files too; `media.prefixes` maps each old literal prefix to its local prefix. With copying off, use `{"copy": false, "include": [], "prefixes": {}}`. Visitor-upload storage stays an inventory handover step.

`extraTerms` contains exact literals to scan for and remove manually, such as a footer credit or an agency key identifier. Footer credit is auto-detected only from `src/data/footer.json`'s `credit` field. For other layouts, inspect the kept source and supply the actual credit in `extraTerms`; the script reports that its own footer detection is unresolved. A clean scan alone does not confirm a footer decision whose literal was never supplied. Unknown top-level answer keys fail.

## Repair loop

`preview` builds the recorded commit once in scratch so media and services that exist only in built output enter the inventory, then prints the inventory rows, media list, and every scan hit. Write the answers file, then edit only the files the scan names inside `.temp/client-handover/run/work/`. Rerun `apply` — it recomputes its base each run — until the review prints `residue: none` and `unlisted differences: none`. Then present the final review to the operator and wait for their go before running `write`.

## Boundaries

Excluded by construction: history, untracked files, working-tree edits, `.env*` files, symlinks. Not excluded: a credential written literally into a tracked source file — it exports unless the operator removes it first.

CSP checking is static-only: header/meta policies and requests written in built HTML/CSS are compared; requests scripts make at runtime are not checked.

`write` always writes: it records every remaining hit and difference in `export-report.md` next to `source.zip`. Account transfers, revocations, DNS and domain moves are human steps in the inventory, never script actions.
