import { projects } from './portfolio-data.js';

const grid = document.querySelector('#project-grid');
const search = document.querySelector('#project-search');
const filters = document.querySelector('#project-filters');
const results = document.querySelector('#project-results');
const year = document.querySelector('#portfolio-year');

if (year) year.textContent = String(new Date().getFullYear());

if (grid && search && filters && results) {
  const categories = ['All', ...new Set(projects.map((project) => project.area).filter(Boolean).sort((a, b) => a.localeCompare(b)))];
  let activeCategory = 'All';

  const makeLink = (href, label) => {
    if (!href) return null;
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  };

  const renderFilters = () => {
    filters.replaceChildren();
    categories.forEach((category) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = category;
      button.setAttribute('aria-pressed', String(category === activeCategory));
      button.addEventListener('click', () => {
        activeCategory = category;
        renderFilters();
        renderProjects();
      });
      filters.append(button);
    });
  };

  const renderProjects = () => {
    const query = search.value.trim().toLocaleLowerCase();
    const visible = projects.filter((project) => {
      const matchesCategory = activeCategory === 'All' || project.area === activeCategory;
      const searchable = [project.name, project.area, project.description, project.repo].join(' ').toLocaleLowerCase();
      return matchesCategory && searchable.includes(query);
    });

    results.textContent = `Showing ${visible.length} of ${projects.length} projects`;
    grid.replaceChildren();

    if (!visible.length) {
      const empty = document.createElement('p');
      empty.className = 'no-results';
      empty.textContent = 'No projects match that search. Try another term or category.';
      grid.append(empty);
      return;
    }

    visible.forEach((project) => {
      const card = document.createElement('article');
      card.className = 'project-card';

      const top = document.createElement('div');
      top.className = 'project-card-top';
      const area = document.createElement('span');
      area.textContent = project.area || 'Project';
      const marker = document.createElement('span');
      marker.textContent = project.live ? 'LIVE DEMO' : 'SOURCE';
      top.append(area, marker);

      const title = document.createElement('h3');
      title.textContent = project.name;
      const description = document.createElement('p');
      description.textContent = project.description;

      const links = document.createElement('div');
      links.className = 'project-card-links';
      const source = makeLink(project.repo, 'Source ↗');
      const demo = makeLink(project.live, 'Live demo ↗');
      if (source) links.append(source);
      if (demo) links.append(demo);

      card.append(top, title, description, links);
      grid.append(card);
    });
  };

  search.addEventListener('input', renderProjects);
  renderFilters();
  renderProjects();
}
