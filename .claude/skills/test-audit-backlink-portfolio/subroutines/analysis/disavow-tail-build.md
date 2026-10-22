---
name: "analysis/disavow-tail-build"
parent_skill: test-audit-backlink-portfolio
version: "2.0.0"
subroutine_kind: "analysis"
description: |
  Write the deterministic disavow builder's stage inputs, then invoke
  build-disavow.ts, which produces the tier rows, the three disavow files and
  the manifest summaries. Agent judgment lives only in the optional
  legit-content marks file.
inputs:
  required:
    - key: "run_root"
      type: "path"
      description: "Path shaped as seo/[site_slug]/backlink-pulls/[run_id]/."
    - key: "manifest_path"
      type: "path"
      description: "Run manifest containing site_slug and disavow_justification."
    - key: "link_grade_findings"
      type: "LinkGradeFinding[]"
      description: "Detector [15] normalized link-grade findings (analysis/link-grades.json)."
    - key: "patent_findings"
      type: "PatentFinding[]"
      description: "Detector [08] target-scope findings from analysis/patent-source-topicality."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/source-topicality-findings.json"
    description: "PatentFinding[] written verbatim from detector [08]."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/disavow-legit-marks.json"
    description: "Optional legit-content marks consumed by the builder."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/disavow.txt"
    description: "Uploadable per-host disavow entries with reason labels."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/disavow-tld-aggressive.txt"
    description: "Reviewer-only TLD collapse comments."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/disavow-cumulative.txt"
    description: "Prior lines plus new candidates, deduped; header names prior status and source."
  - path: "seo/[site_slug]/disavow/"
    description: "Fixed per-site prior place (prior.txt + prior.yaml) written only via record-prior-list.ts after the operator's once-asked answer."
  - path: "[manifest_path]"
    description: "Manifest updated with toxicity_summary and disavow_summary."
outputs:
  - key: "disavow_summary"
    type: "object"
    description: "manifest.disavow_summary value."
---

# Subroutine: analysis/disavow-tail-build

## Purpose

Feed the deterministic disavow builder its stage inputs, exercise agent judgment only through the legit-content marks file, then invoke the builder and propagate its result. All candidate rules, grouping, rendering, line validation and limits are `scripts/build-disavow.ts` reading `kit/disavow-rules/rules-adopted.yaml` and `kit/toxicity-rules/`; this subroutine carries no matching or rendering procedure of its own.

All three disavow artifacts stay in `seo/[site_slug]/backlink-pulls/[run_id]/`. They are never promoted to the shared deliverables pack.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `run_root` | path | Existing run folder shaped as `seo/[site_slug]/backlink-pulls/[run_id]/`. |
| `manifest_path` | path | Run manifest containing `site_slug`, `timestamp`, `disavow_justification` and `protected_domains`. |
| `link_grade_findings` | `LinkGradeFinding[]` | Detector [15] normalized findings, already persisted by `analysis/ahrefs-spam-signals` at `analysis/link-grades.json`. |
| `patent_findings` | `PatentFinding[]` | Detector [08] findings from `analysis/patent-source-topicality`. |

## Stage Inputs Written by the Agent

Before invoking the builder, write its two analysis inputs:

1. `analysis/source-topicality-findings.json`: the target-scope `PatentFinding[]` returned by `analysis/patent-source-topicality`, serialized verbatim.
2. `analysis/disavow-legit-marks.json` (optional): legit-content marks for hosts meeting every trigger predicate (anchor rule plus a second detector). Shape:

```typescript
interface DisavowLegitMarks {
  marks: Array<{
    host: string;            // exact source host
    content_class: string;   // e.g. "press release", "directory listing", "widget", "vendor copy of good content"
    reason: string;          // one sentence of evidence for the reviewer
  }>;
}
```

Mark only hosts the recorded run data shows meeting every trigger predicate and that you judge to be legitimate content. The builder applies marks only to qualifying hosts: a marked qualifying host renders as a `# review:` comment line naming host, content class and reason, never an uploadable line; a mark for a host that does not qualify is ignored and listed in `disavow_summary.marks_ignored`. When no host qualifies, omit the file. A malformed present file halts `legit-marks-malformed`.

## Runtime Kit

The builder reads `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/rules-adopted.yaml` and `kit/toxicity-rules/` as its only rule definitions. If the rules file is missing the builder exits `rules-not-found`; malformed, `rules-yaml-malformed`. Rule values changed in the YAML change builder output with no code change.

## Procedure

1. Validate `run_root` and `manifest_path`; otherwise HALT `MISSING_INPUT`.
2. Write `analysis/source-topicality-findings.json` from the [08] findings.
3. Write `analysis/disavow-legit-marks.json` when marks apply, per the shape above.
4. Resolve the fixed prior place: run `bun .claude/skills/test-audit-backlink-portfolio/scripts/resolve-prior-disavow.ts --manifest <manifest_path>` and read its stdout JSON. The builder reads the prior list only from the derived place `seo/[site_slug]/disavow/`; there is no caller-supplied prior path.
   - `absent`: ask the operator ONCE — last uploaded list, last reviewed draft, or "none" — then record the answer with `bun .claude/skills/test-audit-backlink-portfolio/scripts/record-prior-list.ts --manifest <manifest_path> --status uploaded|draft-not-submitted|none [--file <path>] --source <s> --date <iso>`. An uploaded or draft answer supplies `--file` pointing at that list.
   - `present` or `none`: no question; the recorded answer stands.
5. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/build-disavow.ts --manifest <manifest_path>`.
6. A non-zero exit propagates the builder's `HALT:`/refusal line unchanged, except a refusal caused by an artifact this route's agent wrote (`legit-marks-malformed` is the concrete case): the producing step and the builder invocation rerun under the repair rule (`_shared/common-boilerplate.md#halt-protocol`) before the refusal propagates. Hand-editing pulled run files stays forbidden.
7. Read back `manifest.disavow_summary` as this subroutine's return value.

## What the Builder Owns

The builder — never the agent — performs: toxicity tiering and `anchor-content-mass-spam` escalation, detector observation assembly from [16], [15] and [08], exact-source-host grouping and dedup (no root collapse, no PSL; `bad.pages.dev` never yields `domain:pages.dev`), the two-detector consensus gate, the sponsored/UGC stricter corroboration rule, legit-content mark application, `protected_domains` exclusion with recorded reasons, prior-line validation and verbatim carry, comment-only TLD review lines, per-line reason labels, the justification banner, and all GSC line/byte limits. `manifest.disavow_summary` also carries `upload_advice` (`recommended` only when `disavow_justification` is `justified` by `manual-action` or `known-pbn-history`, else `optional`) and `manifest.toxicity_summary` carries `flagged_hosts`.

## HALT Conditions (propagated from the builder)

- `HALT: rules-not-found`
- `HALT: rules-yaml-malformed`
- `HALT: prior-place-unresolvable`
- `HALT: prior-meta-malformed`
- `HALT: prior-disavow-malformed`
- `HALT: protected-prior-conflict`
- `HALT: legit-marks-malformed`
- `HALT: surge-justification-invalid`
- `HALT: cumulative-line-limit-exceeded`
- `HALT: cumulative-file-size-exceeded`
- `HALT: per-url-line-length-exceeded`

## Verification

After completion, verify:

- [ ] `analysis/source-topicality-findings.json` holds the verbatim target-scope [08] findings.
- [ ] A marks file exists only when qualifying hosts were judged legitimate.
- [ ] `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt` exist under `seo/[site_slug]/backlink-pulls/[run_id]/` after a green builder exit.
- [ ] Marked qualifying hosts appear as `# review:` comments only; unmarked qualifying hosts render labelled `domain:` lines.
- [ ] Every rendered upload line names its exact source host.
- [ ] `disavow-cumulative.txt` header carries `# prior status:` and `# prior source:` lines matching the fixed place (or the explicit absent/none baseline).
- [ ] TLD review entries are comments only; neither `disavow.txt` nor the cumulative file contains them.
- [ ] `manifest.disavow_summary.upload_advice` is `recommended` only for manual-action or bought-link history, else `optional`.
- [ ] `manifest.toxicity_summary.flagged_hosts` lists the in-window Tier 1–3 exact hosts.
- [ ] The builder's HALT line propagates unchanged on a non-zero exit.
