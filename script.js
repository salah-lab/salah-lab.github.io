const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
menu.addEventListener('click', () => {
  const opened = navigation.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(opened));
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navigation.classList.remove('open'); menu.setAttribute('aria-expanded','false');
}));
const filters = [...document.querySelectorAll('[data-filter]')];
const projects = [...document.querySelectorAll('[data-categories]')];
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(filter => filter.setAttribute('aria-pressed',String(filter === button)));
  projects.forEach(card => {card.hidden = button.dataset.filter !== 'all' && !card.dataset.categories.split(' ').includes(button.dataset.filter);});
}));
document.querySelector('#print-cv').addEventListener('click', () => {
  const detailElements = [...document.querySelectorAll('details')];
  const old = detailElements.map(d => d.open);
  detailElements.forEach(d => d.open = true);
  window.addEventListener('afterprint', () => detailElements.forEach((d,i) => d.open = old[i]), {once:true});
  window.print();
});
document.querySelector('#copy-email').addEventListener('click', async () => {
  const feedback = document.querySelector('.copy-feedback');
  try { await navigator.clipboard.writeText('csharp.ma@gmail.com'); feedback.textContent = 'Adresse copiée.'; }
  catch { feedback.textContent = 'Adresse : csharp.ma@gmail.com'; }
});
