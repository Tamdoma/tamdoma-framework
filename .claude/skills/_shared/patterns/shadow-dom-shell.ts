/**
 * Shadow DOM Shell Pattern
 * @version 1.0.0
 *
 * Provides Shadow DOM encapsulation for embeddable widgets.
 * Isolates styles and DOM from host page.
 *
 * Usage:
 *   const shell = createShadowShell('my-widget');
 *   shell.adoptStyles(cssString);
 *   shell.setContent(htmlString);
 *   document.body.appendChild(shell.element);
 */

interface ShadowShell {
  element: HTMLElement;
  shadow: ShadowRoot;
  /**
   * Legacy style injection path. Requires `style-src 'unsafe-inline'` under strict CSP.
   */
  setStyles: (css: string) => void;
  /**
   * CSP-safe style adoption path for browsers with constructable stylesheet support.
   * Browser floor: Chromium 73+, Firefox 101+, Safari 16.4+.
   */
  adoptStyles: (css: string) => void;
  setContent: (html: string) => void;
  destroy: () => void;
}

/**
 * Create a Shadow DOM shell for widget encapsulation
 * @param tagName - Custom element tag name (must contain hyphen)
 * @param mode - Shadow root mode ('open' or 'closed')
 */
export function createShadowShell(
  tagName: string,
  mode: ShadowRootMode = 'open'
): ShadowShell {
  // Validate tag name (custom elements must contain hyphen)
  if (!tagName.includes('-')) {
    throw new Error(`Custom element tag must contain hyphen: ${tagName}`);
  }

  // Create container element
  const element = document.createElement(tagName);

  // Attach shadow root
  const shadow = element.attachShadow({ mode });

  // Create content container
  const contentElement = document.createElement('div');
  contentElement.className = 'shadow-content';
  shadow.appendChild(contentElement);

  let styleElement: HTMLStyleElement | null = null;

  const ensureStyleElement = (): HTMLStyleElement => {
    if (styleElement !== null) {
      return styleElement;
    }

    styleElement = document.createElement('style');
    shadow.insertBefore(styleElement, contentElement);
    return styleElement;
  };

  return {
    element,
    shadow,

    setStyles(css: string) {
      ensureStyleElement().textContent = css;
    },

    adoptStyles(css: string) {
      if (
        typeof CSSStyleSheet === 'undefined' ||
        !('replaceSync' in CSSStyleSheet.prototype) ||
        !('adoptedStyleSheets' in shadow)
      ) {
        throw new Error(
          'Constructable stylesheets are not supported in this browser. Use setStyles() only when CSP allows inline styles.'
        );
      }

      if (styleElement !== null) {
        styleElement.remove();
        styleElement = null;
      }

      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      shadow.adoptedStyleSheets = [sheet];
    },

    setContent(html: string) {
      contentElement.innerHTML = html;
    },

    destroy() {
      element.remove();
    }
  };
}

/**
 * Base CSS reset for shadow DOM content
 */
export const shadowBaseReset = `
  :host {
    all: initial;
    display: block;
    font-family: system-ui, -apple-system, sans-serif;
  }

  .shadow-content {
    box-sizing: border-box;
  }

  .shadow-content *,
  .shadow-content *::before,
  .shadow-content *::after {
    box-sizing: inherit;
  }
`;
