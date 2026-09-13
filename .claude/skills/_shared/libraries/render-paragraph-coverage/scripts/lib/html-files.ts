import { readdirSync, statSync } from 'node:fs';
import { relative } from 'node:path';
import type { HtmlPage } from './types';

export function enumerateHtmlPages(distPath: string): HtmlPage[] {
  return walkHtmlFiles(distPath).sort().map((filePath) => ({
    route: routeFromFile(distPath, filePath),
    file_path: filePath,
  }));
}

function walkHtmlFiles(inputPath: string): string[] {
  const stat = statSync(inputPath);
  if (stat.isFile()) return inputPath.endsWith('.html') ? [inputPath] : [];

  const files: string[] = [];
  for (const entry of readdirSync(inputPath, { withFileTypes: true })) {
    const fullPath = `${inputPath}/${entry.name}`;
    if (entry.isDirectory()) files.push(...walkHtmlFiles(fullPath));
    if (entry.isFile() && fullPath.endsWith('.html')) files.push(fullPath);
  }
  return files;
}

function routeFromFile(distPath: string, htmlFile: string): string {
  const relativePath = relative(distPath, htmlFile).replace(/\\/g, '/');
  if (relativePath === 'index.html') return '/';
  if (relativePath.endsWith('/index.html')) return `/${relativePath.slice(0, -'index.html'.length)}`;
  return `/${relativePath}`;
}
