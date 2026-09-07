/* global document */

const motionSelector = '[data-animate]';
const visibleClass = 'motion-visible';
document.querySelectorAll(motionSelector).forEach((element) => element.classList.add(visibleClass));
