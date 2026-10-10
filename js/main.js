/**
 * Main Application Script for Aakash Patil's Portfolio
 * Features:
 * - 3-mode Theme System (Light, Dark, System) with live system change listeners
 * - Firestore data retrieval with offline cache & default data fallback
 * - Hero typing effect & responsive navigation
 * - Project & Achievement category filtering
 * - Form validation with feedback & copy-to-clipboard
 * - IntersectionObserver scroll animations
 */

import { db, doc, getDoc, isConfigured } from './firebase-config.js';

// Global state
let currentPortfolioData = window.DEFAULT_PORTFOLIO_DATA || {};
let activeProjectFilter = 'all';
let activeAchievementFilter = 'all';
let achievementsVisibleCount = 6;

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
    // System mode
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
    if (item.dataset.mode === mode) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function setupThemeSystem() {
  const currentMode = getSavedThemeMode();
  applyTheme(currentMode);

  // Live update if in system mode and user switches OS theme
  systemMediaMatch.addEventListener('change', () => {
    if (getSavedThemeMode() === 'system') {
      applyTheme('system');
    }
  });

  // Toggle Dropdown menu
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
        showToast(`Theme switched to ${selectedMode.charAt(0).toUpperCase() + selectedMode.slice(1)}`);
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
    const progress = (scrollTop / scrollHeight) * 100;
    
    if (scrollProgress) {
      scrollProgress.style.width = `${progress}%`;
    }

    if (backToTopBtn) {
      if (scrollTop > 350) {
        backToTopBtn.classList.add('visible');
      } else {
        backToTopBtn.classList.remove('visible');
      }
    }

    // Active Section Link Highlight
    let currentSectionId = '';
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 120;
      const sectionHeight = section.offsetHeight;
      if (scrollTop >= sectionTop && scrollTop < sectionTop + sectionHeight) {
        currentSectionId = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentSectionId}`) {
        link.classList.add('active');
      }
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
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
      });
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
    const currentWord = words[wordIndex];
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
   4. Render Portfolio Content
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
  if (avatarImg && profile.avatarUrl) avatarImg.src = profile.avatarUrl;

  // Social Links
  const socials = document.getElementById('hero-socials');
  if (socials && (profile.github || profile.linkedin || profile.email)) {
    socials.innerHTML = `
      ${profile.github ? `<a href="${escapeHTML(profile.github)}" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="GitHub"><i data-lucide="github"></i></a>` : ''}
      ${profile.linkedin ? `<a href="${escapeHTML(profile.linkedin)}" target="_blank" rel="noopener noreferrer" class="social-icon-btn" aria-label="LinkedIn"><i data-lucide="linkedin"></i></a>` : ''}
      ${profile.email ? `<a href="mailto:${escapeHTML(profile.email)}" class="social-icon-btn" aria-label="Email"><i data-lucide="mail"></i></a>` : ''}
    `;
  }
}

function renderAbout(about) {
  if (!about) return;
  const summaryEl = document.getElementById('about-summary');
  if (summaryEl && about.summary) summaryEl.textContent = about.summary;

  const factsContainer = document.getElementById('quick-facts-container');
  if (factsContainer && about.quickFacts && about.quickFacts.length) {
    factsContainer.innerHTML = about.quickFacts.map(fact => `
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

  container.innerHTML = skills.map(group => `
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

function renderProjects(projects, filter = 'all') {
  const container = document.getElementById('projects-grid');
  if (!container || !projects) return;

  const filtered = filter === 'all' 
    ? projects 
    : projects.filter(p => p.category && p.category.toLowerCase() === filter.toLowerCase());

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">No projects found under this category.</div>`;
    return;
  }

  // Sort: featured items first
  const sorted = [...filtered].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  container.innerHTML = sorted.map(proj => {
    const hasGithub = proj.githubUrl && proj.githubUrl !== '#' && proj.githubUrl.trim() !== '';
    const hasLive = proj.liveUrl && proj.liveUrl !== '#' && proj.liveUrl.trim() !== '';

    return `
      <div class="project-card ${proj.featured ? 'featured' : ''} reveal-on-scroll">
        <div>
          <div class="project-header">
            <span class="project-category">${escapeHTML(proj.category || 'Tech')}</span>
            ${proj.featured ? `
              <span class="project-featured-badge">
                <i data-lucide="sparkles" style="width: 14px; height: 14px;"></i> Featured Project
              </span>
            ` : ''}
          </div>
          <h3 class="project-title">${escapeHTML(proj.title)}</h3>
          <p class="project-description">${escapeHTML(proj.description)}</p>
          <div class="project-tags">
            ${(proj.tech || []).map(t => `<span class="project-tag">${escapeHTML(t)}</span>`).join('')}
          </div>
        </div>
        <div class="project-links">
          ${hasGithub ? `
            <a href="${escapeHTML(proj.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
              <i data-lucide="github" style="width: 16px; height: 16px;"></i> Source Code
            </a>
          ` : ''}
          ${hasLive ? `
            <a href="${escapeHTML(proj.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
              <i data-lucide="external-link" style="width: 16px; height: 16px;"></i> Live Demo
            </a>
          ` : ''}
        </div>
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

  const filtered = filter === 'all'
    ? achievements
    : achievements.filter(a => a.category && a.category.toLowerCase() === filter.toLowerCase());

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">No achievements found in this category yet.</div>`;
    if (paginationWrap) paginationWrap.style.display = 'none';
    return;
  }

  const itemsToShow = filtered.slice(0, limit);

  container.innerHTML = itemsToShow.map(item => `
    <div class="achievement-card reveal-on-scroll">
      <div class="achievement-top">
        <span class="achievement-category">${escapeHTML(item.category || 'General')}</span>
        <span class="achievement-date">${escapeHTML(item.date || '')}</span>
      </div>
      ${item.imageUrl ? `<img src="${escapeHTML(item.imageUrl)}" alt="${escapeHTML(item.title)}" class="achievement-img" loading="lazy">` : ''}
      <h3 class="achievement-title">${escapeHTML(item.title)}</h3>
      <p class="achievement-desc">${escapeHTML(item.description)}</p>
      ${item.link && item.link !== '#' ? `
        <a href="${escapeHTML(item.link)}" target="_blank" rel="noopener noreferrer" class="achievement-link">
          View Details <i data-lucide="external-link" style="width: 14px; height: 14px;"></i>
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

function renderCertifications(certifications) {
  const container = document.getElementById('certifications-container');
  if (!container || !certifications || !certifications.length) return;

  container.innerHTML = certifications.map(cert => `
    <div class="cert-card">
      <div class="cert-icon"><i data-lucide="${escapeHTML(cert.icon || 'award')}"></i></div>
      <div class="cert-info">
        <h4>${escapeHTML(cert.title)}</h4>
        <p>${escapeHTML(cert.issuer || 'Professional Accreditation')}</p>
      </div>
    </div>
  `).join('');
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
  renderProfile(data.profile);
  renderAbout(data.about);
  renderSkills(data.skills);
  renderProjects(data.projects, activeProjectFilter);
  renderExperience(data.experience);
  renderAchievements(data.achievements, activeAchievementFilter, achievementsVisibleCount);
  renderEducation(data.education);
  renderCertifications(data.certifications);
  renderContact(data.contact);

  // Initialize all freshly injected icons
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Trigger intersection observer refresh
  setupScrollAnimations();
}

/* --------------------------------------------------------------------------
   5. Interactive Controls & Forms
   -------------------------------------------------------------------------- */
function setupInteractions() {
  // Project Filter Buttons
  const pFilterBtns = document.querySelectorAll('#projects-filter-bar .filter-btn');
  pFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      pFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeProjectFilter = btn.dataset.filter;
      renderProjects(currentPortfolioData.projects, activeProjectFilter);
      if (window.lucide) window.lucide.createIcons();
    });
  });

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

  // Achievements Show More
  const loadMoreBtn = document.getElementById('load-more-achievements-btn');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      achievementsVisibleCount += 6;
      renderAchievements(currentPortfolioData.achievements, activeAchievementFilter, achievementsVisibleCount);
      if (window.lucide) window.lucide.createIcons();
    });
  }

  // Copy Email Button
  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const email = currentPortfolioData.contact?.email || 'patilaakash0081@gmail.com';
      navigator.clipboard.writeText(email).then(() => {
        showToast('Email copied to clipboard!');
      }).catch(() => {
        showToast('Failed to copy email', 'error');
      });
    });
  }

  // Contact Form Validation & Submission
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
      if (msgInput.value.trim().length < 10) {
        document.getElementById('fg-message').classList.add('has-error');
        isValid = false;
      } else {
        document.getElementById('fg-message').classList.remove('has-error');
      }

      if (isValid) {
        /* 
           TODO: Replace with your actual Formspree or EmailJS endpoint:
           Example:
           fetch("https://formspree.io/f/YOUR_FORM_ID", {
             method: "POST",
             headers: { "Content-Type": "application/json" },
             body: JSON.stringify({ name: nameInput.value, email: emailInput.value, message: msgInput.value })
           })
        */
        const submitBtn = document.getElementById('form-submit-btn');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Sending...</span>`;

        setTimeout(() => {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
          contactForm.reset();
          showToast('Thank you! Your message has been sent successfully.');
        }, 800);
      }
    });
  }

  // Copyright Year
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
   7. Data Fetching (Firestore with fallback & caching)
   -------------------------------------------------------------------------- */
async function loadPortfolioData() {
  const CACHE_KEY = 'cached-portfolio-content';

  // Check local cache first for instant render
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      currentPortfolioData = JSON.parse(cached);
      renderAllData(currentPortfolioData);
    } catch (e) {
      console.warn("Invalid cached data format", e);
    }
  } else {
    // Initial render with fallback data
    renderAllData(currentPortfolioData);
  }

  // If Firebase is configured and online, fetch latest updates
  if (isConfigured && db) {
    try {
      const docRef = doc(db, 'portfolio', 'content');
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const liveData = docSnap.data();
        currentPortfolioData = { ...currentPortfolioData, ...liveData };
        localStorage.setItem(CACHE_KEY, JSON.stringify(currentPortfolioData));
        renderAllData(currentPortfolioData);
      }
    } catch (error) {
      console.warn("Firestore fetch notice: Falling back to local/cached data.", error);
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
  }, 3500);
}

/* --------------------------------------------------------------------------
   Initialization Entrypoint
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  setupThemeSystem();
  setupScrollProgressAndNav();
  setupInteractions();
  loadPortfolioData();

  if (currentPortfolioData.profile?.typingRoles) {
    setupTypingEffect(currentPortfolioData.profile.typingRoles);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
});
