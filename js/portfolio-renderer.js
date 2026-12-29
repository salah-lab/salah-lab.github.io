const labels = {
  fr: {
    present: 'présent', years: 'Années d’expérience', certs: 'Certifications',
    microsoft: 'Certifications Microsoft', details: 'Détails du mandat', earlier: 'Voir les expériences précédentes',
    education: 'Formation académique', languages: 'Langues', next: 'Prochaine étape', copy: 'Copier',
    profile: (name, title, location) => `Portfolio de ${name}, ${title} basé à ${location}.`,
  },
  en: {
    present: 'present', years: 'Years of experience', certs: 'Certifications',
    microsoft: 'Microsoft certifications', details: 'Project details', earlier: 'See earlier experience',
    education: 'Education', languages: 'Languages', next: 'Next step', copy: 'Copy',
    profile: (name, title, location) => `Portfolio of ${name}, ${title} based in ${location}.`,
  }
};

const englishShell = new Map([
  ['.skip', 'Skip to content'],
  ['#navigation a:nth-child(1)', 'Expertise'], ['#navigation a:nth-child(2)', 'Projects'],
  ['#navigation a:nth-child(3)', 'Experience'], ['#navigation a:nth-child(4)', 'Certifications'],
  ['.nav-contact', 'Contact me'], ['.menu-contact', 'Contact me'], ['.intro', 'Hello, I’m'],
  ['.actions a', 'Explore my projects'], ['#print-cv', 'Print profile'],
  ['#architecture-status', 'Evolvable architecture'],
  ['#expertise .section-heading h2', 'From design to delivery.'],
  ['#expertise .section-heading > p', 'Building dependable systems and helping teams grow.'],
  ['.technology > span', 'Technical ecosystem'],
  ['#projets .eyebrow', 'Selected projects'],
  ['#projets .section-heading > p', 'Selected work in finance, government and international projects.'],
  ['[data-filter="all"]', 'All projects'], ['[data-filter="modernisation"]', 'Modernization'],
  ['#parcours .eyebrow', 'Professional experience'], ['#parcours .section-heading h2', 'Continuous progress.'],
  ['#parcours .section-heading > p', 'From business applications to enterprise architecture and technical leadership.'],
  ['#certifications .eyebrow', 'Certifications & education'],
  ['#certifications .section-heading h2', 'Learn. Apply. Grow.'],
  ['#contact p:not(.eyebrow)', 'Let’s discuss .NET development, software architecture or new opportunities.'],
  ['#contact-mail', 'Send an email'], ['.footer-inner > a:last-child', 'Back to top']
]);

const skillArt = new Map([
  ['dotnet', ['</>', '']], ['architecture', ['▦', 'green']],
  ['cloud', ['◈', 'blue']], ['leadership', ['⌘', 'amber']]
]);

const projectArt = new Map([
  ['platform', [1, 'micro-visual', ['API', 'EVENT', 'DATA'], 'span', 'b']],
  ['delivery', [2, 'cloud-visual', ['CODE', 'BUILD', 'TEST', 'DEPLOY'], 'div', 'span']],
  ['services', [3, 'service-visual', ['UI', 'API', 'SVC', 'DB'], 'span']],
  ['data', [4, 'data-visual', Array(8).fill(''), 'span']]
]);

export function safeExternalUrl(raw) {
  if (typeof raw !== 'string' || !raw.startsWith('https://') || /[%\\\s]/u.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash ||
        !url.hostname.includes('.') || url.hostname.endsWith('.local') ||
        !/\.[a-z][a-z0-9-]*$/i.test(url.hostname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function safeEmail(raw) {
  return typeof raw === 'string' && /^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(raw) ? raw : null;
}

const join = (parts) => parts.filter(Boolean).join(' · ');
const byOrder = (a, b) => a.order - b.order || a.id.localeCompare(b.id);
const byRecent = (field) => (a, b) => (b[field] || '').localeCompare(a[field] || '') || a.id.localeCompare(b.id);

export function experienceYears(experiences, minimum, now = new Date()) {
  const monthIndex = (value) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null;
    return Number(value.slice(0, 4)) * 12 + Number(value.slice(5)) - 1;
  };
  const present = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const intervals = experiences.map(role => [
    monthIndex(role.startDate), role.isCurrent ? present : monthIndex(role.endDate)
  ]).filter(([start, end]) => start !== null && end !== null && start <= end)
    .sort(([a], [b]) => a - b);
  let months = 0;
  let coveredThrough = -1;
  for (const [start, end] of intervals) {
    const boundedEnd = Math.min(end, present);
    months += Math.max(0, boundedEnd - Math.max(start, coveredThrough + 1) + 1);
    coveredThrough = Math.max(coveredThrough, boundedEnd);
  }
  return Math.max(minimum, Math.floor(months / 12));
}

export function formatPeriod(item, language, project = false) {
  const format = (value, monthOnly = false) => {
    if (!value) return '';
    if (value.length === 4) return value;
    const date = new Date(`${value}-01T00:00:00Z`);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(language === 'fr' ? 'fr-CA' : 'en-CA', {
      month: project ? 'long' : 'short', ...(monthOnly ? {} : { year: 'numeric' }), timeZone: 'UTC'
    }).format(date);
  };
  const from = format(item.startDate);
  const to = item.isCurrent ? labels[language].present : format(item.endDate);
  if (!from || !to || from === to) return from || to;
  const sameYear = !item.isCurrent && item.startDate?.length === 7 && item.endDate?.length === 7 &&
    item.startDate.slice(0, 4) === item.endDate.slice(0, 4);
  return `${sameYear ? format(item.startDate, true) : from} – ${to}`;
}

export function scrollToProject(document, fragment) {
  if (fragment.startsWith('#case-')) {
    document.getElementById(fragment.slice(1))?.scrollIntoView({ block: 'start' });
  }
}

export function renderPortfolio(document, portfolio, { language = portfolio.language, translations = {} } = {}) {
  const { profile, presentation } = portfolio;
  const isTranslatedView = portfolio.language !== language;
  const copy = labels[language];
  const query = (selector) => document.querySelector(selector);
  const element = (tag, className = '', ...children) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children.filter(child => child != null));
    return node;
  };
  const put = (selector, ...children) => query(selector).replaceChildren(...children.filter(child => child != null));
  const text = (selector, value) => { query(selector).textContent = value || ''; };
  const hasTranslation = (value) => isTranslatedView && Object.hasOwn(translations, value);
  const translate = (value) => hasTranslation(value) ? translations[value] : value;
  const publicText = (node, value) => {
    node.textContent = translate(value) || '';
    if (value && isTranslatedView && !hasTranslation(value)) node.lang = portfolio.language;
    else node.removeAttribute('lang');
    return node;
  };
  const publicElement = (tag, className, value) => publicText(element(tag, className), value);
  const educationDetails = (entry) => {
    const detail = publicElement('span', '', entry.field);
    if (entry.date) detail.append(entry.field ? ` · ${entry.date.slice(0, 4)}` : entry.date.slice(0, 4));
    return detail;
  };
  const tags = (items) => element('div', 'tags', ...items.map(item => element('span', '', item)));
  const stat = (value, caption, suffix) => element('div', '',
    element('strong', '', String(value), suffix && element('span', '', suffix)), element('span', '', caption));

  document.documentElement.lang = language;
  if (language === 'en') {
    for (const [selector, value] of englishShell) text(selector, value);
    query('.header .brand').setAttribute('aria-label', 'Profolio home');
    query('#navigation').setAttribute('aria-label', 'Main navigation');
    query('.filter').setAttribute('aria-label', 'Filter projects');
    query('.hero-visual').setAttribute('aria-label', 'Diagram of a layered software architecture');
    put('#projets .section-heading h2', 'Practical challenges.', element('br'), 'Lasting solutions.');
    put('#contact h2', 'Let’s build', element('br'), 'what’s next', element('span', '', '.'));
  }

  const name = `${profile.firstName} ${profile.lastName}`;
  document.title = `Profolio — ${name}`;
  query('meta[name="description"]').content = copy.profile(name, translate(profile.title), profile.location);
  text('#profile-location', profile.location);
  put('#profile-name', profile.firstName, element('br'), profile.lastName, element('span', 'accent', '.'));
  put('#profile-title', publicElement('span', 'profile-title-main', profile.title), element('br'),
    publicElement('span', '', profile.subtitle));
  publicText(query('#profile-summary'), portfolio.summary);
  text('#profile-initials', name.split(/\s+/).map(part => part[0]).join(''));
  text('#diagram-frontend', presentation.diagramFrontend);
  text('#diagram-backend', presentation.diagramBackend);
  text('#diagram-events', presentation.diagramEvents);
  text('#diagram-data', presentation.diagramData);
  put('#diagram-foundation', ...presentation.diagramFoundation.map(item => element('span', '', item)));

  const microsoftOnly = portfolio.certifications.length > 0 &&
    portfolio.certifications.every(cert => cert.issuer.toLowerCase() === 'microsoft');
  put('#portfolio-stats', stat(experienceYears(portfolio.experiences, profile.yearsOfExperience), copy.years, '+'),
    stat(portfolio.certifications.length, microsoftOnly ? copy.microsoft : copy.certs),
    stat(translate(presentation.statSpecialty), translate(presentation.statSpecialtyLabel)),
    stat(translate(presentation.statLeadership), translate(presentation.statLeadershipLabel)));

  const skills = [...portfolio.skills].sort(byOrder);
  put('.expertise-grid', ...[...portfolio.skillCategories].sort(byOrder).map(category => {
    const [glyph, color] = skillArt.get(category.style) || skillArt.get('dotnet');
    return element('article', 'expertise-card', element('div', `skill-icon ${color}`, element('span', '', glyph)),
      publicElement('h3', '', category.name), publicElement('p', '', category.description),
      tags(skills.filter(skill => skill.categoryId === category.id && skill.showInCategory).map(skill => skill.name)));
  }));
  const featured = skills.filter(skill => skill.featured).sort((a, b) => a.featuredOrder - b.featuredOrder);
  put('#featured-technologies', ...featured.flatMap((skill, index) => index ? [element('i'), skill.name] : [skill.name]));
  query('.technology').hidden = featured.length === 0;

  put('.project-grid', ...[...portfolio.projects].sort(byOrder).map(project => {
    const english = language === 'en' ? project.english : null;
    const projectText = (tag, field) => english?.[field]
      ? element(tag, '', english[field])
      : publicElement(tag, '', project[field]);
    const [index, style, words, tag, separator] = projectArt.get(project.art) || projectArt.get('platform');
    const art = element('div', `project-art art-${index}`, element('div', 'art-grid'),
      element('div', style, ...words.flatMap((word, position) => [
        position > 0 && separator ? element(separator) : null, element(tag, '', word)
      ])), publicElement('span', 'art-label', project.artLabel || project.name));
    art.setAttribute('aria-hidden', 'true');
    const card = element('article', 'project-card', art,
      element('div', 'project-copy',
        element('div', 'project-meta', projectText('span', 'organization'),
          element('span', '', formatPeriod(project, language, true))),
        projectText('h3', 'name'), projectText('p', 'description'), tags(project.technologies),
        (project.details || english?.details) ? element('details', '', element('summary', '', copy.details),
          projectText('p', 'details')) : null));
    card.id = `case-${project.id}`;
    card.dataset.categories = project.categories.join(' ');
    return card;
  }));

  const jobs = [...portfolio.experiences].sort(byRecent('startDate')).map(experience =>
    element('article', 'job', element('div', 'date', formatPeriod(experience, language)),
      element('div', '', publicElement('h3', '', experience.title), element('p', 'company', join([experience.employer, experience.client])),
        publicElement('p', '', experience.description))));
  put('.timeline', ...jobs.slice(0, 4), jobs.length > 4 ?
    element('details', 'earlier', element('summary', '', copy.earlier), ...jobs.slice(4)) : null);
  put('#career-objectives', ...portfolio.careerObjectives.map(objective => {
    const mark = element('div', 'vision-mark', ...Array.from({ length: 4 }, () => element('span')));
    mark.setAttribute('aria-hidden', 'true');
    return element('aside', 'vision', element('p', 'eyebrow', copy.next), mark,
      publicElement('h3', '', objective.title), publicElement('p', '', objective.description),
      element('div', 'vision-list', ...objective.topics.map(topic => element('div', '', element('span'), translate(topic)))),
      publicElement('small', '', objective.note));
  }));
  query('#career-objectives').hidden = portfolio.careerObjectives.length === 0;

  put('.cert-grid', ...[...portfolio.certifications].sort(byRecent('date')).map(cert =>
    element('article', 'cert-card', element('div', 'cert-icon', cert.issuer.slice(0, 1)),
      element('div', '', element('p', '', join([cert.issuer, cert.date?.slice(0, 4)])), element('h3', '', cert.name),
        cert.code ? element('span', '', cert.code) : null))));
  const education = [...portfolio.education].sort(byRecent('date'));
  const school = education.length && education.every(entry =>
    entry.institution === education[0].institution && entry.location === education[0].location)
    ? join([education[0].institution, translate(education[0].location)]) : '';
  put('.education', element('div', '', element('h3', '', copy.education), school && element('p', '', school)),
    ...education.map(entry => element('div', '', publicElement('b', '', entry.name), educationDetails(entry),
      school ? null : element('span', '', join([entry.institution, translate(entry.location)])))));
  query('.education').hidden = education.length === 0;
  put('#equivalences', ...portfolio.equivalences.map(entry => {
    const icon = element('div', 'mifi-icon', entry.authority === 'MIFI' ? 'QC' : entry.authority);
    icon.setAttribute('aria-hidden', 'true');
    return element('div', 'mifi-evaluation', icon, element('div', '', publicElement('h3', '', entry.title),
      publicElement('p', '', entry.description)));
  }));
  put('#portfolio-languages', ...(portfolio.languages.length ? [
    element('h3', '', copy.languages), element('ul', '', ...portfolio.languages.map(entry =>
      element('li', '', join([translate(entry.name), translate(entry.level)]))))
  ] : []));
  query('#portfolio-languages').hidden = portfolio.languages.length === 0;

  text('.contact-location', profile.location);
  const email = safeEmail(profile.email);
  query('#contact-mail').hidden = !email;
  query('#copy-email').hidden = !email;
  if (email) {
    query('#contact-mail').href = `mailto:${email}`;
    query('#copy-email').dataset.email = email;
    put('#copy-email', email, element('span', '', copy.copy));
  } else {
    query('#contact-mail').removeAttribute('href');
    delete query('#copy-email').dataset.email;
  }
  const links = portfolio.socialLinks.flatMap(entry => {
    const url = safeExternalUrl(entry.url);
    if (!url) return [];
    const link = publicElement('a', 'button outline', entry.label);
    link.href = url;
    link.rel = 'noopener noreferrer';
    return [link];
  });
  put('#social-links', ...links);
  query('#social-links').hidden = links.length === 0;
  text('#portfolio-copyright', `© ${new Date().getFullYear()} ${name}`);
}

export function activateInteractions(document, window) {
  const menu = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#navigation');
  const closeMenu = () => {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  };
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(navigation.classList.toggle('open')));
  });
  navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      closeMenu();
      menu.focus();
    }
  });

  const filters = [...document.querySelectorAll('[data-filter]')];
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    document.querySelectorAll('[data-categories]').forEach(card => {
      card.hidden = button.dataset.filter !== 'all' && !card.dataset.categories.split(' ').includes(button.dataset.filter);
    });
  }));

  document.querySelector('#print-cv').addEventListener('click', () => {
    const details = [...document.querySelectorAll('details')];
    const open = details.map(item => item.open);
    details.forEach(item => { item.open = true; });
    window.addEventListener('afterprint', () => details.forEach((item, index) => { item.open = open[index]; }), { once: true });
    window.print();
  });

  document.querySelector('#copy-email').addEventListener('click', async event => {
    const email = safeEmail(event.currentTarget.dataset.email);
    if (!email) return;
    const feedback = document.querySelector('.copy-feedback');
    const french = document.documentElement.lang === 'fr';
    try {
      await window.navigator.clipboard.writeText(email);
      feedback.textContent = french ? 'Adresse copiée.' : 'Email copied.';
    } catch {
      feedback.textContent = french ? `Adresse : ${email}` : `Email: ${email}`;
    }
  });
}
