import * as THREE from 'three';
import { profile, projects } from './portfolio-data.js';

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
  root.addEventListener('wheel', (event) => event.stopPropagation());
  root.addEventListener('touchstart', (event) => event.stopPropagation(), { passive: true });
  root.innerHTML = `<div class="screen-top"><span>${type === 'about' ? 'SHUBHAM / PROFILE' : 'WORKSPACE / PROJECT INDEX'}</span><span>● STUDIO SESSION</span></div><div class="screen-content"></div>`;
  const content = $('.screen-content', root);
  if (type === 'about') {
    content.innerHTML = `<div class="screen-kicker">PROFILE / PUNE, INDIA</div><h2>${profile.name}</h2><p>MCA candidate building practical software across full-stack development, applied machine learning, data, and local AI. Web Design Intern at Poho.</p><div class="screen-icons"><button data-window="education"><span>▤</span>Education</button><button data-window="experience"><span>▣</span>Experience</button><button data-window="skills"><span>⌘</span>Toolkit</button><button data-window="contact"><span>✉</span>Contact</button></div><div class="screen-actions"><a href="${profile.resume}" target="_blank" rel="noreferrer">OPEN RÉSUMÉ ↗</a><a href="${profile.linkedin}" target="_blank" rel="noreferrer">LINKEDIN ↗</a><a href="${profile.github}" target="_blank" rel="noreferrer">GITHUB ↗</a></div><p>Open a tile to explore the details, or switch to Projects for demos and source code.</p><div class="os-window" hidden><button type="button" aria-label="Close window">×</button><div class="os-body"></div></div>`;
    $('.screen-icons', root).addEventListener('click', (event) => {
      const button = event.target.closest('[data-window]');
      if (!button) return;
      showOSWindow(root, button.dataset.window);
    });
    $('.os-window>button', root).addEventListener('click', () => { $('.os-window', root).hidden = true; });
  } else {
    content.innerHTML = `<div class="screen-kicker">SELECT A BUILD / VERIFIED DESTINATIONS</div><h2>Selected projects</h2><div class="project-list">${projects.map((project) => `<article class="project-row"><h3>${escapeHTML(project.name)}</h3><p>${escapeHTML(project.description)}</p><a href="${project.repo}" target="_blank" rel="noreferrer">SOURCE ↗</a>${project.live ? `<a href="${project.live}" target="_blank" rel="noreferrer">LIVE DEMO ↗</a>` : ''}</article>`).join('')}</div>`;
  }
  return root;
}

function showOSWindow(root, key) {
  const views = {
    education: `<h3>Education</h3><ul>${profile.education.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>`,
    experience: `<h3>${escapeHTML(profile.experience)}</h3><p>Customized WordPress pages to client requirements; improved responsive layouts, reviewed behavior across screen sizes, and coordinated site updates with teammates.</p>`,
    skills: '<h3>Working toolkit</h3><p>Python · JavaScript · SQL · Java · React · Django · FastAPI · PyTorch · scikit-learn · SwiftUI · Git · REST APIs · Ollama</p>',
    contact: `<h3>Get in touch</h3><p>${escapeHTML(profile.location)}</p><p><a href="mailto:${profile.email}">${profile.email}</a></p><p><a href="${profile.github}" target="_blank" rel="noreferrer">GitHub</a> · <a href="${profile.linkedin}" target="_blank" rel="noreferrer">LinkedIn</a></p>`,
  };
  $('.os-body', root).innerHTML = views[key] || '';
  $('.os-window', root).hidden = false;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
