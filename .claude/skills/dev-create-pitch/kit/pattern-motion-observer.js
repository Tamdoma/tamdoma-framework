/* global document, window, IntersectionObserver */

const motionSelector = '[data-animate]';
const visibleClass = 'motion-visible';
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const defaultDelayStepMs = 100;

let activeObserver = null;

function normalizeDelay(value, index) {
  if (value) {
    return /^\d+(\.\d+)?$/.test(value) ? `${Number(value) * 1000}ms` : value;
  }

  return `${index * defaultDelayStepMs}ms`;
}

function revealElement(element) {
  element.classList.add(visibleClass);
}

export function initMotion() {
  teardownMotion();

  const elements = Array.from(document.querySelectorAll(motionSelector));
  if (window.matchMedia(reducedMotionQuery).matches) {
    elements.forEach(revealElement);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => {
          revealElement(entry.target);
          observer.unobserve(entry.target);
        });
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
  );
  activeObserver = observer;

  elements.forEach((element, index) => {
    element.style.setProperty('--motion-delay', normalizeDelay(element.dataset.delay, index));
    observer.observe(element);
  });
}

export function teardownMotion() {
  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }
}
