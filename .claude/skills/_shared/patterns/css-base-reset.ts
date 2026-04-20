/**
 * CSS Base Reset Pattern
 * @version 1.0.0
 *
 * Cross-browser CSS reset for consistent styling baseline.
 * Based on modern reset principles (Eric Meyer + Josh Comeau).
 *
 * Usage:
 *   const resetCSS = getBaseReset();
 *   document.head.appendChild(createStyleElement(resetCSS));
 */

/**
 * Modern CSS reset string
 * Includes box-sizing, margin reset, and reasonable defaults
 */
export const baseReset = `
/* Box sizing rules */
*,
*::before,
*::after {
  box-sizing: border-box;
}

/* Remove default margin and padding */
* {
  margin: 0;
  padding: 0;
}

/* Prevent font size inflation */
html {
  -moz-text-size-adjust: none;
  -webkit-text-size-adjust: none;
  text-size-adjust: none;
}

/* Remove list styles on ul, ol with list role */
ul[role='list'],
ol[role='list'] {
  list-style: none;
}

/* Set core body defaults */
body {
  min-height: 100vh;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

/* Set shorter line heights on headings and interactive elements */
h1, h2, h3, h4,
button, input, label {
  line-height: 1.1;
}

/* Balance text wrapping on headings */
h1, h2, h3, h4 {
  text-wrap: balance;
}

/* A elements without class get default styles */
a:not([class]) {
  text-decoration-skip-ink: auto;
  color: currentColor;
}

/* Make images easier to work with */
img,
picture,
svg {
  max-width: 100%;
  display: block;
}

/* Inherit fonts for inputs and buttons */
input,
button,
textarea,
select {
  font: inherit;
}

/* Text area styling */
textarea:not([rows]) {
  min-height: 10em;
}

/* Focus visible for accessibility */
:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* Anything targeted by anchor should have scroll margin */
:target {
  scroll-margin-block: 5ex;
}
`;

/**
 * Minimal reset for embeddable widgets
 * Lighter than full reset, scoped to container
 */
export const widgetReset = `
.widget-root {
  all: initial;
  display: block;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 16px;
  line-height: 1.5;
  color: #1a1a1a;
}

.widget-root *,
.widget-root *::before,
.widget-root *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.widget-root img {
  max-width: 100%;
  height: auto;
}

.widget-root button {
  font: inherit;
  cursor: pointer;
  border: none;
  background: none;
}
`;

/**
 * Get base reset CSS string
 * @param type - 'full' for complete reset, 'widget' for minimal
 */
export function getBaseReset(type: 'full' | 'widget' = 'full'): string {
  return type === 'full' ? baseReset : widgetReset;
}

/**
 * Create a style element with CSS content
 * @param css - CSS string
 * @param id - Optional ID for the style element
 */
export function createStyleElement(css: string, id?: string): HTMLStyleElement {
  const style = document.createElement('style');
  if (id) style.id = id;
  style.textContent = css;
  return style;
}
