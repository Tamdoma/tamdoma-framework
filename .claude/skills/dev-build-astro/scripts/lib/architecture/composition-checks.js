const fs = require('fs');
const path = require('path');
const { walkFilesCached: walkFiles } = require('../walk-files.js');
const { componentMapCandidateDirs } = require('../component-map.js');
const { splitFrontmatter } = require('./scan-helpers.js');

/**
 * Check 16: Composition Map Parity (BLOCKING when composition_maps_path provided)
 *
 * Verifies that built pages match the composition map's section order and coverage.
 * - For CUSTOM pages: checks that page file imports match composition sections in order
 * - For template pages: checks that template file renders sections matching composition
 */
/**
 * Convert comp-* ID to PascalCase component name.
 * comp-hero-section → HeroSection
 * Also returns common variants (with/without trailing 's').
 */
function compIdToPascalVariants(compId) {
  const base = compId.replace(/^comp-/, '').replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
  const variants = [base];
  // Add variant without trailing 's' (e.g., ServicesOverview → ServiceOverview)
  if (base.endsWith('s') && base.length > 3) {
    variants.push(base.slice(0, -1));
  }
  // Add variant with trailing 's'
  if (!base.endsWith('s')) {
    variants.push(base + 's');
  }
  return variants;
}

/**
 * Extract component render order from an Astro page file.
 * Parses the template body (after ---) for <ComponentName tags.
 */
function extractRenderOrder(pageContent) {
  // Split off frontmatter
  const parts = pageContent.split('---');
  const templateBody = parts.length >= 3 ? parts.slice(2).join('---') : pageContent;

  // Match <ComponentName patterns (PascalCase tags)
  const tagPattern = /<([A-Z][A-Za-z0-9]+)/g;
  const renderOrder = [];
  let match;
  while ((match = tagPattern.exec(templateBody)) !== null) {
    const tagName = match[1];
    // Skip common layout/wrapper components
    if (['Layout', 'Fragment', 'BaseLayout', 'PageLayout', 'Head', 'Script', 'SEO'].includes(tagName)) continue;
    renderOrder.push(tagName);
  }
  return renderOrder;
}

/**
 * Extract import statements to get imported component names from an Astro file.
 */
function extractImportedComponents(pageContent) {
  const importPattern = /import\s+(\w+)\s+from\s+['"][^'"]*\.astro['"]/g;
  const imports = [];
  let match;
  while ((match = importPattern.exec(pageContent)) !== null) {
    imports.push(match[1]);
  }
  return imports;
}

function checkCompositionParity(projectPath, compositionMapsPath, strict) {
  if (!compositionMapsPath || !fs.existsSync(compositionMapsPath)) {
    return { ok: true, message: 'Composition maps not provided — skipped', files: [] };
  }

  const violations = [];

  // Scan custom compositions — verify render ORDER matches composition section order
  const customDir = path.join(compositionMapsPath, 'custom');
  if (fs.existsSync(customDir)) {
    for (const file of walkFiles(customDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!composition.sections || !Array.isArray(composition.sections)) continue;

        const expectedComponents = composition.sections
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map(s => s.component);

        const slug = path.relative(customDir, file).replace(/\.json$/, '').replace(/\\/g, '/');
        const pagesDir = path.join(projectPath, 'src', 'pages');
        const pageFiles = walkFiles(pagesDir, '.astro');
        const matchingPage = pageFiles.find(p => {
          const relPage = path.relative(pagesDir, p).replace(/\\/g, '/').replace(/\.astro$/, '');
          return relPage === slug || relPage === slug + '/index' || (relPage === 'index' && slug === 'homepage');
        });

        if (!matchingPage) {
          violations.push(`${slug}: No page file found for custom composition`);
          continue;
        }

        const pageContent = fs.readFileSync(matchingPage, 'utf8');
        const importedComponents = extractImportedComponents(pageContent);
        const renderOrder = extractRenderOrder(pageContent);

        // Check 1: Every composition component has a matching import
        for (const comp of expectedComponents) {
          const variants = compIdToPascalVariants(comp);
          const hasImport = variants.some(v => importedComponents.includes(v));
          if (!hasImport) {
            violations.push(`${slug}: Missing import for ${comp} (expected one of: ${variants.join(', ')})`);
          }
        }

        // Check 2: Render order matches composition section order (1:1 sequential)
        // Filter render order to only include components that match composition entries
        const compositionPascalSets = expectedComponents.map(c => new Set(compIdToPascalVariants(c)));
        const relevantRenderOrder = renderOrder.filter(tag =>
          compositionPascalSets.some(variants => variants.has(tag))
        );

        // Compare sequences
        if (relevantRenderOrder.length !== expectedComponents.length) {
          violations.push(`${slug}: Render count mismatch — composition has ${expectedComponents.length} sections, page renders ${relevantRenderOrder.length} matching components`);
        } else {
          for (let i = 0; i < expectedComponents.length; i++) {
            const variants = compIdToPascalVariants(expectedComponents[i]);
            if (!variants.includes(relevantRenderOrder[i])) {
              violations.push(`${slug}: Order mismatch at position ${i + 1} — composition expects ${expectedComponents[i]} (${variants[0]}) but page renders ${relevantRenderOrder[i]}`);
            }
          }
        }

        // Check 3: No extra components in render that aren't in composition
        const allCompositionVariants = new Set(expectedComponents.flatMap(c => compIdToPascalVariants(c)));
        const extraComponents = renderOrder.filter(tag => !allCompositionVariants.has(tag));
        // Only warn about extra section-level components (skip common wrappers)
        const wrapperNames = new Set(['Header', 'Footer', 'Navigation', 'Nav', 'Breadcrumb', 'Breadcrumbs']);
        const trueExtras = extraComponents.filter(c => !wrapperNames.has(c));
        if (trueExtras.length > 0) {
          violations.push(`${slug}: Extra components not in composition: ${trueExtras.join(', ')}`);
        }
      } catch (e) {
        violations.push(`${path.basename(file)}: Parse error — ${e.message}`);
      }
    }
  }

  // Scan template compositions — verify dynamic route exists and references contentArea.sections
  const templatesDir = path.join(compositionMapsPath, 'templates');
  if (fs.existsSync(templatesDir)) {
    for (const file of walkFiles(templatesDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const sections = composition.contentArea?.sections || composition.sections;
        if (!sections || !Array.isArray(sections)) continue;

        const templateType = composition.templateType || path.basename(file, '.json');
        const expectedCount = sections.length;

        if (expectedCount === 0) {
          violations.push(`Template ${templateType}: Empty sections array`);
        }

        // Verify all component references are valid comp-* format
        for (const section of sections) {
          if (section.component && !/^comp-[a-z0-9]+(-[a-z0-9]+)*$/.test(section.component)) {
            violations.push(`Template ${templateType}: Invalid component ID "${section.component}"`);
          }
        }

        // Find matching dynamic route file
        const pagesDir = path.join(projectPath, 'src', 'pages');
        if (fs.existsSync(pagesDir)) {
          const allPageFiles = walkFiles(pagesDir, '.astro');
          // Look for [slug].astro or [...slug].astro in a type-named directory
          const typeLower = templateType.toLowerCase();
          const dynamicRoute = allPageFiles.find(p => {
            const rel = path.relative(pagesDir, p).replace(/\\/g, '/');
            return rel.includes('[') && (
              rel.startsWith(typeLower + '/') ||
              rel.startsWith(typeLower + 's/') ||
              path.basename(p, '.astro').includes(typeLower)
            );
          });

          if (dynamicRoute) {
            const routeContent = fs.readFileSync(dynamicRoute, 'utf8');
            const sortedSections = [...sections].sort((a, b) => (a.order || 0) - (b.order || 0));

            // Check 1: All section components are referenced
            for (const section of sortedSections) {
              if (!section.component) continue;
              const variants = compIdToPascalVariants(section.component);
              const hasRef = variants.some(v => routeContent.includes(v));
              if (!hasRef) {
                violations.push(`Template ${templateType}: Dynamic route missing reference to ${section.component}`);
              }
            }

            // Check 2: Render ORDER matches composition section order
            const templateRenderOrder = extractRenderOrder(routeContent);
            const compositionPascalSets = sortedSections
              .filter(s => s.component)
              .map(s => new Set(compIdToPascalVariants(s.component)));
            const relevantRender = templateRenderOrder.filter(tag =>
              compositionPascalSets.some(variants => variants.has(tag))
            );

            const expectedComponents = sortedSections.filter(s => s.component).map(s => s.component);
            if (relevantRender.length !== expectedComponents.length) {
              violations.push(`Template ${templateType}: Render count mismatch — composition has ${expectedComponents.length} sections, route renders ${relevantRender.length} matching components`);
            }
            if (relevantRender.length > 0 && expectedComponents.length > 0) {
              for (let i = 0; i < Math.min(expectedComponents.length, relevantRender.length); i++) {
                const variants = compIdToPascalVariants(expectedComponents[i]);
                if (!variants.includes(relevantRender[i])) {
                  violations.push(`Template ${templateType}: Order mismatch at position ${i + 1} — composition expects ${expectedComponents[i]} but route renders ${relevantRender[i]}`);
                }
              }
            }

            // Check 3: Background-class parity for sections with specified backgrounds
            for (const section of sortedSections) {
              if (!section.component || !section.background) continue;
              const variants = compIdToPascalVariants(section.component);
              // Check if the route file contains the expected background class near the component
              if (!routeContent.includes(section.background)) {
                if (strict) {
                  violations.push(`Template ${templateType}: Background "${section.background}" for ${section.component} not found in route file`);
                } else {
                  console.log(`  [WARN] Template ${templateType}: Background "${section.background}" for ${section.component} not found in route file`);
                }
              }
            }
          }
          if (!dynamicRoute) {
            if (strict) {
              violations.push(`Template ${templateType}: No dynamic route found — composition specifies ${sections.length} sections but no matching [slug].astro route exists`);
            } else {
              console.log(`  [WARN] Template ${templateType}: No dynamic route found — template may use a different naming convention`);
            }
          }
        }
      } catch (e) {
        violations.push(`${path.basename(file)}: Parse error — ${e.message}`);
      }
    }
  }

  if (violations.length > 0) {
    return { ok: false, message: `Composition parity violations found: ${violations.length}`, files: violations };
  }
  return { ok: true, message: 'Composition map parity verified', files: [] };
}

// Check 17: Overflow compliance (BLOCKING when composition_maps_path + component_library_path provided)
// Verifies:
//   a) Sections with overflow triggers (composition overflow:true or component maxParagraphs) have
//      overflow rendering in their page files (split pattern + overflow subsection markup).
//   b) All set:html in overflow regions use md() (sanitization invariant).
//   c) Strategy-specific structural requirements: "accordion" uses <details>/<summary>,
//      "readmore" has aria-expanded/aria-controls attributes.
function checkOverflowCompliance(projectPath, compositionMapsPath, componentLibraryPath, mockupPath) {
  if (!compositionMapsPath || !fs.existsSync(compositionMapsPath)) {
    return { ok: true, message: 'Composition maps not provided — overflow check skipped', files: [] };
  }

  // Load component map to discover overflow-capable components
  const overflowComponents = {}; // componentId -> { maxParagraphs, hasOverflowClasses, strategies }
  const candidatePaths = componentMapCandidateDirs(componentLibraryPath, mockupPath);
  for (const base of candidatePaths) {
    const mapPath = path.join(base, '_component-map.json');
    if (fs.existsSync(mapPath)) {
      try {
        const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf-8'));
        const components = mapData.components || {};
        for (const [id, entry] of Object.entries(components)) {
          if (entry.contentArea && (entry.contentArea.maxParagraphs != null || entry.contentArea.overflow)) {
            overflowComponents[id] = {
              maxParagraphs: entry.contentArea.maxParagraphs ?? null,
              hasOverflowClasses: !!entry.contentArea.overflow,
              strategies: entry.contentArea.overflowStrategies || ['subsection'],
              astroComponent: entry.astroComponent || null,
            };
          }
        }
        break;
      } catch (_) { /* map unreadable */ }
    }
  }

  const violations = [];

  // Scan custom compositions for overflow-triggering sections
  const customDir = path.join(compositionMapsPath, 'custom');
  if (fs.existsSync(customDir)) {
    for (const file of walkFiles(customDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!composition.sections || !Array.isArray(composition.sections)) continue;
        const slug = path.relative(customDir, file).replace(/\.json$/, '').replace(/\\/g, '/');

        const overflowSections = composition.sections.filter(s => {
          if (s.overflow === true) return true;
          if (s.component && overflowComponents[s.component]?.maxParagraphs != null) return true;
          return false;
        });

        if (overflowSections.length === 0) continue;

        // Find matching page file
        const pagesDir = path.join(projectPath, 'src', 'pages');
        const pageFiles = fs.existsSync(pagesDir) ? walkFiles(pagesDir, '.astro') : [];
        const matchingPage = pageFiles.find(p => {
          const relPage = path.relative(pagesDir, p).replace(/\\/g, '/').replace(/\.astro$/, '');
          return relPage === slug || relPage === slug + '/index' || (relPage === 'index' && slug === 'homepage');
        });

        if (!matchingPage) continue; // composition parity check (17) already catches missing pages

        const pageContent = fs.readFileSync(matchingPage, 'utf8');
        const relPage = path.relative(projectPath, matchingPage);

        for (const section of overflowSections) {
          const compId = section.component;
          const resolvedStrategy = section.overflowStrategy
            || (overflowComponents[compId]?.strategies?.[0])
            || 'subsection';

          // a) Check for paragraph split pattern (split(/\n\n/) or split on paragraph boundaries)
          const hasSplitPattern = /\.split\(\s*\/\\n\\n/.test(pageContent) || /\.split\(\s*\/\n\n/.test(pageContent);
          if (!hasSplitPattern) {
            violations.push({
              file: relPage,
              section: compId,
              issue: `No paragraph split pattern found — overflow section "${compId}" requires content partitioning`
            });
          }

          // b) Check for overflow rendering markup (strategy-specific)
          if (resolvedStrategy === 'accordion') {
            if (!/<details[\s>]/.test(pageContent) || !/<summary[\s>]/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Strategy "accordion" requires <details>/<summary> elements but none found`
              });
            }
          } else if (resolvedStrategy === 'readmore') {
            if (!/aria-expanded/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Strategy "readmore" requires aria-expanded attribute for accessibility but none found`
              });
            }
            if (!/aria-controls/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Strategy "readmore" requires aria-controls attribute for accessibility but none found`
              });
            }
          }

          // c) Check that all set:html in overflow regions use md() — scan for any bare set:html not using md()
          // This is already covered by Check 14 (bare prose interpolation), but we verify no
          // set:html={overflowHtml} without md() wrapping upstream
          const bareOverflowHtml = /set:html\s*=\s*\{\s*overflow(?:Html|Content)\s*\}/;
          if (bareOverflowHtml.test(pageContent)) {
            // Verify that the overflow variable was created via md()
            const { frontmatter } = splitFrontmatter(pageContent);
            const overflowVarAssignment = /(?:overflow(?:Html|Content))\s*=\s*(?:.*md\(|.*\?\s*md\()/;
            if (!overflowVarAssignment.test(frontmatter)) {
              violations.push({
                file: relPage,
                section: compId,
                issue: `Overflow content variable used in set:html but not created via md() — sanitization violation`
              });
            }
          }
        }
      } catch (e) {
        violations.push({
          file: path.basename(file),
          section: '-',
          issue: `Parse error — ${e.message}`
        });
      }
    }
  }

  // Scan template compositions for overflow-triggering content area sections
  const templatesDir = path.join(compositionMapsPath, 'templates');
  if (fs.existsSync(templatesDir)) {
    for (const file of walkFiles(templatesDir, '.json')) {
      try {
        const composition = JSON.parse(fs.readFileSync(file, 'utf8'));
        const sections = composition.contentArea?.sections || composition.sections;
        if (!sections || !Array.isArray(sections)) continue;
        const templateType = composition.templateType || path.basename(file, '.json');

        const overflowSections = sections.filter(s => {
          if (s.overflow === true) return true;
          if (s.component && overflowComponents[s.component]?.maxParagraphs != null) return true;
          return false;
        });

        if (overflowSections.length === 0) continue;

        // Find matching dynamic route
        const pagesDir = path.join(projectPath, 'src', 'pages');
        if (!fs.existsSync(pagesDir)) continue;
        const allPageFiles = walkFiles(pagesDir, '.astro');
        const typeLower = templateType.toLowerCase();
        const dynamicRoute = allPageFiles.find(p => {
          const rel = path.relative(pagesDir, p).replace(/\\/g, '/');
          return rel.includes('[') && (
            rel.startsWith(typeLower + '/') ||
            rel.startsWith(typeLower + 's/') ||
            path.basename(p, '.astro').includes(typeLower)
          );
        });

        if (!dynamicRoute) continue; // composition parity handles missing routes

        const pageContent = fs.readFileSync(dynamicRoute, 'utf8');
        const relPage = path.relative(projectPath, dynamicRoute);

        // Same checks as custom pages
        const hasSplitPattern = /\.split\(\s*\/\\n\\n/.test(pageContent) || /\.split\(\s*\/\n\n/.test(pageContent);
        if (!hasSplitPattern) {
          violations.push({
            file: relPage,
            section: `template:${templateType}`,
            issue: `No paragraph split pattern found — template has overflow-triggering sections but no content partitioning`
          });
        }

        for (const section of overflowSections) {
          const resolvedStrategy = section.overflowStrategy
            || (overflowComponents[section.component]?.strategies?.[0])
            || 'subsection';

          if (resolvedStrategy === 'accordion') {
            if (!/<details[\s>]/.test(pageContent) || !/<summary[\s>]/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: section.component || `template:${templateType}`,
                issue: `Strategy "accordion" requires <details>/<summary> elements but none found`
              });
            }
          } else if (resolvedStrategy === 'readmore') {
            if (!/aria-expanded/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: section.component || `template:${templateType}`,
                issue: `Strategy "readmore" requires aria-expanded for accessibility but none found`
              });
            }
            if (!/aria-controls/.test(pageContent)) {
              violations.push({
                file: relPage,
                section: section.component || `template:${templateType}`,
                issue: `Strategy "readmore" requires aria-controls for accessibility but none found`
              });
            }
          }
        }
      } catch (e) {
        violations.push({
          file: path.basename(file),
          section: '-',
          issue: `Parse error — ${e.message}`
        });
      }
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `Found ${violations.length} overflow compliance violation(s)`
      : 'Overflow compliance verified'
  };
}

// Check 18: CUSTOM Page File Strategy (BLOCKING — hard architectural invariant)
// Verifies that every CUSTOM composition has a dedicated .astro page file and is NOT
// served by a dynamic route ([slug].astro or [...slug].astro).
function checkCustomPageFileStrategy(projectPath, compositionMapsPath) {
  if (!compositionMapsPath) {
    return { ok: true, message: 'Skipping CUSTOM page file strategy (no composition maps path)', files: [] };
  }

  const customDir = path.join(compositionMapsPath, 'custom');
  if (!fs.existsSync(customDir)) {
    return { ok: true, message: 'No custom compositions directory — skipping', files: [] };
  }

  const pagesDir = path.join(projectPath, 'src', 'pages');
  if (!fs.existsSync(pagesDir)) {
    return { ok: true, message: 'No src/pages directory — skipping', files: [] };
  }

  const pageFiles = walkFiles(pagesDir, '.astro');
  const dynamicRoutes = pageFiles.filter(p => {
    const rel = path.relative(pagesDir, p).replace(/\\/g, '/');
    return rel.includes('[');
  });

  const violations = [];
  const customFiles = walkFiles(customDir, '.json');

  for (const file of customFiles) {
    // Derive canonical slug from relative path under custom/ (handles nested dirs)
    const relPath = path.relative(customDir, file);
    const slug = relPath.replace(/\.json$/, '').replace(/\\/g, '/');

    // Look for a dedicated page file: <slug>.astro or <slug>/index.astro (+ homepage alias)
    const hasDedicatedFile = pageFiles.some(p => {
      const relPage = path.relative(pagesDir, p).replace(/\\/g, '/');
      const pagePath = relPage.replace(/\.astro$/, '');
      return pagePath === slug || pagePath === slug + '/index' || (pagePath === 'index' && slug === 'homepage');
    });

    if (!hasDedicatedFile) {
      // Filter to dynamic routes that could serve this slug (same directory family).
      // Strip bracketed segments from route parent so nested forms like services/[slug]/index.astro
      // resolve to the static prefix "services/" for comparison.
      const relevantRoutes = dynamicRoutes.filter(d => {
        const relDynamic = path.relative(pagesDir, d).replace(/\\/g, '/');
        const segments = relDynamic.split('/').slice(0, -1); // drop filename
        const staticPrefix = segments.filter(s => !s.includes('[')).join('/');
        const prefix = staticPrefix ? staticPrefix + '/' : '';
        return slug.startsWith(prefix);
      });
      const servingDynamic = relevantRoutes.length > 0
        ? relevantRoutes.map(d => path.relative(pagesDir, d).replace(/\\/g, '/')).join(', ')
        : null;

      const msg = servingDynamic
        ? `${slug}: No dedicated .astro file found — may be served by dynamic route (${servingDynamic}). CUSTOM pages MUST have individual page files.`
        : `${slug}: No dedicated .astro file found. CUSTOM pages MUST have individual page files.`;
      violations.push(msg);
    }
  }

  return {
    ok: violations.length === 0,
    files: violations,
    message: violations.length > 0
      ? `CUSTOM page file strategy violations: ${violations.length}`
      : 'CUSTOM page file strategy verified — all custom pages have dedicated files'
  };
}

module.exports = { checkCompositionParity, checkOverflowCompliance, checkCustomPageFileStrategy };
