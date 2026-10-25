/**
 * Shared Click - All Elements selector handling for the GTM import scripts.
 *
 * expandClickSelector turns each real branch of a comma-separated selector
 * list into `branch, branch *` so an All Elements trigger matches the target
 * or any descendant. postcss-selector-parser splits on real top-level commas
 * only: commas inside :is(...), quoted attribute values and escaped colons
 * stay inside their branch. The parser accepts `a,`, `a,,b` and `a >` and
 * throws a bare TypeError on `'a['`, so this module adds those refusals
 * itself; pseudo-class validity is left to the browser (element.matches).
 */

const parser = require('postcss-selector-parser');

class ClickSelectorError extends Error {
  constructor(selector, reason) {
    super(`selector ${JSON.stringify(selector)}: ${reason}`);
    this.name = 'ClickSelectorError';
    this.selector = selector;
  }
}

function selectorRoot(selector) {
  try {
    return parser().astSync(selector);
  } catch (error) {
    throw new ClickSelectorError(selector, error.message);
  }
}

function selectorBranches(root) {
  return root.nodes
    .filter((node) => node.type === 'selector')
    .map((node) => {
      const trimmed = node.clone();
      trimmed.spaces.before = '';
      trimmed.spaces.after = '';
      return trimmed;
    });
}

function validateClickSelector(selector) {
  const root = selectorRoot(selector);
  const branches = selectorBranches(root);
  // the parser drops the trailing empty branch of `a,` onto root.trailingComma
  // and keeps interior/leading empty branches as empty selector nodes
  if (root.trailingComma || branches.length === 0) {
    throw new ClickSelectorError(selector, 'contains an empty branch');
  }
  for (const branch of branches) {
    const text = branch.toString().trim();
    const nodes = branch.nodes.filter((node) => node.type !== 'comment');
    if (nodes.length === 0) {
      throw new ClickSelectorError(selector, 'contains an empty branch');
    }
    const last = nodes[nodes.length - 1];
    if (last && last.type === 'combinator') {
      throw new ClickSelectorError(selector, `branch ${JSON.stringify(text)} ends in a combinator`);
    }
  }
  return branches;
}

function expandClickSelector(selector) {
  const branches = validateClickSelector(selector).map((branch) => branch.toString().trim());
  const existing = new Set(branches);
  const emitted = [];
  const partners = new Set();
  for (const branch of branches) {
    // a branch that is already another listed branch's partner gains none,
    // so an already expanded list comes back unchanged
    if (branches.some((other) => `${other} *` === branch)) continue;
    const partner = `${branch} *`;
    if (existing.has(partner) || partners.has(partner)) continue;
    partners.add(partner);
    emitted.push(partner);
  }
  return [...branches, ...emitted].join(', ');
}

module.exports = {
  expandClickSelector,
  validateClickSelector,
  ClickSelectorError
};
