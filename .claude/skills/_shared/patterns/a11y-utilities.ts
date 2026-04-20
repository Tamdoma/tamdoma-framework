/**
 * Accessibility Utilities Pattern
 * @version 1.0.0
 *
 * Helpers for building accessible interactive components.
 * Includes focus management, screen reader announcements, and keyboard nav.
 *
 * Usage:
 *   trapFocus(modalElement);
 *   announce('Item added to cart');
 */

/**
 * Create a focus trap within a container element
 * Keeps focus cycling within the container when Tab is pressed
 *
 * @param container - Element to trap focus within
 * @returns Cleanup function to remove the trap
 */
export function trapFocus(container: HTMLElement): () => void {
  const focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');

  function handleKeydown(e: KeyboardEvent) {
    if (e.key !== 'Tab') return;

    const focusables = Array.from(
      container.querySelectorAll<HTMLElement>(focusableSelector)
    );

    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  container.addEventListener('keydown', handleKeydown);

  // Focus first focusable element
  const firstFocusable = container.querySelector<HTMLElement>(focusableSelector);
  if (firstFocusable) {
    firstFocusable.focus();
  }

  return () => {
    container.removeEventListener('keydown', handleKeydown);
  };
}

/**
 * Announce message to screen readers using live region
 *
 * @param message - Message to announce
 * @param priority - 'polite' (default) or 'assertive'
 */
export function announce(
  message: string,
  priority: 'polite' | 'assertive' = 'polite'
): void {
  // Find or create live region
  let liveRegion = document.querySelector<HTMLElement>('[data-a11y-live]');

  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.setAttribute('data-a11y-live', '');
    liveRegion.setAttribute('aria-live', priority);
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.style.cssText = `
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    `;
    document.body.appendChild(liveRegion);
  }

  // Update live region content
  liveRegion.textContent = '';
  // Use setTimeout to ensure screen reader picks up the change
  setTimeout(() => {
    liveRegion!.textContent = message;
  }, 100);
}

/**
 * Add keyboard navigation to a list of items
 *
 * @param container - Container element
 * @param itemSelector - CSS selector for items
 * @param options - Navigation options
 * @returns Cleanup function
 */
export function addKeyboardNav(
  container: HTMLElement,
  itemSelector: string,
  options: {
    orientation?: 'vertical' | 'horizontal';
    wrap?: boolean;
    onSelect?: (item: HTMLElement) => void;
  } = {}
): () => void {
  const { orientation = 'vertical', wrap = true, onSelect } = options;

  const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
  const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';

  function handleKeydown(e: KeyboardEvent) {
    const items = Array.from(
      container.querySelectorAll<HTMLElement>(itemSelector)
    );

    if (items.length === 0) return;

    const currentIndex = items.findIndex(
      (item) => item === document.activeElement
    );

    let nextIndex = currentIndex;

    if (e.key === prevKey) {
      e.preventDefault();
      nextIndex = currentIndex - 1;
      if (nextIndex < 0) {
        nextIndex = wrap ? items.length - 1 : 0;
      }
    } else if (e.key === nextKey) {
      e.preventDefault();
      nextIndex = currentIndex + 1;
      if (nextIndex >= items.length) {
        nextIndex = wrap ? 0 : items.length - 1;
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (currentIndex >= 0 && onSelect) {
        onSelect(items[currentIndex]);
      }
      return;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIndex = items.length - 1;
    }

    if (nextIndex !== currentIndex && items[nextIndex]) {
      items[nextIndex].focus();
    }
  }

  container.addEventListener('keydown', handleKeydown);

  return () => {
    container.removeEventListener('keydown', handleKeydown);
  };
}
