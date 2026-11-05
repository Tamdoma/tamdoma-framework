// Shared HTML element scanner for comp-* blocks (template-anchor-ids D2).
// Moved verbatim from verify-mockup-fidelity.js so the composition binding
// checker can read inner ids inside each comp block: the checker collects
// fragment anchors per mounted component, the verifier compares library
// structure against built components.

// Quote-aware tag tokenizer. `<tag ...>` and `</tag>` tokens are resolved into
// elements with source ranges through an element stack, so descendant lookups
// (the comp-wrapper data-section root) match nested elements at any depth,
// e.g. <div data-section> inside <dl>. Comments are skipped as whole tokens.
function scanElements(source) {
  const elements = [];
  const stack = [];
  const re = /<!--[\s\S]*?-->|<(?:[^>"']|"[^"]*"|'[^']*')+>/g;
  let m;
  while ((m = re.exec(source)) !== null) {
    const tok = m[0];
    if (tok.startsWith('<!--') || tok.startsWith('<!') || tok.startsWith('<?')) continue;
    const close = /^<\/\s*([a-zA-Z][a-zA-Z0-9-]*)/.exec(tok);
    if (close) {
      const name = close[1].toLowerCase();
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === name) {
          for (let j = stack.length - 1; j >= i; j--) stack[j].end = m.index + tok.length;
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const open = /^<\s*([a-zA-Z][a-zA-Z0-9-]*)/.exec(tok);
    if (!open) continue;
    const el = { tag: open[1].toLowerCase(), start: m.index, end: m.index + tok.length, openTag: tok };
    elements.push(el);
    if (!/\/\s*>$/.test(tok)) stack.push(el);
  }
  return elements;
}

function normalizeWhitespace(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value;
}

function attrValue(openTag, name) {
  const m = openTag.match(new RegExp('\\b' + name + '\\s*=\\s*(["\'])([\\s\\S]*?)\\1', 'i'));
  return m ? m[2] : null;
}

function extractCompSections(html) {
  const elements = scanElements(html);
  const sections = [];
  for (const el of elements) {
    const id = attrValue(el.openTag, 'id');
    if (id === null || !id.startsWith('comp-')) continue;
    sections.push({
      compId: id,
      tag: el.tag,
      class: normalizeWhitespace(attrValue(el.openTag, 'class')),
      openTag: el.openTag,
      start: el.start,
      end: el.end,
    });
  }
  return { sections, elements };
}

module.exports = { scanElements, attrValue, extractCompSections };
