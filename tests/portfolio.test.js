import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { loadEnglishTranslations, loadPortfolio } from '../js/portfolio-loader.js';
import { languageFromSearch, updateLanguageLinks } from '../js/portfolio-language.js';
import { activateInteractions, experienceYears, formatPeriod, renderPortfolio, safeEmail, safeExternalUrl, scrollToProject } from '../js/portfolio-renderer.js';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const input = JSON.parse(readFileSync(new URL('../data/portfolio.json', import.meta.url), 'utf8'));
const catalog = JSON.parse(readFileSync(new URL('../data/portfolio.en.json', import.meta.url), 'utf8'));

function setup(change = () => {}, options = {}, path = '') {
  const data = structuredClone(input);
  change(data);
  const { window } = new JSDOM(page, { url: 'https://example.test/portfolio/' + path });
  const { document } = window;
  renderPortfolio(document, data, options);
  updateLanguageLinks(document, window.location, options.language ?? data.language);
  activateInteractions(document, window);
  return { document, window };
}

test('renders original French sections, projects, technical ecosystem and MIFI description', () => {
  const { document } = setup();
  assert.equal(document.documentElement.lang, 'fr');
  assert.equal(document.querySelectorAll('.project-card').length, input.projects.length);
  assert.equal(document.querySelectorAll('.job').length, input.experiences.length);
  assert.equal(document.querySelectorAll('.cert-card').length, input.certifications.length);
  assert.equal(document.querySelectorAll('.education b').length, input.education.length);
  assert.equal(document.querySelectorAll('.expertise-card').length, input.skillCategories.length);
  assert.equal(document.querySelectorAll('.mifi-evaluation').length, input.equivalences.length);
  assert.equal(document.querySelectorAll('.stats strong')[1].textContent, String(input.certifications.length));
  assert.ok(document.querySelector('#featured-technologies').textContent.includes('C#'));
  assert.ok(document.querySelector('.expertise-card .tags').textContent.includes('C#'));
  assert.equal(document.querySelector('#contact-mail').getAttribute('href'), `mailto:${input.profile.email}`);
});

test('filters cards, keeps browser disclosure controls, closes mobile navigation and restores print state', () => {
  const { document, window } = setup();
  const navigation = document.querySelector('#navigation');
  const toggle = document.querySelector('.menu-toggle');
  toggle.click();
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(navigation.classList.contains('open'), false);
  const leadership = document.querySelector('[data-filter="leadership"]');
  leadership.click();
  assert.equal(leadership.getAttribute('aria-pressed'), 'true');
  assert.equal(document.querySelectorAll('.project-card[hidden]').length, 1);
  const details = document.querySelector('.project-card details');
  details.querySelector('summary').click();
  assert.equal(details.open, true);
  let printed = false;
  window.print = () => {
    printed = true;
    assert.ok([...document.querySelectorAll('details')].every(item => item.open));
    window.dispatchEvent(new window.Event('afterprint'));
  };
  document.querySelector('#print-cv').click();
  assert.equal(printed, true);
  assert.equal(details.open, true);
  assert.equal(document.querySelector('.earlier').open, false);
});

test('copies configured email and provides clipboard fallback', async () => {
  const { document, window } = setup();
  const values = [];
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: async email => values.push(email) }, configurable: true });
  document.querySelector('#copy-email').click();
  await Promise.resolve();
  assert.deepEqual(values, [input.profile.email]);
  assert.match(document.querySelector('.copy-feedback').textContent, /copiée/);
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: async () => { throw new Error('Denied'); } } });
  document.querySelector('#copy-email').click();
  await Promise.resolve();
  assert.ok(document.querySelector('.copy-feedback').textContent.includes(input.profile.email));
});

test('untrusted content never creates markup or dangerous URLs', () => {
  const payload = '<img src=x onerror=alert(1)>';
  const { document } = setup(data => {
    data.summary = payload;
    data.projects[0].name = payload;
    data.profile.email = 'name@example.test?body=unexpected';
    data.socialLinks = [
      { label: payload, url: 'javascript:alert(1)' },
      { label: 'Untrusted', url: 'https://brand.test@malicious.test/' },
      { label: 'Safe link', url: 'https://github.com/example' }
    ];
  });
  assert.equal(document.querySelector('#profile-summary').textContent, payload);
  assert.equal(document.querySelector('.project-copy h3').textContent, payload);
  assert.equal(document.querySelectorAll('img').length, 0);
  assert.equal(document.querySelector('#contact-mail').hasAttribute('href'), false);
  assert.equal(document.querySelector('#social-links a').href, 'https://github.com/example');
  assert.equal(document.querySelectorAll('#social-links a').length, 1);
  for (const url of ['http://x.test', '//example.test', 'https://example.test/%20', 'https://192.0.2.1', 'data:text/html,example'])
    assert.equal(safeExternalUrl(url), null);
  assert.equal(safeEmail('user@example.test\r\nBcc: a@b.test'), null);
});

test('English view translates professional content and keeps approved dates and identity', () => {
  const { document } = setup(data => {
    data.profile.title = 'Développeur senior .NET';
    data.summary = 'Je conçois, modernise et fais évoluer des solutions d’entreprise robustes, avec une attention particulière à l’architecture logicielle, au cloud et à la qualité du code.';
  }, { language: 'en', translations: catalog.translations });
  assert.equal(document.documentElement.lang, 'en');
  assert.equal(document.querySelector('#print-cv').textContent, 'Print profile');
  assert.match(document.querySelector('#profile-title').textContent, /Senior \.NET Developer/);
  assert.match(document.querySelector('#profile-summary').textContent, /I design, modernize/);
  assert.equal(document.querySelector('#profile-location').textContent, input.profile.location);
  assert.equal(document.querySelector('#contact-mail').getAttribute('href'), `mailto:${input.profile.email}`);
  assert.equal(document.querySelector('.menu-contact').textContent, 'Contact me');
  assert.equal(document.querySelector('#navigation').getAttribute('aria-label'), 'Main navigation');
  assert.equal(formatPeriod({ startDate: '2022', endDate: null, isCurrent: true }, 'en'), '2022 – present');
  assert.equal(formatPeriod({ startDate: '2022', endDate: '2022', isCurrent: false }, 'fr'), '2022');
});

test('language links keep the current section and expose the active language', () => {
  const { document } = setup(() => {}, { language: 'en', translations: catalog.translations }, '?lang=en&source=test#projets');
  const french = document.querySelector('[data-language="fr"]');
  const english = document.querySelector('[data-language="en"]');
  assert.equal(french.getAttribute('href'), '?lang=fr&source=test#projets');
  assert.equal(english.getAttribute('aria-current'), 'page');
  assert.equal(french.hasAttribute('aria-current'), false);
  assert.equal(document.querySelector('.language-switch').getAttribute('aria-label'), 'Language');
  assert.equal(languageFromSearch('?lang=en'), 'en');
  assert.equal(languageFromSearch('?lang=fr'), 'fr');
  assert.equal(languageFromSearch('?lang=invalid'), 'fr');
  assert.equal(languageFromSearch(''), 'fr');
});

test('fresh French content is shown when the catalogue has no exact translation', () => {
  const summary = 'Nouvelle expérience confirmée.';
  const { document } = setup(data => { data.summary = summary; }, { language: 'en', translations: catalog.translations });
  assert.equal(document.querySelector('#profile-summary').textContent, summary);
  assert.equal(document.querySelector('#profile-summary').lang, 'fr');
  assert.equal(document.documentElement.lang, 'en');
});

test('a project link opens the card and uses the approved copy for the selected language', () => {
  const projectId = input.projects[0].id;
  const fragment = `#case-${projectId}`;
  const change = data => {
    data.projects[0].english = {
      name: 'Approved English case study',
      organization: 'Personal project',
      description: 'Verified project summary.',
      details: 'Reviewed publication and deployment.'
    };
  };
  const french = setup(change, { language: 'fr' }, '?lang=fr' + fragment);
  const english = setup(change, { language: 'en', translations: catalog.translations }, '?lang=en' + fragment);
  assert.equal(french.document.getElementById(fragment.slice(1)).querySelector('h3').textContent, input.projects[0].name);
  const card = english.document.getElementById(fragment.slice(1));
  assert.equal(card.querySelector('h3').textContent, 'Approved English case study');
  assert.match(card.querySelector('.project-meta').textContent, /Personal project/);
  assert.equal(card.querySelector('details p').textContent, 'Reviewed publication and deployment.');

  let scrolled = false;
  card.scrollIntoView = () => { scrolled = true; };
  scrollToProject(english.document, english.window.location.hash);
  assert.equal(scrolled, true);
});

test('translation values are rendered as text', () => {
  const payload = '<img src=x onerror=alert(1)>';
  const { document } = setup(() => {}, { language: 'en', translations: { [input.summary]: payload } });
  assert.equal(document.querySelector('#profile-summary').textContent, payload);
  assert.equal(document.querySelectorAll('img').length, 0);
});

test('loads the translation catalogue from the relative Pages path and validates its shape', async () => {
  const translations = await loadEnglishTranslations(async (url) => {
    assert.equal(url, './data/portfolio.en.json');
    return { ok: true, json: async () => catalog };
  });
  assert.equal(translations['Développeur senior .NET'], 'Senior .NET Developer');
  await assert.rejects(loadEnglishTranslations(async () => ({
    ok: true, json: async () => ({ ...catalog, translations: { titre: false } })
  })), /incompatible/);
});

test('uses a Pages-relative URL and fails cleanly on network or incompatible input', async () => {
  const data = await loadPortfolio(undefined, async (url, options) => {
    assert.equal(url, './data/portfolio.json');
    assert.equal(options.credentials, 'same-origin');
    return { ok: true, json: async () => input };
  });
  assert.equal(data.schemaVersion, '1.0');
  await assert.rejects(loadPortfolio(undefined, async () => ({ ok: false })), /could not be loaded/);
  await assert.rejects(loadPortfolio(undefined, async () => ({ ok: true, json: async () => ({ schemaVersion: '2.0' }) })), /incompatible/);
});

test('calculates full years without double-counting overlapping employment', () => {
  const date = new Date('2025-12-01Z');
  const roles = [
    { startDate: '2020-01', endDate: '2022-12', isCurrent: false },
    { startDate: '2022-06', endDate: null, isCurrent: true },
    { startDate: '2015', endDate: '2018', isCurrent: false }
  ];
  assert.equal(experienceYears(roles, 1, date), 6);
  assert.equal(experienceYears(roles, 10, date), 10);
});
