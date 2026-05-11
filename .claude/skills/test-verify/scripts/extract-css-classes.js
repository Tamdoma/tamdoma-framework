#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const selectorParser = require('postcss-selector-parser');

function walkCssFiles(inputPath) {
  const stat = fs.statSync(inputPath);
  if (stat.isFile()) return inputPath.endsWith('.css') ? [inputPath] : [];

  const files = [];
  for (const entry of fs.readdirSync(inputPath, { withFileTypes: true })) {
    const fullPath = path.join(inputPath, entry.name);
    if (entry.isDirectory()) files.push(...walkCssFiles(fullPath));
    if (entry.isFile() && fullPath.endsWith('.css')) files.push(fullPath);
  }
  return files;
}

function expandInput(input) {
  if (input.endsWith('*.css')) {
    return walkCssFiles(path.dirname(input)).filter(file => path.basename(file).endsWith('.css'));
  }
  return walkCssFiles(input);
}

const inputs = process.argv.slice(2);
if (inputs.length === 0) {
  throw new Error('Missing CSS file or directory input');
}

const classNames = new Set();
const processor = selectorParser(selectors => {
  selectors.walkClasses(node => {
    classNames.add(node.value);
  });
});

for (const input of inputs) {
  for (const cssFile of expandInput(input)) {
    const root = postcss.parse(fs.readFileSync(cssFile, 'utf-8'), { from: cssFile });
    root.walkRules(rule => {
      processor.processSync(rule.selector);
    });
  }
}

for (const className of Array.from(classNames).sort()) {
  console.log(className);
}
