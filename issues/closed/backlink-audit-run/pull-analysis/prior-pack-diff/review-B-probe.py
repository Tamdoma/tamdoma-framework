import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

repo = Path.cwd()
recording = repo / ".claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-second"
with tempfile.TemporaryDirectory(prefix="diff-review-", dir=os.environ.get("TMPDIR", "/tmp")) as temporary:
    root = Path(temporary)
    run = root / "seo/fixture-heating.test/backlink-pulls/2026-10-14T00-00-00Z"
    pack = root / ".spec/shared/deliverables/seo/backlink-portfolio-audit/fixture-heating.test"
    for source, destination in [(recording / "input", run), (recording / "output", run), (recording / "prior-pack", pack)]:
        for source_file in source.rglob("*"):
            if source_file.is_file():
                output = destination / source_file.relative_to(source)
                output.parent.mkdir(parents=True, exist_ok=True)
                output.write_text(source_file.read_text().replace("<consumer>", str(root)))
    command = ["bun", str(repo / ".claude/skills/test-audit-backlink-portfolio/scripts/diff-vs-prior-run.ts"), "--manifest", str(run / "manifest.json")]
    def invoke(label):
        result = subprocess.run(command, capture_output=True, text=True)
        print(label, "exit", result.returncode, "stderr", result.stderr.strip())
        return result
    assert invoke("Unmodified writer recording").returncode == 0
    path = pack / "findings.json"
    original = path.read_text()
    prior = json.loads(original)
    del prior["patent_findings"]
    del prior["coverage_findings"]
    path.write_text(json.dumps(prior))
    invoke("F1: required prior arrays absent (expected refusal)")
    path.write_text(original)
    path = run / "analysis/surge-findings.json"
    trace = json.loads(path.read_text())[-1]
    trace["severity"] = "info"
    trace["pattern_name"] = "no surge detected"
    metrics = trace["evidence"]["metrics"]
    metrics.update(daily_counts=[0] * 14, first_seen_row_count=0, window_link_count=0, surge_ratio=0, lookback_median_daily_count=1)
    for key in ["anchor_rows", "referring_domain_rows", "backlink_rows"]:
        trace["evidence"][key] = []
    identity = "patent-surge-detection|trace|" + metrics["window_start"] + "|" + metrics["window_end"]
    trace["finding_id"] = hashlib.sha1(identity.encode()).hexdigest()
    path.write_text(json.dumps([trace]))
    invoke("F2: valid zero-link clean trace (expected success)")
