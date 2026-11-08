#!/usr/bin/env bun
/**
 * social-card (social-preview-card leaf, plan D1/D2/D10).
 *
 * Writes <project>/public/og-image.jpg: a 1200x630 JPEG card showing the site
 * name in semantic.colors.<scheme>.brand.onAccent on brand.accent from the
 * design system tokens.yaml. Scheme follows meta.theme_mode (dark->dark,
 * light/both/other->light). A missing input halts
 * SOCIAL_CARD_INPUT_MISSING:<dotted input> before any write.
 *
 * Usage:
 *   bun social-card.ts --project-path <dir> --design-system <dir-or-file>
 *     [--name <site name>]
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import yaml from 'js-yaml';
import sharp from 'sharp';

function halt(input: string): never {
  console.error(`SOCIAL_CARD_INPUT_MISSING:${input}`);
  process.exit(1);
}

const flagValue = (argv: string[], flag: string): string | undefined => {
  const at = argv.indexOf(flag);
  return at >= 0 && argv[at + 1] !== undefined && argv[at + 1] !== '' ? argv[at + 1] : undefined;
};

const xmlEscape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CARD_WIDTH = 1200;
const CARD_HEIGHT = 630;
const MAX_TEXT_WIDTH = 1000;
const MAX_LINES = 3;
const LINE_HEIGHT = 1.25;

interface Tokens {
  meta?: { project?: unknown; theme_mode?: unknown };
  semantic?: { colors?: Record<string, { brand?: { accent?: unknown; onAccent?: unknown } }> };
}

const tokenString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

/** Greedy word wrap to at most maxLines lines that each fit maxWidth at
 * fontSize, measured by the 0.6em average-glyph heuristic; returns undefined
 * when the name cannot fit within maxLines. */
const wrap = (words: string[], fontSize: number, maxWidth: number): string[] | undefined => {
  const fits = (line: string): boolean => line.length * fontSize * 0.6 <= maxWidth;
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (fits(next)) {
      line = next;
      continue;
    }
    if (line === '' && !fits(word)) return undefined;
    lines.push(line);
    line = word;
  }
  if (line !== '') lines.push(line);
  return lines.length <= MAX_LINES ? lines : undefined;
};

const cardSvg = (name: string, accent: string, onAccent: string): string => {
  const words = name.split(/\s+/).filter((w) => w !== '');
  let lines: string[] | undefined;
  let fontSize = 110;
  for (; fontSize >= 12; fontSize -= 4) {
    lines = wrap(words, fontSize, MAX_TEXT_WIDTH);
    if (lines !== undefined) break;
  }
  const block = lines ?? [name];
  const startY = CARD_HEIGHT / 2 - ((block.length - 1) * fontSize * LINE_HEIGHT) / 2;
  const spans = block
    .map((line, i) => {
      const y = startY + i * fontSize * LINE_HEIGHT;
      return `<text x="600" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="DejaVu Sans, sans-serif" font-size="${fontSize}" fill="${onAccent}">${xmlEscape(line)}</text>`;
    })
    .join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="${accent}"/>
  ${spans}
</svg>`;
};

const main = async (): Promise<void> => {
  const argv = process.argv.slice(2);
  const projectPath = flagValue(argv, '--project-path');
  const designSystem = flagValue(argv, '--design-system');
  if (projectPath === undefined) halt('--project-path');
  if (designSystem === undefined) halt('--design-system');

  const resolved = path.resolve(designSystem);
  const tokensPath = fs.existsSync(resolved) && fs.statSync(resolved).isFile() ? resolved : path.join(resolved, 'tokens.yaml');
  if (!fs.existsSync(tokensPath)) halt(`tokens.yaml:${tokensPath}`);
  const tokens = yaml.load(fs.readFileSync(tokensPath, 'utf8')) as Tokens;

  const scheme = tokens.meta?.theme_mode === 'dark' ? 'dark' : 'light';
  const prefix = `semantic.colors.${scheme}.brand`;
  const accent = tokenString(tokens.semantic?.colors?.[scheme]?.brand?.accent) ?? halt(`${prefix}.accent`);
  const onAccent = tokenString(tokens.semantic?.colors?.[scheme]?.brand?.onAccent) ?? halt(`${prefix}.onAccent`);

  const override = flagValue(argv, '--name');
  const name = override !== undefined ? override.trim() : tokenString(tokens.meta?.project) ?? halt('meta.project');
  if (name === '') halt('site name');

  const publicDir = path.join(path.resolve(projectPath), 'public');
  fs.mkdirSync(publicDir, { recursive: true });
  await sharp(Buffer.from(cardSvg(name, accent, onAccent)))
    .jpeg({ quality: 80 })
    .toFile(path.join(publicDir, 'og-image.jpg'));
};

main();
