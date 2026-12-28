const collections = [
  'skills', 'skillCategories', 'experiences', 'projects', 'certifications',
  'education', 'equivalences', 'languages', 'socialLinks', 'careerObjectives'
];

export async function loadPortfolio(url = './data/portfolio.json', fetcher = globalThis.fetch) {
  const response = await fetcher(url, {
    credentials: 'same-origin', cache: 'no-cache', signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json' }
  });
  if (!response.ok) throw new Error('Portfolio data could not be loaded.');
  const data = await response.json();
  if (data?.schemaVersion !== '1.0' || !['fr', 'en'].includes(data.language) ||
      !data.profile || !data.presentation || collections.some(section => !Array.isArray(data[section]))) {
    throw new Error('Portfolio data is incompatible.');
  }
  return data;
}
