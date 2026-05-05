export function escapeText(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function attrsToString(attrs) {
  return Object.entries(attrs)
    .filter(([, value]) => value !== false && value !== null && value !== undefined)
    .map(([key, value]) => `${key}="${escapeText(value)}"`)
    .join(' ');
}

export function tag(name, attrs, children) {
  const attrString = attrsToString(attrs);
  const open = attrString.length > 0 ? `<${name} ${attrString}>` : `<${name}>`;
  return `${open}${children.join('')}</${name}>`;
}

export function selfClosingTag(name, attrs) {
  const attrString = attrsToString(attrs);
  return attrString.length > 0 ? `<${name} ${attrString}/>` : `<${name}/>`;
}

export function svgDocument(attrs, children) {
  return tag('svg', { xmlns: 'http://www.w3.org/2000/svg', ...attrs }, children);
}
