from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

repo = Path.cwd()
case = sys.argv[1]
media = Path(".claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts")
baseline = Path(".claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts")
local = Path(".claude/skills/dev-build-astro/kit/emdash/local-dev.ts")
consent = Path(".claude/skills/dev-build-astro/test/consent-ad-signals.test.ts")
deploy = Path(".claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts")
config = Path(".claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs")
site_url = Path(".claude/skills/dev-build-astro/kit/pattern-site-url.cjs")
mutations = {
    "canonical-mode": (config, "process.env.NODE_ENV ?? 'production'", '"test"', deploy),
    "canonical-file": (site_url, "processEnv.SITE || processEnv.CF_PAGES_URL || fileEnv.SITE", "processEnv.SITE || processEnv.CF_PAGES_URL", deploy),
    "canonical-halt": (site_url, "if (!site) {", "if (false) {", deploy),
    "cleanup": (consent, "afterAll(() => {", 'process.on("exit", () => {', consent),
    "media": (Path(".claude/skills/dev-cf-workers-deploy/kit/media-range.mjs"), "const headers = new Headers(response.headers);", "const headers = response.headers;", media),
    "owner": (local, "return sameProcessGroup(lock.pid, processGroup, lockPath);", "return true;", baseline),
    "background": (local, 'ASTRO_DEV_BACKGROUND: "1"', 'ASTRO_DEV_BACKGROUND: "0"', baseline),
    "node": (local, 'import { spawnSync } from "node:child_process";', 'import { spawnSync } from "node:child_process";\nBun.sleep(1);', baseline),
}
product, old, new, test = mutations[case]
with tempfile.TemporaryDirectory(prefix="astro-repair-") as temporary:
    scratch = Path(temporary) / "tree"
    subprocess.run(["git", "worktree", "add", "--detach", str(scratch), "HEAD"], check=True)
    try:
        lock = subprocess.check_output(["git", "rev-parse", "--git-path", "akrogon-install.lock"], cwd=scratch, text=True).strip()
        subprocess.run(["flock", lock, "sh", "-c", "bun install --frozen-lockfile --backend=copyfile"], cwd=scratch, check=True)
        shutil.copyfile(repo / test, scratch / test)
        source = (scratch / product).read_text()
        assert source.count(old) == 1, (case, source.count(old))
        (scratch / product).write_text(source.replace(old, new))
        print("Plant:", case, "in", product, flush=True)
        command = [sys.executable, str(Path(__file__).with_name("prove-consent-cleanup.py"))] if case == "cleanup" else ["bun", "test", "--isolate", "./" + str(test)]
        result = subprocess.run(command, cwd=scratch)
        print("Test exit:", result.returncode, flush=True)
    finally:
        subprocess.run(["git", "worktree", "remove", "--force", str(scratch)], check=True)
    raise SystemExit(result.returncode)
