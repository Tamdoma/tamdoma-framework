function normalizeN1MatchText(value) {
  return typeof value === 'string' ? value.toLowerCase().trim().replace(/\s+/g, ' ') : '';
}

function slugifyN1Heading(value) {
  return normalizeN1MatchText(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
}

function customN1MatchHeadings(section) {
  const props = section.props;
  if (!props || typeof props !== 'object' || Array.isArray(props)) return [];
  const values = [];
  const eyebrow = normalizeN1MatchText(props.eyebrow);
  if (eyebrow.length > 0) values.push(props.eyebrow);
  const heading = normalizeN1MatchText(props.heading);
  if (heading.length > 0) values.push(props.heading);
  return values;
}

function normalizeDuplicateText(value) {
  return typeof value === 'string' ? value.toLowerCase().trim().replace(/\s+/g, ' ') : '';
}

function duplicateContentSignature(entry) {
  const body = normalizeDuplicateText(entry.body);
  const blocks = Array.isArray(entry.blocks)
    ? entry.blocks.map((block) => {
      if (!block || typeof block !== 'object' || Array.isArray(block)) {
        return { heading: '', content: '', shape: '' };
      }
      return {
        heading: normalizeDuplicateText(block.heading),
        content: normalizeDuplicateText(block.content),
        shape: normalizeDuplicateText(block.shape)
      };
    })
    : [];
  const hasContent = body.length > 0 || blocks.some((block) => block.heading.length > 0 || block.content.length > 0);
  return hasContent ? JSON.stringify({ body, blocks }) : '';
}

module.exports = { normalizeN1MatchText, customN1MatchHeadings, slugifyN1Heading, duplicateContentSignature };
