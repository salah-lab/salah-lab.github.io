import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { loadPortfolio } from '../js/portfolio-loader.js';
import { activateInteractions, experienceYears, formatPeriod, renderPortfolio, safeEmail, safeExternalUrl } from '../js/portfolio-renderer.js';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const input = JSON.parse(readFileSync(new URL('../data/portfolio.json', import.meta.url), 'utf8'));

function setup(change = () => {}) {
  const data = structuredClone(input);
  change(data);
  const { window } = new JSDOM(page, { url: 'https://example.test/portfolio/' });
  const { document } = window;
  renderPortfolio(document, data);
  activateInteractions(document, window);
  return { document, window };
}

test('renders original French sections, projects, technical ecosystem and MIFI description', () => {
  const { document } = setup();
  assert.equal(document.documentElement.lang, 'fr');
  assert.equal(document.querySelectorAll('.project-card').length, 4);
  assert.equal(document.querySelectorAll('.job').length, 7);
  assert.equal(document.querySelectorAll('.cert-card').length, 3);
  assert.equal(document.querySelectorAll('.education b').length, 3);
  assert.equal(document.querySelectorAll('.expertise-card').length, 4);
  assert.match(document.querySelector('.mifi-evaluation').textContent, /Document disponible/);
  assert.match(document.querySelector('#portfolio-stats').textContent, /3Certifications Microsoft/);
  assert.equal(document.querySelector('#featured-technologies').textContent, 'C#.NETAngularAzureKafkaSQL ServerOracle');
  assert.equal(document.querySelector('.expertise-card .tags').textContent, 'C#.NET CoreASP.NET CoreEF Core');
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

test('future English data uses English controls and date formatting', () => {
  const { document } = setup(data => { data.language = 'en'; });
  assert.equal(document.documentElement.lang, 'en');
  assert.equal(document.querySelector('#print-cv').textContent, 'Print profile');
  assert.equal(formatPeriod({ startDate: '2022', endDate: null, isCurrent: true }, 'en'), '2022 – present');
  assert.equal(formatPeriod({ startDate: '2022', endDate: '2022', isCurrent: false }, 'fr'), '2022');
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
