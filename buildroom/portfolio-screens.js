import * as THREE from 'three';
import { profile, projects } from './portfolio-data.js?v=local-first-portals-20261214';

const $ = (selector, root = document) => root.querySelector(selector);

export function createMonitor({ scene, box, mats, interactables, focusPoints, addCSSScreen }, x, name, label) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(x, 1.82, -2.23);
  box(group, `${name}-monitor-shell`, [2.06, 1.28, 0.16], [0, 0.28, 0], mats.dark);
  box(group, `${name}-bezel`, [1.91, 1.12, 0.035], [0, 0.29, 0.094], mats.black);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.79, 1.0), new THREE.MeshBasicMaterial({ color: '#101717' }));
  glass.position.set(0, 0.29, 0.116);
  glass.name = `${name}-screen-surface`;
  group.add(glass);
  box(group, `${name}-stand`, [0.18, 0.32, 0.18], [0, -0.52, -0.015], mats.metal);
  box(group, `${name}-base`, [0.68, 0.06, 0.36], [0, -0.68, 0.04], mats.metal);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.015), new THREE.MeshBasicMaterial({ color: '#c7f27a' }));
  badge.position.set(0, -0.26, 0.12);
  group.add(badge);
  scene.add(group);
  interactables.push(glass);
  glass.userData = { action: name, label };
  const screen = makePortfolioScreen(name === 'leftScreen' ? 'about' : 'projects');
  addCSSScreen(screen, [x, 2.11, -2.103], [1.79 / 560, 1.0 / 330, 1]);
  focusPoints[name] = { position: new THREE.Vector3(x + 0.04, 2.2, 0.65), target: new THREE.Vector3(x, 2.1, -2.1) };
}

function makePortfolioScreen(type) {
  const root = document.createElement('div');
  root.className = 'portfolio-screen';
  root.tabIndex = 0;
  root.setAttribute('role', 'group');
  root.addEventListener('pointerdown', (event) => event.stopPropagation());
  root.addEventListener('click', (event) => {
    if (event.target.closest('button,a,input,select,textarea,[contenteditable="true"]')) return;
    window.dispatchEvent(new CustomEvent('studio:focus', { detail: { key: type === 'about' ? 'leftScreen' : 'rightScreen' } }));
  });
  root.addEventListener('wheel', (event) => event.stopPropagation());
  root.addEventListener('touchstart', (event) => event.stopPropagation(), { passive: true });
  root.innerHTML = `<div class="screen-top"><span>${type === 'about' ? 'SHUBHAM / PROFILE' : 'WORKSPACE / PROJECT INDEX'}</span><span>● STUDIO SESSION</span></div><div class="screen-content"></div>`;
  const content = $('.screen-content', root);
  if (type === 'about') {
    content.innerHTML = `<div class="screen-kicker">PROFILE / PUNE, INDIA</div><h2>${profile.name}</h2><p>MCA candidate in Data Science & AI, building full-stack products, applied ML workflows, and local-first tools. Previously a Web Design Intern at Poho. Open to six-month remote internships from January 2027.</p><div class="screen-icons"><button data-window="education"><span>▤</span>Education</button><button data-window="experience"><span>▣</span>Experience</button><button data-window="skills"><span>⌘</span>Toolkit</button><button data-window="contact"><span>✉</span>Contact</button></div><div class="screen-actions"><a href="${profile.resume}" target="_blank" rel="noopener noreferrer">OPEN RÉSUMÉ ↗</a><a href="${profile.linkedin}" target="_blank" rel="noreferrer">LINKEDIN ↗</a><a href="${profile.github}" target="_blank" rel="noreferrer">GITHUB ↗</a></div><p>Open a tile to explore the details, or switch to Projects for demos and source code.</p><div class="os-window" hidden><button type="button" aria-label="Close window">×</button><div class="os-body"></div></div>`;
    $('.screen-icons', root).addEventListener('click', (event) => {
      const button = event.target.closest('[data-window]');
      if (!button) return;
      showOSWindow(root, button.dataset.window);
    });
    $('.os-window>button', root).addEventListener('click', () => { $('.os-window', root).hidden = true; });
  } else {
    content.innerHTML = '<div class="screen-kicker">SELECT A BUILD / PROJECT DIRECTORY</div><h2>Selected projects</h2><div class="project-controls"><input class="project-search" type="search" placeholder="Search projects" aria-label="Search projects"><select class="project-filter" aria-label="Filter projects"><option value="">All areas</option></select></div><section class="local-first-section"><div class="screen-kicker">LOCAL-FIRST WEB PORTALS / 07</div><div class="local-first-grid"></div></section><div class="screen-kicker other-projects-heading">OTHER PROJECTS</div><div class="project-list"></div>';
    const search = $('.project-search', root);
    const filter = $('.project-filter', root);
    const areas = [...new Set(projects.map((project) => project.area).filter((area) => area && area !== 'Local-first'))];
    areas.forEach((area) => { const option = document.createElement('option'); option.value = area; option.textContent = area; filter.append(option); });
    const renderProjects = () => {
      const query = search.value.trim().toLowerCase();
      const area = filter.value;
      const matches = projects.filter((project) => (!area || project.area === area) && (project.name + ' ' + project.description + ' ' + project.area).toLowerCase().includes(query));
      const local = matches.filter((project) => project.area === 'Local-first');
      const other = matches.filter((project) => project.area !== 'Local-first');
      $('.local-first-section', root).hidden = !local.length;
      $('.local-first-grid', root).innerHTML = local.map((project) => '<article class="local-card"><b>' + escapeHTML(project.name) + '</b><p>' + escapeHTML(project.description) + '</p><a href="' + escapeHTML(project.live) + '" target="_blank" rel="noreferrer">LIVE ↗</a><a href="' + escapeHTML(project.repo) + '" target="_blank" rel="noreferrer">CODE ↗</a></article>').join('');
      $('.project-list', root).innerHTML = other.map((project) => '<article class="project-row"><span class="project-area">' + escapeHTML(project.area) + '</span><h3>' + escapeHTML(project.name) + '</h3><p>' + escapeHTML(project.description) + '</p><a href="' + escapeHTML(project.repo) + '" target="_blank" rel="noreferrer">SOURCE ↗</a>' + (project.live ? '<a href="' + escapeHTML(project.live) + '" target="_blank" rel="noreferrer">LIVE DEMO ↗</a>' : '') + '</article>').join('') || '<p class="project-empty">No projects match this search.</p>';
    };
    search.addEventListener('input', renderProjects);
    filter.addEventListener('change', renderProjects);
    renderProjects();
  }
  return root;
}

function openMonitorBrowser(root, initialUrl, label) {
  const existing = $('.monitor-browser', root);
  if (existing) existing.remove();
  const history = [initialUrl];
  let index = 0;
  const browser = document.createElement('section');
  browser.className = 'monitor-browser';
  browser.setAttribute('aria-label', 'In-monitor browser');
  browser.innerHTML = `
    <div class="monitor-browser-bar">
      <button type="button" data-browser="back" aria-label="Back" title="Back">‹</button>
      <button type="button" data-browser="forward" aria-label="Forward" title="Forward">›</button>
      <button type="button" data-browser="reload" aria-label="Reload" title="Reload">↻</button>
      <form class="monitor-address"><input aria-label="Website address" spellcheck="false" value=""><button type="submit">GO</button></form>
      <button type="button" data-browser="same-tab" class="monitor-open-tab">↗</button>
      <button type="button" data-browser="close" aria-label="Return to portfolio screen" title="Return to portfolio screen">×</button>
    </div>
    <iframe class="monitor-browser-frame" title="Website displayed inside portfolio monitor" referrerpolicy="strict-origin-when-cross-origin"></iframe>
    <div class="monitor-browser-bottom"><span class="monitor-browser-label"></span><button type="button" data-browser="same-tab">OPEN IN THIS TAB ↗</button><button type="button" data-browser="close">← BACK TO PORTFOLIO</button></div>
    <p class="monitor-browser-note">If this website refuses to display here, use OPEN IN THIS TAB. Your browser's Back button returns to the portfolio.</p>`;
  root.appendChild(browser);
  const frame = $('.monitor-browser-frame', browser);
  const address = $('.monitor-address input', browser);
  const labelNode = $('.monitor-browser-label', browser);
  const back = $('[data-browser="back"]', browser);
  const forward = $('[data-browser="forward"]', browser);
  const navigate = (url, addHistory = true) => {
    let target;
    try { target = new URL(url, window.location.href); } catch { return; }
    if (!['http:', 'https:'].includes(target.protocol)) return;
    if (addHistory) {
      history.splice(index + 1);
      history.push(target.href);
      index = history.length - 1;
    }
    address.value = target.href;
    labelNode.textContent = target.hostname.replace(/^www\./, '');
    frame.src = target.href;
    back.disabled = index <= 0;
    forward.disabled = index >= history.length - 1;
  };
  const goSameTab = () => window.location.assign(history[index]);
  browser.addEventListener('click', (event) => {
    const button = event.target.closest('[data-browser]');
    if (!button) return;
    const action = button.dataset.browser;
    if (action === 'close') browser.remove();
    if (action === 'same-tab') goSameTab();
    if (action === 'reload') frame.src = history[index];
    if (action === 'back' && index > 0) { index -= 1; navigate(history[index], false); }
    if (action === 'forward' && index < history.length - 1) { index += 1; navigate(history[index], false); }
  });
  $('.monitor-address', browser).addEventListener('submit', (event) => {
    event.preventDefault();
    let value = address.value.trim();
    if (value && !/^https?:\/\//i.test(value)) value = 'https://' + value;
    navigate(value);
  });
  navigate(initialUrl, false);
}

function showOSWindow(root, key) {
  const views = {
    education: `<h3>Education</h3><ul>${profile.education.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>`,
    experience: `<h3>${escapeHTML(profile.experience)}</h3><p>Customized WordPress pages to client requirements, refined layout and navigation, improved mobile responsiveness, and resolved frontend UI issues from client feedback.</p>`,
    skills: '<h3>Working toolkit</h3><p>Python · JavaScript · SQL · Java · React · Django · FastAPI · PyTorch · scikit-learn · SwiftUI · Git · REST APIs · Ollama</p>',
    contact: `<h3>Get in touch</h3><p>${escapeHTML(profile.location)}</p><p><a href="mailto:${profile.email}">${profile.email}</a></p><p><a href="${profile.github}" target="_blank" rel="noreferrer">GitHub</a> · <a href="${profile.linkedin}" target="_blank" rel="noreferrer">LinkedIn</a></p>`,
  };
  $('.os-body', root).innerHTML = views[key] || '';
  $('.os-window', root).hidden = false;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
