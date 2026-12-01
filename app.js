const STORAGE_KEY = 'goodworks_site_data_v1';
let defaultData = null;
let siteData = null;
let activeCategory = 'All';

// Initialize site
async function initSite() {
  document.getElementById('year').textContent = new Date().getFullYear();
  setupNavigation();
  setupContactForm();
  setupAdminModal();

  try {
    const res = await fetch('data.json', { cache: 'no-store' });
    defaultData = await res.json();
  } catch (err) {
    defaultData = getFallbackData();
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  siteData = saved ? deepMerge(structuredClone(defaultData), JSON.parse(saved)) : structuredClone(defaultData);

  renderAll();

  if (window.location.hash === '#admin') {
    openAdminModal();
  }
}

function getFallbackData() {
  return {
    brandName: 'Goodworks Solutions and Consulting',
    tagline: 'Developing People. Transforming Education. Creating Solutions.',
    heroSubheadline: 'We turn real-world educational and operational challenges into practical digital tools, frameworks, and consulting solutions.',
    primaryCtaText: 'Contact Us for Digital Solutions & Consulting',
    secondaryCtaText: 'Explore Our Works',
    valuePillars: [],
    aboutTitle: 'About Goodworks Solutions and Consulting',
    aboutParagraphs: [],
    missionStatement: 'To develop people, transform educational practice, and create innovative solutions that empower individuals and institutions to achieve meaningful and sustainable growth.',
    focusAreas: [],
    coreValues: [],
    contact: {
      headline: 'Need a Digital Solution or Consulting Partner?',
      subtext: 'Reach out to discuss custom web apps, digital tools, educational technology, or consulting tailored to your goals.',
      email: 'goodworksolutionsconsulting@gmail.com',
      whatsapp: '2347088920908',
      whatsappDisplay: '+234 708 892 0908'
    },
    projects: [],
    adminPin: '2026'
  };
}

function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (Array.isArray(source[key])) {
      target[key] = source[key];
    } else if (source[key] && typeof source[key] === 'object') {
      target[key] = deepMerge(target[key] || {}, source[key]);
    } else if (source[key] !== undefined) {
      target[key] = source[key];
    }
  }
  return target;
}

function saveLocalSiteData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(siteData));
}

function renderAll() {
  document.title = siteData.brandName;
  document.getElementById('hero-headline').textContent = siteData.tagline;
  document.getElementById('hero-subheadline').textContent = siteData.heroSubheadline;
  document.getElementById('hero-primary-cta').textContent = siteData.primaryCtaText;
  document.getElementById('hero-secondary-cta').textContent = siteData.secondaryCtaText;

  // Value Pillars
  const pillarsGrid = document.getElementById('value-pillars-grid');
  pillarsGrid.innerHTML = (siteData.valuePillars || [])
    .map(
      (item) => `
      <article class="card">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description)}</p>
      </article>
    `
    )
    .join('');

  // About & Mission
  document.getElementById('about-title').textContent = siteData.aboutTitle;
  document.getElementById('about-paragraphs').innerHTML = (siteData.aboutParagraphs || [])
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');
  document.getElementById('mission-statement').textContent = siteData.missionStatement;

  // Works & Filters
  renderCategoryFilters();
  renderProjects();

  // Focus Areas
  const focusGrid = document.getElementById('focus-areas-grid');
  focusGrid.innerHTML = (siteData.focusAreas || [])
    .map(
      (area) => `
      <article class="card">
        <h3>${escapeHtml(area.title)}</h3>
        <p>${escapeHtml(area.description)}</p>
        ${area.valueNote ? `<p class="focus-value-line">${escapeHtml(area.valueNote)}</p>` : ''}
      </article>
    `
    )
    .join('');

  // Core Values
  const valuesGrid = document.getElementById('core-values-grid');
  valuesGrid.innerHTML = (siteData.coreValues || [])
    .map(
      (val) => `
      <article class="card">
        <h3>${escapeHtml(val.name)}</h3>
        <p>${escapeHtml(val.description)}</p>
      </article>
    `
    )
    .join('');

  // Contact & Footer
  const c = siteData.contact || {};
  document.getElementById('contact-headline').textContent = c.headline || '';
  document.getElementById('contact-subtext').textContent = c.subtext || '';
  document.getElementById('email-display').textContent = c.email || '';
  document.getElementById('email-link').href = `mailto:${c.email || ''}`;
  document.getElementById('whatsapp-display').textContent = c.whatsappDisplay || c.whatsapp || '';
  const cleanWa = (c.whatsapp || '').replace(/\D/g, '');
  document.getElementById('whatsapp-link').href = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'Hello Goodworks Solutions and Consulting, I would like to discuss a digital solution or consulting.'
  )}`;

  document.getElementById('footer-brand').textContent = siteData.brandName;
  document.getElementById('footer-tagline').textContent = siteData.tagline;

  if (!document.getElementById('admin-workspace').hidden) {
    renderAdminProjectsList();
    refreshJsonPreview();
  }
}

function renderCategoryFilters() {
  const filterBar = document.getElementById('filter-bar');
  const categories = ['All', ...new Set((siteData.projects || []).map((p) => p.category).filter(Boolean))];
  if (!categories.includes(activeCategory)) activeCategory = 'All';

  filterBar.innerHTML = categories
    .map(
      (cat) => `
      <button type="button" class="filter-btn ${cat === activeCategory ? 'active' : ''}" data-category="${escapeAttr(cat)}">
        ${escapeHtml(cat)}
      </button>
    `
    )
    .join('');

  filterBar.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category;
      renderCategoryFilters();
      renderProjects();
    });
  });
}

function renderProjects() {
  const grid = document.getElementById('projects-grid');
  const list =
    activeCategory === 'All'
      ? siteData.projects || []
      : (siteData.projects || []).filter((p) => p.category === activeCategory);

  if (!list.length) {
    grid.innerHTML = `<div class="card"><p>No items in this category yet. Add items anytime via the Admin Dashboard.</p></div>`;
    return;
  }

  grid.innerHTML = list
    .map((proj) => {
      const hasImg = proj.image && proj.image.trim().length > 0;
      const mediaHtml = hasImg
        ? `<img src="${escapeAttr(proj.image)}" alt="${escapeAttr(proj.title)}" class="project-thumb" />`
        : `<div class="project-thumb-placeholder">${escapeHtml(proj.category || 'GOODWORKS')}</div>`;

      const url = proj.ctaUrl || '#contact';
      const isExternal = /^https?:\/\//i.test(url);

      return `
        <article class="card">
          ${mediaHtml}
          <div class="project-cat">${escapeHtml(proj.category || 'Work')}</div>
          <h3>${escapeHtml(proj.title)}</h3>
          ${proj.valueBadge ? `<span class="value-pill">${escapeHtml(proj.valueBadge)}</span>` : ''}
          <p>${escapeHtml(proj.description)}</p>
          <div class="project-footer">
            <a href="${escapeAttr(url)}" class="btn btn-outline" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
              ${escapeHtml(proj.ctaLabel || 'Learn More')}
            </a>
          </div>
        </article>
      `;
    })
    .join('');
}

// Mobile Menu
function setupNavigation() {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('nav-links');

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Contact Form
function setupContactForm() {
  const form = document.getElementById('inquiry-form');
  const waBtn = document.getElementById('send-whatsapp-btn');
  const copyBtn = document.getElementById('copy-email-btn');
  const status = document.getElementById('form-status');

  copyBtn.addEventListener('click', async () => {
    const email = siteData.contact.email || '';
    try {
      await navigator.clipboard.writeText(email);
      copyBtn.textContent = 'Copied';
      setTimeout(() => (copyBtn.textContent = 'Copy'), 1800);
    } catch {
      status.textContent = `Email: ${email}`;
    }
  });

  function buildMessage() {
    const name = document.getElementById('inq-name').value.trim();
    const org = document.getElementById('inq-org').value.trim();
    const need = document.getElementById('inq-need').value;
    const msg = document.getElementById('inq-message').value.trim();
    return {
      name,
      org,
      need,
      msg,
      body: `Name: ${name}\nOrganisation/Role: ${org || 'N/A'}\nArea: ${need}\n\nDetails:\n${msg}`
    };
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = buildMessage();
    if (!data.name || !data.msg) {
      status.textContent = 'Please enter your name and project details.';
      return;
    }
    const email = siteData.contact.email || 'goodworksolutionsconsulting@gmail.com';
    const subject = encodeURIComponent(`Goodworks Inquiry: ${data.need} — ${data.name}`);
    const body = encodeURIComponent(data.body);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    status.textContent = 'Opening your email app with your message ready to send.';
  });

  waBtn.addEventListener('click', () => {
    const data = buildMessage();
    if (!data.name || !data.msg) {
      status.textContent = 'Please enter your name and project details before sending via WhatsApp.';
      return;
    }
    const cleanWa = (siteData.contact.whatsapp || '2347088920908').replace(/\D/g, '');
    const text = encodeURIComponent(`Hello Goodworks Solutions and Consulting,\n\n${data.body}`);
    window.open(`https://wa.me/${cleanWa}?text=${text}`, '_blank', 'noopener,noreferrer');
    status.textContent = 'Opening WhatsApp with your inquiry.';
  });
}

// Admin Dashboard
function setupAdminModal() {
  const modal = document.getElementById('admin-modal');
  const openBtn = document.getElementById('open-admin-btn');
  const closeBtn = document.getElementById('close-admin-btn');
  const loginForm = document.getElementById('admin-login-form');
  const authError = document.getElementById('admin-auth-error');

  openBtn.addEventListener('click', openAdminModal);
  closeBtn.addEventListener('click', closeAdminModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeAdminModal();
  });

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#admin') openAdminModal();
  });

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = document.getElementById('admin-pin-input').value.trim();
    if (entered === (siteData.adminPin || '2026')) {
      authError.textContent = '';
      document.getElementById('admin-auth-view').hidden = true;
      document.getElementById('admin-workspace').hidden = false;
      populateDetailsForm();
      renderAdminProjectsList();
      refreshJsonPreview();
    } else {
      authError.textContent = 'Incorrect PIN. Please try again.';
    }
  });

  // Tabs
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.admin-tab-content').forEach((c) => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      if (tab.dataset.tab === 'tab-export') refreshJsonPreview();
    });
  });

  // Image file to data URL
  document.getElementById('proj-image-file').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      document.getElementById('proj-image-url').value = reader.result;
    };
    reader.readAsDataURL(file);
  });

  // Project Save / Edit
  const projForm = document.getElementById('project-editor-form');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');

  cancelEditBtn.addEventListener('click', resetProjectForm);

  projForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const idField = document.getElementById('proj-id').value;
    const item = {
      id: idField || `proj-${Date.now()}`,
      title: document.getElementById('proj-title').value.trim(),
      category: document.getElementById('proj-category').value.trim(),
      valueBadge: document.getElementById('proj-value').value.trim(),
      description: document.getElementById('proj-desc').value.trim(),
      ctaLabel: document.getElementById('proj-cta-label').value.trim() || 'Inquire About This',
      ctaUrl: document.getElementById('proj-cta-url').value.trim() || '#contact',
      image: document.getElementById('proj-image-url').value.trim()
    };

    siteData.projects = siteData.projects || [];
    const idx = siteData.projects.findIndex((p) => p.id === item.id);
    if (idx >= 0) {
      siteData.projects[idx] = item;
    } else {
      siteData.projects.unshift(item);
    }

    saveLocalSiteData();
    resetProjectForm();
    renderAll();
  });

  // Details Save
  document.getElementById('details-editor-form').addEventListener('submit', (e) => {
    e.preventDefault();
    siteData.tagline = document.getElementById('edit-tagline').value.trim();
    siteData.heroSubheadline = document.getElementById('edit-hero-sub').value.trim();
    siteData.primaryCtaText = document.getElementById('edit-cta-text').value.trim();
    siteData.missionStatement = document.getElementById('edit-mission').value.trim();
    siteData.contact.email = document.getElementById('edit-email').value.trim();
    const waRaw = document.getElementById('edit-whatsapp').value.trim();
    siteData.contact.whatsapp = waRaw.replace(/\D/g, '');
    siteData.contact.whatsappDisplay = waRaw;
    siteData.adminPin = document.getElementById('edit-pin').value.trim() || '2026';

    saveLocalSiteData();
    renderAll();
    document.getElementById('details-status').textContent = 'Site details updated locally. Export data.json to publish to GitHub Pages.';
  });

  // Export & Reset
  document.getElementById('download-json-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(siteData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data.json';
    a.click();
    URL.revokeObjectURL(url);
    document.getElementById('export-status').textContent = 'Downloaded data.json — upload it to your GitHub repository root.';
  });

  document.getElementById('copy-json-btn').addEventListener('click', async () => {
    const jsonStr = JSON.stringify(siteData, null, 2);
    try {
      await navigator.clipboard.writeText(jsonStr);
      document.getElementById('export-status').textContent = 'Copied JSON to clipboard.';
    } catch {
      document.getElementById('export-status').textContent = 'Select and copy the JSON from the box below.';
    }
  });

  document.getElementById('reset-default-btn').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    siteData = structuredClone(defaultData);
    renderAll();
    populateDetailsForm();
    document.getElementById('export-status').textContent = 'Reset to default data.json.';
  });
}

function openAdminModal() {
  document.getElementById('admin-modal').hidden = false;
}

function closeAdminModal() {
  document.getElementById('admin-modal').hidden = true;
}

function populateDetailsForm() {
  document.getElementById('edit-tagline').value = siteData.tagline || '';
  document.getElementById('edit-hero-sub').value = siteData.heroSubheadline || '';
  document.getElementById('edit-cta-text').value = siteData.primaryCtaText || '';
  document.getElementById('edit-mission').value = siteData.missionStatement || '';
  document.getElementById('edit-email').value = siteData.contact?.email || '';
  document.getElementById('edit-whatsapp').value = siteData.contact?.whatsappDisplay || siteData.contact?.whatsapp || '';
  document.getElementById('edit-pin').value = siteData.adminPin || '2026';
}

function resetProjectForm() {
  document.getElementById('project-editor-form').reset();
  document.getElementById('proj-id').value = '';
  document.getElementById('project-form-heading').textContent = 'Add New Work / Product';
  document.getElementById('cancel-edit-btn').hidden = true;
}

function renderAdminProjectsList() {
  const wrap = document.getElementById('admin-projects-list');
  const list = siteData.projects || [];

  if (!list.length) {
    wrap.innerHTML = `<p>No works added yet.</p>`;
    return;
  }

  wrap.innerHTML = list
    .map(
      (p) => `
      <div class="admin-item-row">
        <div class="admin-item-meta">
          <strong>${escapeHtml(p.title)}</strong>
          <span>${escapeHtml(p.category || '')} ${p.valueBadge ? '• ' + escapeHtml(p.valueBadge) : ''}</span>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn-mini" onclick="editProject('${escapeAttr(p.id)}')">Edit</button>
          <button type="button" class="btn-mini danger" onclick="deleteProject('${escapeAttr(p.id)}')">Delete</button>
        </div>
      </div>
    `
    )
    .join('');
}

window.editProject = function (id) {
  const p = (siteData.projects || []).find((item) => item.id === id);
  if (!p) return;
  document.getElementById('proj-id').value = p.id;
  document.getElementById('proj-title').value = p.title || '';
  document.getElementById('proj-category').value = p.category || '';
  document.getElementById('proj-value').value = p.valueBadge || '';
  document.getElementById('proj-desc').value = p.description || '';
  document.getElementById('proj-cta-label').value = p.ctaLabel || 'Inquire About This';
  document.getElementById('proj-cta-url').value = p.ctaUrl || '#contact';
  document.getElementById('proj-image-url').value = p.image || '';
  document.getElementById('project-form-heading').textContent = 'Edit Work / Product';
  document.getElementById('cancel-edit-btn').hidden = false;
  document.getElementById('proj-title').focus();
};

window.deleteProject = function (id) {
  siteData.projects = (siteData.projects || []).filter((item) => item.id !== id);
  saveLocalSiteData();
  renderAll();
};

function refreshJsonPreview() {
  const box = document.getElementById('json-preview');
  if (box) box.value = JSON.stringify(siteData, null, 2);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

initSite();
