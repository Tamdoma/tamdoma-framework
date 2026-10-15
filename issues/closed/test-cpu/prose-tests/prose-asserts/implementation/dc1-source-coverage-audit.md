# DC1 source coverage audit

Head before and after: `3d2d8131ca3425d2ba47cb5a87477a215315c9c4`.

This content-presence audit checks the two affected source files named by B-F4. It does not test prose wording and is not a repository test. It supplements, rather than replaces, the recorded edits and real lane runs.

Exact command, run before and after repairing the manifest:

```sh
python3 - <<'PYTHON'
from pathlib import Path
manifest=Path('/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/prose-tests/prose-asserts/implementation/dc1-wording-probe-files.tsv')
applied={line.split('\t')[1] for line in manifest.read_text().splitlines() if line.startswith('APPLY\t')}
required={'.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md','.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md'}
missing=sorted(required-applied)
print({'missing_required_sources':missing})
raise SystemExit(bool(missing))
PYTHON
```

Before, exit 1:

```text
{'missing_required_sources': ['.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md', '.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md']}
```

After, exit 0:

```text
{'missing_required_sources': []}
```

The evidence also records all page-kind markdown sources, named hooks/injection sources, rendered-satellite batch/review instructions, backlink doctor/setup/backlinks/discovery/spam/benchmark sources, spec documents, image-slots source, canonical-data-source document, deploy/cadence SKILL.md and integration sources. Whole-tree scans use plan N3 samples. Current test chronology is established by the 3658-test hooks and 44-test test-verify outputs in the linked DC1 evidence, not by this source-presence audit.
