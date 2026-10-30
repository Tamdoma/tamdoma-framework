
from pathlib import Path
import os, re, subprocess, tempfile
repo = Path.cwd()
source = repo / '.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts'
script = source.read_text().split("describe('desktop nav measure")[0]
script = re.sub(r"from '([.][^']+)'", lambda m: "from '" + str((source.parent / m[1]).resolve()) + "'", script)
script = script.replace("from 'node-html-parser'", "from '" + str(repo / 'node_modules/node-html-parser/dist/index.js') + "'")
script = script.replace("const HERE = fileURLToPath(new URL('.', import.meta.url));", "const HERE = '" + str(source.parent) + "';")
script = script.replace("readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}')", "readFileSync(chromePath, 'utf8').replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}').replace('</header>', '<ul><li><a href=\\\"tel:5550100\\\">Call us</a></li></ul></header>')")
script += """
const dist = renderSite1('review-B', RENDERER_VERSION, true);
const browser = await pageMeasure.launchIsolatedBrowser();
const cases = [['unrelated-header-list', '.site-nav,.site-menu{display:none}', 'none']];
try {
  for (const [name, css, expected] of cases) {
    const server = await variantServer(dist, css);
    try {
      for (const width of [1024,1440]) {
        const fit = await pageMeasure.measureHeaderFit(browser, server.origin+'/', width, 800, null);
        console.log(JSON.stringify({name,width,expected,actual:fit}));
      }
    } finally { await server.close(); }
  }
} finally { await pageMeasure.closeBrowser(browser); cleanup(); }
"""
with tempfile.TemporaryDirectory(prefix='nav-review-b-', dir=os.environ.get('TMPDIR', '/tmp')) as root:
    file = Path(root) / 'probe.ts'
    file.write_text(script)
    result = subprocess.run(['bun', str(file)], cwd=repo)
    raise SystemExit(result.returncode)

