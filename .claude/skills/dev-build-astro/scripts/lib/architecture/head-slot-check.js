const fs = require('fs');
const path = require('path');

// Check 25: Page-specific head slot carrier in BaseLayout.astro (BLOCKING)
function checkHeadSlotCarrier(projectPath) {
  const baseLayoutPath = path.join(projectPath, 'src', 'layouts', 'BaseLayout.astro');
  if (!fs.existsSync(baseLayoutPath)) {
    return {
      ok: false,
      files: [{
        file: 'src/layouts/BaseLayout.astro',
        line: 1,
        detail: 'Missing BaseLayout.astro for page-specific head slot carrier'
      }],
      message: 'LAYOUT_HEADSLOT_MISSING: BaseLayout.astro must preserve <slot name="head" />'
    };
  }

  const relativeFile = path.relative(projectPath, baseLayoutPath);
  const content = fs.readFileSync(baseLayoutPath, 'utf-8');
  const headSlotPattern = /<slot\b(?=[^>]*\bname=(?:"head"|'head'))[^>]*(?:\/>|>\s*<\/slot>)/i;
  const match = headSlotPattern.exec(content.replace(/<!--[\s\S]*?-->/g, ''));

  return {
    ok: match !== null,
    files: match === null ? [{
      file: relativeFile,
      line: 1,
      detail: 'Missing <slot name="head" /> carrier for page-specific robots/preload/meta tags'
    }] : [],
    message: match === null
      ? 'LAYOUT_HEADSLOT_MISSING: BaseLayout.astro must preserve <slot name="head" />'
      : 'BaseLayout.astro preserves the page-specific head slot carrier'
  };
}

module.exports = { checkHeadSlotCarrier };
