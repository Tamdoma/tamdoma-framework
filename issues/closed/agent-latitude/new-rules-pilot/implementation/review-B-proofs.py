import argparse
import json
import pathlib
import re
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument("case", choices=["manifest", "finalize"])
args = parser.parse_args()
root = pathlib.Path.cwd()
cases = {
    "manifest": ".claude/hooks/tests/failure-path-close.test.ts",
    "finalize": ".claude/skills/write-satellite-content/test/expected-work.test.ts",
}
extras = {'failure-path-close.test.ts': "test('review B: manifest failure with units must remain blocked without a later same-skill completion', () => {\n  resetAll();\n  blueprintState('test-fp-gate', 'units', 0);\n  const m = specRef(writeManifest('review-b.json', ['u1']));\n  const h = seedRecord(WORKER, 'units', 'test-fp-gate', 10, { manifestPath: m, units: ['u1'] });\n  const dispatch = readHookState(true).skill_dispatches[h.key];\n  completeDispatch(dispatch, { skillName: WORKER, argsPath: h.arg, handoff: h.handoff, terminalEvidence: HALT_TEXT });\n  const failure = readHookState(true).skill_dispatches[h.key].failure_evidence;\n  const problems = attributedProblems(h.key).length;\n  const outcome = runDecide({ from: 'units', manifest: m });\n  console.log('review-b failed unit record', JSON.stringify({ failure, problems, outcome }));\n  expect(outcome.status).toBe('refused');\n});\n", 'expected-work.test.ts': "test('review B: finalize validates page content before its first manifest write', async () => {\n  const repo = makeRepo();\n  writeConfig(repo);\n  writeLedger(repo, null);\n  writeSiteArtifacts(repo);\n  const page = writePlannedPage(repo);\n  writeEvidence(repo, PLANNED_SLUG);\n  writeContentManifest(repo);\n  fs.writeFileSync(page, '---\\nslug: ' + PLANNED_SLUG + '\\n---\\n\\nA body with missing kind.\\n');\n  const manifest = path.join(repo.artifact, '_content-manifest.yaml');\n  const before = fs.readFileSync(manifest, 'utf8');\n  const r = await runMain(finalizeMain, [NETWORK_ID], runOpts(repo));\n  console.log('review-b finalize', JSON.stringify({code:r.code, stderr:r.stderr, manifestChanged:fs.readFileSync(manifest,'utf8')!==before}));\n  expect(r.code, output(r)).not.toBe(0);\n  expect(fs.readFileSync(manifest, 'utf8')).toBe(before);\n});\n"}
source = root / cases[args.case]
with tempfile.TemporaryDirectory(prefix="review-b-proof-") as directory:
    temporary = pathlib.Path(directory)
    (temporary / "node_modules").symlink_to(root / "node_modules", target_is_directory=True)
    content = source.read_text().replace("import.meta.dir", json.dumps(str(source.parent)))
    content = re.sub(r"(['\"])(\.\.?/[^'\"]+)\1", lambda match: json.dumps(str((source.parent / match[2]).resolve())), content)
    target = temporary / source.name
    target.write_text(content + "\n" + extras[source.name])
    result = subprocess.run(["bun", "test", str(target), "-t", "review B:"], cwd=root)
raise SystemExit(result.returncode)
