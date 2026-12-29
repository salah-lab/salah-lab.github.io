import { loadEnglishTranslations, loadPortfolio } from './js/portfolio-loader.js';
import { languageFromSearch, updateLanguageLinks } from './js/portfolio-language.js';
import { activateInteractions, renderPortfolio, scrollToProject } from './js/portfolio-renderer.js';

const status = document.querySelector('.load-status');
const message = document.querySelector('#load-message');
const retry = document.querySelector('#retry-load');
const sections = document.querySelectorAll('[data-portfolio-section]');
const language = languageFromSearch(window.location.search);
const english = language === 'en';
const refreshLanguageLinks = () => updateLanguageLinks(document, window.location, language);

async function start() {
  retry.hidden = true;
  status.lang = language;
  message.textContent = english ? 'Loading portfolio…' : 'Chargement du portfolio…';
  retry.textContent = english ? 'Try again' : 'Réessayer';
  try {
    const portfolio = await loadPortfolio();
    const translations = english && portfolio.language === 'fr' ? await loadEnglishTranslations() : {};
    renderPortfolio(document, portfolio, { language, translations });
    sections.forEach(section => { section.hidden = false; });
    status.hidden = true;
    scrollToProject(document, window.location.hash);
  } catch {
    sections.forEach(section => { section.hidden = true; });
    status.hidden = false;
    message.textContent = english
      ? 'The portfolio is temporarily unavailable. Please try again in a moment.'
      : 'Le portfolio est temporairement indisponible. Réessayez dans un instant.';
    retry.hidden = false;
  }
}

activateInteractions(document, window);
refreshLanguageLinks();
window.addEventListener('hashchange', refreshLanguageLinks);
retry.addEventListener('click', start);
start();
