import json, os, subprocess, tempfile
from pathlib import Path
root = Path("/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/spec-mutation-anchors")
evidence = Path(__file__).parent
commands = [("parity", "bun run hooks:parity"), ("contracts", "bun run contracts:verify"), ("test", "bun run hooks:parity && bun run contracts:verify"), ("test_changed", ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'), ("selftest", "bun run hooks:selftest"), ("verify", "bun run framework:verify")]
def run(name, command, env):
 (evidence / "status.json").write_text(json.dumps({"running": name}))
 with (evidence / f"{name}.log").open("w") as log:
  result = subprocess.run(["bash", "-c", command], cwd=root, env=env, stdout=log, stderr=subprocess.STDOUT)
 record = {"check": name, "command": command, "exit": result.returncode}
 with (evidence / "results.jsonl").open("a") as output:
  output.write(json.dumps(record) + "\n")
 if result.returncode:
  (evidence / "status.json").write_text(json.dumps({"failed": name, "exit": result.returncode}))
  raise SystemExit(result.returncode)
with tempfile.TemporaryDirectory(prefix="sma-") as scratch:
 env = dict(os.environ, TMPDIR=scratch, AKROGON_BASE="84c8c7be4928e11665545f9fa03e5a471e362ca1")
 for name, command in commands:
  run(name, command, env)
cache = root / ".claude/skills/test-audit-backlink-portfolio/scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc"
if cache.exists():
 cache.unlink()
 cache.parent.rmdir()
run("trailer-gate", "akrogon phase spec-mutation-anchors merged --slot B --check", os.environ)
run("push", "git push origin HEAD:main", os.environ)
(evidence / "status.json").write_text(json.dumps({"complete": True, "pushed": True}))
