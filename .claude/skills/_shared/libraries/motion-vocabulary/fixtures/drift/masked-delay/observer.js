/* global document, window */

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- preserves the masked delay contract in this drift fixture
const delayAttribute = 'data-delay';
document.querySelectorAll('[data-animate]').forEach((element) => {
  element.classList.add('motion-visible');
  element.style.setProperty('--motion-delay', element.dataset.stagger);
});
// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- preserves the bare delay expression in this drift fixture
document.body.dataset.delay;
window.matchMedia('(prefers-reduced-motion: reduce)');
