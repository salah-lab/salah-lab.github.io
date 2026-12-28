import { loadPortfolio } from './js/portfolio-loader.js';
import { activateInteractions, renderPortfolio } from './js/portfolio-renderer.js';

const status = document.querySelector('.load-status');
const message = document.querySelector('#load-message');
const retry = document.querySelector('#retry-load');
const sections = document.querySelectorAll('[data-portfolio-section]');

async function start() {
  retry.hidden = true;
  message.textContent = 'Chargement du portfolio…';
  try {
    renderPortfolio(document, await loadPortfolio());
    sections.forEach(section => { section.hidden = false; });
    status.hidden = true;
  } catch {
    sections.forEach(section => { section.hidden = true; });
    status.hidden = false;
    message.textContent = 'Le portfolio est temporairement indisponible. Réessayez dans un instant.';
    retry.hidden = false;
  }
}

activateInteractions(document, window);
retry.addEventListener('click', start);
start();
