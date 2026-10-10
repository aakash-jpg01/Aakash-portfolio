/**
 * Main application script for Aakash Patil's portfolio
 * Simple, accessible vanilla JavaScript
 */

import { 
  db, 
  doc, 
  getDoc, 
  collection, 
  getDocs, 
  isConfigured 
} from './firebase-config.js';

// Application state
let currentPortfolioData = window.DEFAULT_PORTFOLIO_DATA || {};
let activeProjectFilter = 'all';
let activeAchievementFilter = 'all';
let achievementsVisibleCount = 6;
let selectedCertificateId = null;

/* --------------------------------------------------------------------------
   1. Theme System (Light, Dark, System)
   -------------------------------------------------------------------------- */
const THEME_STORAGE_KEY = 'portfolio-theme-mode';
const systemMediaMatch = window.matchMedia('(prefers-color-scheme: dark)');

function getSavedThemeMode() {
  return localStorage.getItem(THEME_STORAGE_KEY) || 'system';
}

function applyTheme(mode) {
  let effectiveTheme = 'light';
  if (mode === 'dark') {
    effectiveTheme = 'dark';
  } else if (mode === 'light') {
    effectiveTheme = 'light';
  } else {
    // System mode follows device OS
    effectiveTheme = systemMediaMatch.matches ? 'dark' : 'light';
  }

  document.documentElement.setAttribute('data-theme', effectiveTheme);

  // Update navbar indicator icon
  const indicator = document.getElementById('theme-icon-indicator');
  if (indicator) {
    if (mode === 'dark') {
      indicator.setAttribute('data-lucide', 'moon');
    } else if (mode === 'light') {
      indicator.setAttribute('data-lucide', 'sun');
    } else {
      indicator.setAttribute('data-lucide', 'monitor');
    }
  }

  // Update active status in dropdown
  const dropdownItems = document.querySelectorAll('.theme-dropdown-item');
  dropdownItems.forEach(item => {
    item.classList.toggle('active', item.dataset.mode === mode);
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function setupThemeSystem() {
  const currentMode = getSavedThemeMode();
  applyTheme(currentMode);

  // Live update if device changes OS theme while site is open
  systemMediaMatch.addEventListener('change', () => {
    if (getSavedThemeMode() === 'system') {
      applyTheme('system');
    }
  });

  const toggleBtn = document.getElementById('theme-toggle-btn');
  const dropdown = document.getElementById('theme-dropdown');

  if (toggleBtn && dropdown) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('show');
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target) && e.target !== toggleBtn) {
        dropdown.classList.remove('show');
      }
    });

    dropdown.querySelectorAll('.theme-dropdown-item').forEach(item => {
      item.addEventListener('click', () => {
        const selectedMode = item.dataset.mode;
        localStorage.setItem(THEME_STORAGE_KEY, selectedMode);
        applyTheme(selectedMode);
        dropdown.classList.remove('show');
        showToast(`Theme switched to ${selectedMode}`);
      });
    });
  }
}

/* --------------------------------------------------------------------------
   2. Scroll Progress & Navigation Highlights
   -------------------------------------------------------------------------- */
function setupScrollProgressAndNav() {
  const scrollProgress = document.getElementById('scroll-progress');
  const backToTopBtn = document.getElementById('back-to-top-btn');
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const mobileToggle = document.getElementById('mobile-nav-toggle');
  const navMenu = document.getElementById('nav-menu');

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    
    if (scrollProgress) {
      scrollProgress.style.width = `${progress}%`;
    }

    if (backToTopBtn) {
      backToTopBtn.classList.toggle('visible', scrollTop > 350);
    }

    // Active Section Link Highlight
    let currentSectionId = '';
    sections.forEach(section => {
      if (section.style.display === 'none') return;
      const sectionTop = section.offsetTop - 120;
      const sectionHeight = section.offsetHeight;
      if (scrollTop >= sectionTop && scrollTop < sectionTop + sectionHeight) {
        currentSectionId = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${currentSectionId}`);
    });
  });

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Mobile Menu Toggle
  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      navMenu.classList.toggle('open');
      const isOpen = navMenu.classList.contains('open');
      mobileToggle.setAttribute('aria-expanded', isOpen);
    });

    // Close menu when clicking link
    navMenu.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        navMenu.classList.remove('open');
      }
    });
  }
}

/* --------------------------------------------------------------------------
   3. Typing Effect in Hero Section
   -------------------------------------------------------------------------- */
function setupTypingEffect(words) {
  const typedTarget = document.getElementById('typed-text');
  if (!typedTarget || !words || !words.length) return;

  let wordIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let typingSpeed = 100;

  function type() {
    const currentWord = words[wordIndex] || "";
    if (isDeleting) {
      typedTarget.textContent = currentWord.substring(0, charIndex - 1);
      charIndex--;
      typingSpeed = 50;
    } else {
      typedTarget.textContent = currentWord.substring(0, charIndex + 1);
      charIndex++;
      typingSpeed = 100;
    }

    if (!isDeleting && charIndex === currentWord.length) {
      isDeleting = true;
      typingSpeed = 1800; // Pause at end of word
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      typingSpeed = 400; // Pause before new word
    }

    setTimeout(type, typingSpeed);
  }

  type();
}

/* --------------------------------------------------------------------------
   4. Render Sections (Clean & Never Empty)
   -------------------------------------------------------------------------- */
function renderProfile(profile) {
  if (!profile) return;
  const nameEl = document.getElementById('hero-name');
  const bioEl = document.getElementById('hero-bio');
  const avatarImg = document.getElementById('avatar-img');
  const avatarFallback = document.getElementById('avatar-fallback');

  if (nameEl && profile.name) nameEl.textContent = profile.name;
  if (bioEl && profile.roleBio) bioEl.textContent = profile.roleBio;
  if (avatarFallback && profile.initials) avatarFallback.textContent = profile.initials;

  // Profile Photo: if URL exists, show image. If missing, show initials "AP"
  if (avatarImg) {
    if (profile.avatarUrl && profile.avatarUrl.trim() !== '') {
      avatarImg.src = profile.avatarUrl;
      avatarImg.style.display = 'block';
      avatarImg.onerror = () => {
        avatarImg.style.display = 'none';
        if (avatarFallback) avatarFallback.style.display = 'flex';
      };
      if (avatarFallback) avatarFallback.style.display = 'none';
    } else {
      avatarImg.style.display = 'none';
      if (avatarFallback) avatarFallback.style.display = 'flex';
    }
  }

  // Social Links: Render ONLY non-empty links using inline SVGs
  const socials = document.getElementById('hero-socials');
  if (socials) {
    let socialHtml = '';

    if (profile.github && profile.github.trim() !== '' && profile.github !== '#') {
      socialHtml += `
        <a href="${escapeHTML(profile.github)}" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="GitHub">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>
          </svg>
        </a>`;
    }

    if (profile.linkedin && profile.linkedin.trim() !== '' && profile.linkedin !== '#') {
      socialHtml += `
        <a href="${escapeHTML(profile.linkedin)}" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="LinkedIn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
            <rect x="2" y="9" width="4" height="12"></rect>
            <circle cx="4" cy="4" r="2"></circle>
          </svg>
        </a>`;
    }

    if (profile.email && profile.email.trim() !== '') {
      socialHtml += `
        <a href="mailto:${escapeHTML(profile.email)}" class="social-icon-btn" aria-label="Email">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect width="20" height="16" x="2" y="4" rx="2"></rect>
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
          </svg>
        </a>`;
    }

    socials.innerHTML = socialHtml;
  }
}

function renderAbout(about) {
  if (!about) return;
  const summaryEl = document.getElementById('about-summary');
  if (summaryEl && about.summary) summaryEl.textContent = about.summary;

  const factsContainer = document.getElementById('quick-facts-container');
  if (factsContainer && about.quickFacts && about.quickFacts.length) {
    factsContainer.innerHTML = about.quickFacts
      .filter(f => f.label && f.value)
      .map(fact => `
        <div class="fact-card">
          <div class="fact-icon"><i data-lucide="${escapeHTML(fact.icon || 'star')}"></i></div>
          <div class="fact-label">${escapeHTML(fact.label)}</div>
          <div class="fact-value">${escapeHTML(fact.value)}</div>
        </div>
      `).join('');
  }
}

function renderSkills(skills) {
  const container = document.getElementById('skills-grid');
  if (!container || !skills || !skills.length) return;

  container.innerHTML = skills
    .filter(g => g.category && g.items && g.items.length)
    .map(group => `
      <div class="skill-card reveal-on-scroll">
        <div class="skill-card-header">
          <div class="skill-icon"><i data-lucide="${escapeHTML(group.icon || 'code')}"></i></div>
          <h3 class="skill-title">${escapeHTML(group.category)}</h3>
        </div>
        <div class="skill-badges">
          ${(group.items || []).map(skill => `<span class="skill-pill">${escapeHTML(skill)}</span>`).join('')}
        </div>
      </div>
    `).join('');
}

/* --------------------------------------------------------------------------
   Projects Section & Multi-category Filter Fix
   -------------------------------------------------------------------------- */
function buildProjectsFilterBar(projects) {
  const filterBar = document.getElementById('projects-filter-bar');
  if (!filterBar || !projects) return;

  // Collect all unique categories used by at least one project
  const categorySet = new Set();
  projects.forEach(p => {
    const cats = Array.isArray(p.categories) ? p.categories : (p.category ? [p.category] : []);
    cats.forEach(c => {
      if (c && c.trim()) categorySet.add(c.trim());
    });
  });

  const availableCategories = Array.from(categorySet);

  // Always show "All", followed only by categories in use
  let buttonsHtml = `<button class="filter-btn ${activeProjectFilter === 'all' ? 'active' : ''}" data-filter="all">All</button>`;
  availableCategories.forEach(cat => {
    const isActive = activeProjectFilter.toLowerCase() === cat.toLowerCase();
    buttonsHtml += `<button class="filter-btn ${isActive ? 'active' : ''}" data-filter="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`;
  });

  filterBar.innerHTML = buttonsHtml;

  // Add click listeners to filter buttons
  filterBar.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeProjectFilter = btn.dataset.filter;
      renderProjects(currentPortfolioData.projects, activeProjectFilter);
      if (window.lucide) window.lucide.createIcons();
    });
  });
}

function renderProjects(projects, filter = 'all') {
  const container = document.getElementById('projects-grid');
  if (!container || !projects) return;

  const cleanFilter = (filter || 'all').trim().toLowerCase();

  const filtered = cleanFilter === 'all'
    ? projects
    : projects.filter(p => {
        const cats = Array.isArray(p.categories) ? p.categories : (p.category ? [p.category] : []);
        return cats.some(c => c && c.trim().toLowerCase() === cleanFilter);
      });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">No projects in this group yet.</div>`;
    return;
  }

  // Sort: featured items first
  const sorted = [...filtered].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  container.innerHTML = sorted.map(proj => {
    const hasGithub = proj.githubUrl && proj.githubUrl !== '#' && proj.githubUrl.trim() !== '';
    const hasLive = proj.liveUrl && proj.liveUrl !== '#' && proj.liveUrl.trim() !== '';
    const cats = Array.isArray(proj.categories) ? proj.categories : (proj.category ? [proj.category] : []);

    return `
      <div class="project-card ${proj.featured ? 'featured' : ''} reveal-on-scroll">
        <div>
          <div class="project-header">
            <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
              ${cats.map(c => `<span class="project-category">${escapeHTML(c)}</span>`).join('')}
            </div>
            ${proj.featured ? `
              <span class="project-featured-badge">
                <i data-lucide="sparkles" style="width: 14px; height: 14px;"></i> Featured
              </span>
            ` : ''}
          </div>
          <h3 class="project-title">${escapeHTML(proj.title)}</h3>
          <p class="project-description">${escapeHTML(proj.description)}</p>
          <div class="project-tags">
            ${(proj.tech || []).map(t => `<span class="project-tag">${escapeHTML(t)}</span>`).join('')}
          </div>
        </div>
        ${(hasGithub || hasLive) ? `
          <div class="project-links">
            ${hasGithub ? `
              <a href="${escapeHTML(proj.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
                <i data-lucide="github" style="width: 16px; height: 16px;"></i> Code
              </a>
            ` : ''}
            ${hasLive ? `
              <a href="${escapeHTML(proj.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                <i data-lucide="external-link" style="width: 16px; height: 16px;"></i> Live demo
              </a>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function renderExperience(experience) {
  const container = document.getElementById('experience-timeline');
  if (!container || !experience || !experience.length) return;

  container.innerHTML = experience.map(exp => `
    <div class="timeline-item reveal-on-scroll">
      <div class="timeline-marker"></div>
      <div class="timeline-content">
        <div class="timeline-header">
          <h3 class="timeline-role">${escapeHTML(exp.role)}</h3>
          <span class="timeline-duration">${escapeHTML(exp.duration)}</span>
        </div>
        <div class="timeline-org">${escapeHTML(exp.organization)}</div>
        <ul class="timeline-list">
          ${(exp.highlights || []).map(h => `<li>${escapeHTML(h)}</li>`).join('')}
        </ul>
      </div>
    </div>
  `).join('');
}

function renderAchievements(achievements, filter = 'all', limit = 6) {
  const container = document.getElementById('achievements-grid');
  const paginationWrap = document.getElementById('achievements-pagination-wrap');
  if (!container || !achievements) return;

  const cleanFilter = (filter || 'all').trim().toLowerCase();
  const filtered = cleanFilter === 'all'
    ? achievements
    : achievements.filter(a => a.category && a.category.trim().toLowerCase() === cleanFilter);

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">No achievements in this group yet.</div>`;
    if (paginationWrap) paginationWrap.style.display = 'none';
    return;
  }

  const itemsToShow = filtered.slice(0, limit);

  container.innerHTML = itemsToShow.map(item => `
    <div class="achievement-card reveal-on-scroll">
      <div class="achievement-top">
        <span class="achievement-category">${escapeHTML(item.category || 'General')}</span>
        ${item.date ? `<span class="achievement-date">${escapeHTML(item.date)}</span>` : ''}
      </div>
      ${item.imageUrl ? `<img src="${escapeHTML(item.imageUrl)}" alt="${escapeHTML(item.title)}" class="achievement-img" loading="lazy">` : ''}
      <h3 class="achievement-title">${escapeHTML(item.title)}</h3>
      <p class="achievement-desc">${escapeHTML(item.description)}</p>
      ${item.link && item.link !== '#' ? `
        <a href="${escapeHTML(item.link)}" target="_blank" rel="noopener noreferrer" class="achievement-link">
          View details <i data-lucide="external-link" style="width: 14px; height: 14px;"></i>
        </a>
      ` : ''}
    </div>
  `).join('');

  if (paginationWrap) {
    paginationWrap.style.display = filtered.length > limit ? 'block' : 'none';
  }
}

function renderEducation(education) {
  const container = document.getElementById('education-container');
  if (!container || !education || !education.length) return;

  container.innerHTML = education.map(edu => `
    <div class="edu-card">
      <div class="edu-header">
        <div class="edu-degree">${escapeHTML(edu.degree)}</div>
        <span class="edu-year">${escapeHTML(edu.duration)}</span>
      </div>
      <div class="edu-institution">${escapeHTML(edu.institution)}</div>
      <span class="edu-grade">${escapeHTML(edu.grade)}</span>
    </div>
  `).join('');
}

/* --------------------------------------------------------------------------
   Certificates Section & Interactive Viewer Panel
   -------------------------------------------------------------------------- */
function renderCertifications(certifications) {
  const container = document.getElementById('certifications-container');
  if (!container || !certifications || !certifications.length) return;

  container.innerHTML = certifications.map((cert, idx) => {
    const certId = cert.id || `cert-${idx}`;
    const isSelected = selectedCertificateId === certId;

    return `
      <div 
        class="cert-card ${isSelected ? 'active' : ''}" 
        data-cert-id="${escapeHTML(certId)}"
        tabindex="0"
        role="button"
        aria-pressed="${isSelected}"
        aria-label="View details for ${escapeHTML(cert.title)}"
      >
        <div class="cert-icon"><i data-lucide="${escapeHTML(cert.icon || 'award')}"></i></div>
        <div class="cert-info">
          <h4>${escapeHTML(cert.title)}</h4>
          <p>${escapeHTML(cert.issuer || 'Accreditation')}</p>
        </div>
      </div>
    `;
  }).join('');

  // Wire Click and Keyboard (Enter / Space) to open certificate viewer
  container.querySelectorAll('.cert-card').forEach(card => {
    const handleSelect = () => {
      const id = card.dataset.certId;
      openCertificateViewer(id);
    };

    card.addEventListener('click', handleSelect);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSelect();
      }
    });
  });
}

function openCertificateViewer(certId) {
  const certs = currentPortfolioData.certifications || [];
  const cert = certs.find((c, idx) => (c.id || `cert-${idx}`) === certId);
  if (!cert) return;

  selectedCertificateId = certId;

  // Highlight selected card
  document.querySelectorAll('.cert-card').forEach(c => {
    const match = c.dataset.certId === certId;
    c.classList.toggle('active', match);
    c.setAttribute('aria-pressed', match);
  });

  const panel = document.getElementById('cert-viewer-panel');
  const titleEl = document.getElementById('cert-viewer-title');
  const subEl = document.getElementById('cert-viewer-subtitle');
  const imgEl = document.getElementById('cert-viewer-img');
  const placeholderEl = document.getElementById('cert-viewer-placeholder');
  const actionsEl = document.getElementById('cert-viewer-actions');

  if (!panel) return;

  titleEl.textContent = cert.title;
  subEl.textContent = `Given by: ${cert.issuer || 'Issuer'}${cert.date ? ' • ' + cert.date : ''}`;

  // Image handling
  if (cert.imageUrl && cert.imageUrl.trim() !== '') {
    imgEl.src = cert.imageUrl;
    imgEl.style.display = 'block';
    placeholderEl.style.display = 'none';
  } else {
    imgEl.src = '';
    imgEl.style.display = 'none';
    placeholderEl.style.display = 'block';
    placeholderEl.textContent = 'Certificate image not added yet.';
  }

  // Link button handling
  const link = cert.verifyUrl || cert.link;
  if (link && link.trim() !== '' && link !== '#') {
    actionsEl.innerHTML = `
      <a href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
        <i data-lucide="external-link" style="width: 14px; height: 14px;"></i>
        ${cert.imageUrl ? 'Verify certificate' : 'Open certificate'}
      </a>
    `;
  } else {
    actionsEl.innerHTML = '';
  }

  panel.classList.add('open');
  if (window.lucide) window.lucide.createIcons();

  // Smooth scroll to viewer panel
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeCertificateViewer() {
  const panel = document.getElementById('cert-viewer-panel');
  if (panel) panel.classList.remove('open');
  selectedCertificateId = null;
  document.querySelectorAll('.cert-card').forEach(c => {
    c.classList.remove('active');
    c.setAttribute('aria-pressed', 'false');
  });
}

function setupCertificateViewerEvents() {
  const closeBtn = document.getElementById('cert-viewer-close-btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeCertificateViewer);
  }

  // Escape key closes panel
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCertificateViewer();
    }
  });
}

/* --------------------------------------------------------------------------
   Custom Sections Rendering
   -------------------------------------------------------------------------- */
function renderCustomSections(customSections) {
  const container = document.getElementById('custom-sections-container');
  const navMenu = document.getElementById('nav-menu');
  if (!container) return;

  // Clear existing custom sections and dynamic nav links
  container.innerHTML = '';
  if (navMenu) {
    navMenu.querySelectorAll('.dynamic-nav-item').forEach(el => el.remove());
  }

  if (!customSections || !customSections.length) return;

  customSections.forEach(section => {
    if (section.hidden) return;

    const sectionId = `custom-sec-${section.id}`;

    // Add to navbar if enabled
    if (section.showInNav && navMenu) {
      const li = document.createElement('li');
      li.className = 'dynamic-nav-item';
      li.innerHTML = `<a href="#${sectionId}" class="nav-link">${escapeHTML(section.title)}</a>`;
      navMenu.appendChild(li);
    }

    // Build section content based on layout
    let layoutHtml = '';
    const items = section.items || [];

    if (section.layout === 'paragraph') {
      layoutHtml = `
        <div class="custom-paragraph-view">
          ${items.map(it => `
            <div style="margin-bottom: 1rem;">
              ${it.title ? `<h3 style="font-size: 1.25rem; margin-bottom: 0.5rem; color: var(--text-primary);">${escapeHTML(it.title)}</h3>` : ''}
              <p>${escapeHTML(it.description)}</p>
            </div>
          `).join('')}
        </div>
      `;
    } else if (section.layout === 'cards') {
      layoutHtml = `
        <div class="custom-cards-grid">
          ${items.map(it => `
            <div class="custom-card-item">
              ${it.imageUrl ? `<img src="${escapeHTML(it.imageUrl)}" alt="${escapeHTML(it.title)}" style="width: 100%; height: 160px; object-fit: cover; border-radius: var(--radius-sm); margin-bottom: 0.75rem;">` : ''}
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.35rem;">
                <h3 style="font-size: 1.15rem; font-weight: 700;">${escapeHTML(it.title)}</h3>
                ${it.date ? `<span style="font-size: 0.78rem; color: var(--text-muted);">${escapeHTML(it.date)}</span>` : ''}
              </div>
              <p style="color: var(--text-secondary); font-size: 0.925rem; margin-bottom: 1rem;">${escapeHTML(it.description)}</p>
              ${it.link ? `<a href="${escapeHTML(it.link)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" style="margin-top: auto;">Open link</a>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else if (section.layout === 'list') {
      layoutHtml = `
        <div class="custom-list-view">
          ${items.map(it => `
            <div class="custom-list-item">
              <div>
                <strong>${escapeHTML(it.title)}</strong>
                <p style="color: var(--text-secondary); font-size: 0.875rem; margin-top: 0.2rem;">${escapeHTML(it.description)}</p>
              </div>
              ${it.link ? `<a href="${escapeHTML(it.link)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">View</a>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    } else if (section.layout === 'timeline') {
      layoutHtml = `
        <div class="timeline">
          ${items.map(it => `
            <div class="timeline-item">
              <div class="timeline-marker"></div>
              <div class="timeline-content">
                <div class="timeline-header">
                  <h3 class="timeline-role">${escapeHTML(it.title)}</h3>
                  ${it.date ? `<span class="timeline-duration">${escapeHTML(it.date)}</span>` : ''}
                </div>
                <p style="color: var(--text-secondary);">${escapeHTML(it.description)}</p>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (section.layout === 'gallery') {
      layoutHtml = `
        <div class="custom-gallery-grid">
          ${items.map(it => `
            <div class="custom-gallery-item">
              ${it.imageUrl ? `<img src="${escapeHTML(it.imageUrl)}" alt="${escapeHTML(it.title)}" loading="lazy">` : ''}
              <div class="custom-gallery-caption">
                <strong>${escapeHTML(it.title)}</strong>
                ${it.description ? `<p style="font-size: 0.8rem; color: var(--text-muted); font-weight: 400;">${escapeHTML(it.description)}</p>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    const secEl = document.createElement('section');
    secEl.id = sectionId;
    secEl.className = 'section-alt';
    secEl.innerHTML = `
      <div class="container">
        <div class="section-header reveal-on-scroll">
          <span class="section-tag">${escapeHTML(section.title)}</span>
          <h2 class="section-title">${escapeHTML(section.title)}</h2>
        </div>
        ${layoutHtml || '<div class="empty-state">No items added to this section yet.</div>'}
      </div>
    `;

    container.appendChild(secEl);
  });
}

/* --------------------------------------------------------------------------
   Section Visibility Controller
   -------------------------------------------------------------------------- */
function applySectionVisibility(visibility) {
  if (!visibility) return;
  const mapping = {
    about: 'about',
    skills: 'skills',
    projects: 'projects',
    experience: 'experience',
    achievements: 'achievements',
    education: 'education',
    contact: 'contact'
  };

  Object.entries(mapping).forEach(([key, sectionId]) => {
    const isVisible = visibility[key] !== false;
    const secEl = document.getElementById(sectionId);
    if (secEl) {
      secEl.style.display = isVisible ? 'block' : 'none';
    }
    const navItem = document.querySelector(`[data-nav-section="${key}"]`);
    if (navItem) {
      navItem.style.display = isVisible ? 'block' : 'none';
    }
  });
}

function renderContact(contact) {
  if (!contact) return;
  const availEl = document.getElementById('contact-availability');
  const emailLink = document.getElementById('contact-email-link');
  const phoneLink = document.getElementById('contact-phone-link');
  const locEl = document.getElementById('contact-location-text');

  if (availEl && contact.availabilityMessage) availEl.textContent = contact.availabilityMessage;
  if (emailLink && contact.email) {
    emailLink.href = `mailto:${contact.email}`;
    emailLink.textContent = contact.email;
  }
  if (phoneLink && contact.phone) {
    phoneLink.href = `tel:${contact.phone.replace(/\s+/g, '')}`;
    phoneLink.textContent = contact.phone;
  }
  if (locEl && contact.location) locEl.textContent = contact.location;
}

function renderAllData(data) {
  applySectionVisibility(data.sectionVisibility);
  renderProfile(data.profile);
  renderAbout(data.about);
  renderSkills(data.skills);

  buildProjectsFilterBar(data.projects);
  renderProjects(data.projects, activeProjectFilter);

  renderExperience(data.experience);
  renderAchievements(data.achievements, activeAchievementFilter, achievementsVisibleCount);
  renderEducation(data.education);
  renderCertifications(data.certifications);
  renderCustomSections(data.customSections);
  renderContact(data.contact);

  if (window.lucide) {
    window.lucide.createIcons();
  }

  setupScrollAnimations();
}

/* --------------------------------------------------------------------------
   5. Interactive Controls & Contact Form Validation
   -------------------------------------------------------------------------- */
function setupInteractions() {
  // Achievements Filter Buttons
  const aFilterBtns = document.querySelectorAll('#achievements-filter-bar .filter-btn');
  aFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      aFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeAchievementFilter = btn.dataset.filter;
      achievementsVisibleCount = 6;
      renderAchievements(currentPortfolioData.achievements, activeAchievementFilter, achievementsVisibleCount);
      if (window.lucide) window.lucide.createIcons();
    });
  });

  // Achievements Show more
  const loadMoreBtn = document.getElementById('load-more-achievements-btn');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      achievementsVisibleCount += 6;
      renderAchievements(currentPortfolioData.achievements, activeAchievementFilter, achievementsVisibleCount);
      if (window.lucide) window.lucide.createIcons();
    });
  }

  // Copy Email Button with exact requirement text change to "Copied!"
  const copyBtn = document.getElementById('copy-email-btn');
  const copyText = document.getElementById('copy-email-text');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const email = currentPortfolioData.contact?.email || 'patilaakash0081@gmail.com';
      navigator.clipboard.writeText(email).then(() => {
        if (copyText) copyText.textContent = 'Copied!';
        showToast('Email copied to clipboard!');
        setTimeout(() => {
          if (copyText) copyText.textContent = 'Copy email';
        }, 2500);
      }).catch(() => {
        showToast('Sorry, could not copy email.', 'error');
      });
    });
  }

  // Contact Form with exact text requirements
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('form-name');
      const emailInput = document.getElementById('form-email');
      const msgInput = document.getElementById('form-message');

      let isValid = true;

      // Validate Name
      if (!nameInput.value.trim()) {
        document.getElementById('fg-name').classList.add('has-error');
        isValid = false;
      } else {
        document.getElementById('fg-name').classList.remove('has-error');
      }

      // Validate Email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailInput.value.trim())) {
        document.getElementById('fg-email').classList.add('has-error');
        isValid = false;
      } else {
        document.getElementById('fg-email').classList.remove('has-error');
      }

      // Validate Message
      if (!msgInput.value.trim()) {
        document.getElementById('fg-message').classList.add('has-error');
        isValid = false;
      } else {
        document.getElementById('fg-message').classList.remove('has-error');
      }

      if (isValid) {
        const submitBtn = document.getElementById('form-submit-btn');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Sending...</span>`;

        setTimeout(() => {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
          contactForm.reset();
          showToast('Thank you! Your message was sent.');
        }, 600);
      }
    });
  }

  // Auto copyright year
  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

/* --------------------------------------------------------------------------
   6. Scroll Animations via IntersectionObserver
   -------------------------------------------------------------------------- */
function setupScrollAnimations() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.reveal-on-scroll').forEach(el => el.classList.add('revealed'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal-on-scroll:not(.revealed)').forEach(el => {
    observer.observe(el);
  });
}

/* --------------------------------------------------------------------------
   7. Data Fetching (Firestore + Offline cache + Fallbacks)
   -------------------------------------------------------------------------- */
async function loadPortfolioData() {
  const CACHE_KEY = 'cached-portfolio-content';

  // Read local cache first for instant load
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      currentPortfolioData = JSON.parse(cached);
      renderAllData(currentPortfolioData);
    } catch (e) {
      console.warn("Invalid cached data format", e);
    }
  } else {
    renderAllData(currentPortfolioData);
  }

  // If Firebase is configured, fetch latest documents
  if (isConfigured && db) {
    try {
      // 1. Fetch main portfolio document
      const docRef = doc(db, 'portfolio', 'content');
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const liveData = docSnap.data();
        currentPortfolioData = { ...currentPortfolioData, ...liveData };
      }

      // 2. Fetch certificates collection
      try {
        const certsSnap = await getDocs(collection(db, 'certificates'));
        if (!certsSnap.empty) {
          const liveCerts = [];
          certsSnap.forEach(d => liveCerts.push({ id: d.id, ...d.data() }));
          if (liveCerts.length > 0) {
            currentPortfolioData.certifications = liveCerts;
          }
        }
      } catch (errCerts) {
        console.warn("Notice: Certificates collection fallback to document data.", errCerts);
      }

      // 3. Fetch customSections collection
      try {
        const customSnap = await getDocs(collection(db, 'customSections'));
        if (!customSnap.empty) {
          const liveSections = [];
          customSnap.forEach(d => liveSections.push({ id: d.id, ...d.data() }));
          if (liveSections.length > 0) {
            currentPortfolioData.customSections = liveSections;
          }
        }
      } catch (errSections) {
        console.warn("Notice: Custom sections collection fallback.", errSections);
      }

      localStorage.setItem(CACHE_KEY, JSON.stringify(currentPortfolioData));
      renderAllData(currentPortfolioData);
    } catch (error) {
      console.warn("Firestore fetch notice: using fallback data.", error);
    }
  }
}

/* --------------------------------------------------------------------------
   Helper Utilities
   -------------------------------------------------------------------------- */
function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i data-lucide="${type === 'success' ? 'check-circle' : 'alert-circle'}" style="width: 18px; height: 18px;"></i>
    <span>${escapeHTML(message)}</span>
  `;

  container.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(16px)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

/* --------------------------------------------------------------------------
   Initialization
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  setupThemeSystem();
  setupScrollProgressAndNav();
  setupCertificateViewerEvents();
  setupInteractions();
  loadPortfolioData();

  if (currentPortfolioData.profile?.typingRoles) {
    setupTypingEffect(currentPortfolioData.profile.typingRoles);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
});
