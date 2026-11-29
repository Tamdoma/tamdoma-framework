/* global document, IntersectionObserver */

const motionSelector = '[data-animate]';
const visibleClass = 'motion-visible';
function revealElement(element) {
  element.classList.add(visibleClass);
}
const observer = new IntersectionObserver((entries) => entries.forEach((entry) => revealElement(entry.target)));
document.querySelectorAll(motionSelector).forEach((element) => observer.observe(element));
