from pathlib import Path
import json
import shutil
import subprocess
import tempfile

root = Path(tempfile.gettempdir())
before = set(root.glob("cas-*"))
lock = subprocess.check_output(["git", "rev-parse", "--git-path", "akrogon-install.lock"], text=True).strip()
subprocess.run(["flock", lock, "sh", "-c", "bun install --frozen-lockfile --backend=copyfile"], check=True)
result = subprocess.run(["bun", "test", "--isolate", "./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts", "./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts"])
left = sorted(set(root.glob("cas-*")) - before)
print("CAS scratch directories remaining after bun test:", len(left), flush=True)
for path in left:
    print("LEFTOVER", path.name, flush=True)
    port = path / "vm-port.json"
    if port.is_file():
        pid = json.loads(port.read_text())["pid"]
        print("DAEMON", pid, "present:", Path("/proc", str(pid)).exists(), flush=True)
for path in left:
    shutil.rmtree(path)
print("Review fixture cleanup absent:", all(not path.exists() for path in left), flush=True)
raise SystemExit(result.returncode if result.returncode else int(bool(left)))
