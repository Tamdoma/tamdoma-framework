import json
import os
import pathlib
import shutil
import subprocess
import tempfile

repo = pathlib.Path.cwd()
fixtures = repo / '.claude/skills/dev-build-astro/test/internal-gate-function'
passed = json.loads((fixtures / 'fidelity-library-wrap-pass/fixture.json').read_text())
failed = json.loads((fixtures / 'fidelity-library-wrap-fail/fixture.json').read_text())
with tempfile.TemporaryDirectory(prefix='fidelity-review-b-', dir=os.environ.get('TMPDIR')) as tmp:
    project = pathlib.Path(tmp)
    components = project / 'src/components'
    components.mkdir(parents=True)
    (project / 'mockup.html').write_text(passed['mockup'])
    shutil.copyfile(repo / passed['libraryFile'], project / '_component-library.html')
    for name, markup in passed['components'].items():
        (components / name).write_text(markup)
    command = ['bun', str(repo / '.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js'), str(project), '--mockup-path', str(project / 'mockup.html'), '--component-library-path', str(project / '_component-library.html'), '--strict']
    for label, name, markup in [
        ('faithful recorded-library pair', 'Content.astro', passed['components']['Content.astro']),
        ('C2 existing class mutation alone (original Hero tag restored)', 'Content.astro', failed['components']['Content.astro']),
        ('C2 remove required text-white class alone', 'Stats.astro', passed['components']['Stats.astro'].replace('class="text-white px-6', 'class="px-6')),
    ]:
        (components / name).write_text(markup)
        result = subprocess.run(command, text=True, capture_output=True)
        print(f'CASE: {label}\nEXIT: {result.returncode}\n{result.stdout}{result.stderr}')
        (components / name).write_text(passed['components'][name])
