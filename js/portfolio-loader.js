const collections = [
  'skills', 'skillCategories', 'experiences', 'projects', 'certifications',
  'education', 'equivalences', 'languages', 'socialLinks', 'careerObjectives'
];

async function fetchJson(url, fetcher) {
  const response = await fetcher(url, {
    credentials: 'same-origin', cache: 'no-cache', signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json' }
  });
  if (!response.ok) throw new Error('Portfolio data could not be loaded.');
  return response.json();
}

export async function loadPortfolio(url = './data/portfolio.json', fetcher = globalThis.fetch) {
  const data = await fetchJson(url, fetcher);
  if (data?.schemaVersion !== '1.0' || !['fr', 'en'].includes(data.language) ||
      !data.profile || !data.presentation || collections.some(section => !Array.isArray(data[section]))) {
    throw new Error('Portfolio data is incompatible.');
  }
  return data;
}

export async function loadEnglishTranslations(fetcher = globalThis.fetch) {
  const catalog = await fetchJson('./data/portfolio.en.json', fetcher);
  const values = catalog?.translations;
  if (catalog?.schemaVersion !== '1.0' || catalog.language !== 'en' || !values ||
      typeof values !== 'object' || Array.isArray(values) ||
      Object.values(values).some(value => typeof value !== 'string' || !value.trim())) {
    throw new Error('English portfolio translations are incompatible.');
  }
  return values;
}
