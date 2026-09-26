# Content Quality Quick Reference

Run:

```bash
bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts path/to/handoff.json
```

Required handoff values:

- `outputs.log_path`
- `inputs.unit_specs_path`
- `inputs.manifest_path` (write-content `manifest.yaml`; resolves violating files to units for `repairs.json`)
- one writer deliverable root from `inputs.content_root`, `inputs.output_path`, `outputs.deliverable_dir`, or `outputs.content_root`

Blocking rule:

- `meta-jargon`: rejects framework-owned methodology vocabulary in visible body copy, SEO title, or meta description unless the exact normalized term appears in `inputs.voice.vocabulary.use`.

Reports:

- `/.spec/workspaces/[workspace]/deliverables/testing/content-quality/[project]/report.json`: structured machine-readable results
- `/.spec/workspaces/[workspace]/deliverables/testing/content-quality/[project]/report.md`: grouped operator report
- `repairs.json` in the same report directory: `repairs: []` on PASS, one `violations` entry per violating file on FAIL, absent on HALT or when a violating file matches no manifest unit (`UNMAPPABLE_FINDING`, exit 1, blocked)

Safe skip:

```markdown
<!-- pv-skip: quoted customer phrase retained -->
Paragraph being skipped.
```

## Halt Codes

- `MISSING_INPUT` (exit 2): handoff path or content root is missing.
- `INVALID_HANDOFF` (exit 2): handoff schema, output log path, or content-root shape is invalid.
- `INVALID_UNIT_SPECS` (exit 2): unit specs are unreadable, unmatched, or missing required SEO title/description fields, or contain malformed voice vocabulary.
- `INVALID_CONSTANTS` (exit 2): the framework-owned meta-jargon blocklist has an invalid schema or term list.
- `EMPTY_SKIP_REASON` (exit 2): `<!-- pv-skip: -->` has no trimmed reason.
- `VALIDATOR_RUNTIME_FAIL` (exit 2): a blocking rule adapter is unseeded or cannot run deterministically.

## Checkpoint State Shape

Bulk approval remains a checkpoint decision. The skill has no `accept_all_and_advance` input and never rewrites files. A checkpoint approval records the gate decision outside the skill:

```json
{
  "checkpoint_gate": {
    "phase": "content-quality-check",
    "skill": "test-content-quality",
    "decision": "approve",
    "approved_report": "report.md"
  }
}
```
