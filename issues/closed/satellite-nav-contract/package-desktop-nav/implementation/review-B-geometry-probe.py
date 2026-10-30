
from pathlib import Path
import os, re, subprocess, tempfile
repo = Path.cwd()
source = repo / '.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts'
script = source.read_text().split("describe('desktop nav measure")[0]
script = re.sub(r"from '([.][^']+)'", lambda m: "from '" + str((source.parent / m[1]).resolve()) + "'", script)
script = script.replace("from 'node-html-parser'", "from '" + str(repo / 'node_modules/node-html-parser/dist/index.js') + "'")
script = script.replace("const HERE = fileURLToPath(new URL('.', import.meta.url));", "const HERE = '" + str(source.parent) + "';")
script += """
const dist = renderSite1('review-B', RENDERER_VERSION, true);
const browser = await pageMeasure.launchIsolatedBrowser();
const cases = [
  ['two-visible-lists', '.site-menu > summary{display:none} .site-menu::details-content{content-visibility:visible} .site-menu>ul,.site-nav>ul{display:block;list-style:none;margin:0;padding:0}', 'both'],
  ['left-viewport-overflow', '.site-menu{display:none} .site-nav{margin-left:100px;width:800px} .site-nav>ul{display:block;list-style:none;margin:0;padding:0} .site-nav a{display:block;transform:translateX(-200px)}', 'overflow_px > 0'],
  ['left-container-overflow', '.site-menu{display:none} .site-nav{margin-left:100px;width:800px} .site-nav>ul{display:block;list-style:none;margin:0;padding:0} .site-nav a{display:block;transform:translateX(-30px)}', 'overflow_px > 0'],
];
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

