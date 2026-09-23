/**
 * landing-measures.mjs — in-page eval expressions for landing variants.
 *
 * Each export is a JS source string evaluated in the page via browser-core
 * 'eval'; each returns a JSON string. Measured fields only: no verdicts,
 * no thresholds. review-variants.mjs evaluates them only when the loaded
 * plan has meta.landing === true.
 */

// First screen at the current viewport: visible text snippets plus
// interactive controls whose bounding rect intersects the viewport.
// Text comes from elements with a direct non-empty text node (each
// snippet reported once at its shallowest element). Controls are
// a, button, input, select, textarea, [role=button].
export const EXPR_FIRST_SCREEN = `JSON.stringify((() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const inView = (e) => {
    const r = e.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    if (r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const text = [...document.querySelectorAll('body *')].filter((e) => {
    if (!inView(e)) return false;
    return [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
  }).map((e) => [...e.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent.trim())
    .filter(Boolean)
    .join(' ')
    .slice(0, 40)).slice(0, 20);
  const controls = [...document.querySelectorAll('a, button, input, select, textarea, [role=button]')]
    .filter(inView)
    .map((e) => {
      const c = { tag: e.tagName.toLowerCase(), text: (e.innerText || e.value || e.getAttribute('placeholder') || '').trim().slice(0, 40) };
      const href = e.getAttribute('href');
      if (href) c.href = href;
      return c;
    });
  return { text, controls };
})())`;

// Conversion actions: distinct destinations of links, buttons, and forms.
// Links inside <nav> are navigation, not conversion, and are excluded.
// Destination rule: anchor href; form action || '#'+id || '#form';
// a button inside a form takes that form's destination, else
// 'button:'+text. Repeats to one destination collapse into one entry
// with an element count.
export const EXPR_CONVERSION_ACTIONS = `JSON.stringify((() => {
  const formDest = (f) => f.getAttribute('action') || (f.id ? '#' + f.id : '#form');
  const groups = new Map();
  const add = (dest) => groups.set(dest, (groups.get(dest) || 0) + 1);
  for (const a of document.querySelectorAll('a[href]')) {
    if (a.closest('nav')) continue;
    add(a.getAttribute('href'));
  }
  for (const f of document.querySelectorAll('form[action]')) add(formDest(f));
  for (const b of document.querySelectorAll('button')) {
    const f = b.closest('form');
    add(f ? formDest(f) : 'button:' + (b.innerText || '').trim().slice(0, 40));
  }
  return [...groups.entries()].map(([destination, elements]) => ({ destination, elements }));
})())`;
