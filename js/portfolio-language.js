export function languageFromSearch(search) {
  return new URLSearchParams(search).get('lang') === 'en' ? 'en' : 'fr';
}

export function updateLanguageLinks(document, location, language) {
  const group = document.querySelector('.language-switch');
  group.setAttribute('aria-label', language === 'en' ? 'Language' : 'Langue');
  for (const link of group.querySelectorAll('[data-language]')) {
    const targetLanguage = link.dataset.language;
    const target = new URL(location.href);
    target.searchParams.set('lang', targetLanguage);
    link.href = target.search + target.hash;
    if (targetLanguage === language) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
