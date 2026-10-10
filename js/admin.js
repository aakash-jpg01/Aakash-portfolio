/**
 * Admin Dashboard Script for Aakash Patil's Portfolio
 * Handles authentication, authorization, CRUD operations, live preview,
 * theme sync, and data exports.
 */

import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  doc, 
  getDoc, 
  setDoc,
  isConfigured,
  OWNER_EMAIL 
} from './firebase-config.js';

import { showToast } from './main.js';

// Application state
let currentData = JSON.parse(JSON.stringify(window.DEFAULT_PORTFOLIO_DATA || {}));
let pendingDeleteAction = null;

/* --------------------------------------------------------------------------
   1. Theme Management (Matching public site)
   -------------------------------------------------------------------------- */
const THEME_STORAGE_KEY = 'portfolio-theme-mode';
const systemMediaMatch = window.matchMedia('(prefers-color-scheme: dark)');

function applyAdminTheme(mode) {
  let effective = 'light';
  if (mode === 'dark') effective = 'dark';
  else if (mode === 'light') effective = 'light';
  else effective = systemMediaMatch.matches ? 'dark' : 'light';

  document.documentElement.setAttribute('data-theme', effective);

  const indicator = document.getElementById('theme-icon-indicator');
  if (indicator) {
    if (mode === 'dark') indicator.setAttribute('data-lucide', 'moon');
    else if (mode === 'light') indicator.setAttribute('data-lucide', 'sun');
    else indicator.setAttribute('data-lucide', 'monitor');
  }

  const items = document.querySelectorAll('.theme-dropdown-item');
  items.forEach(item => {
    item.classList.toggle('active', item.dataset.mode === mode);
  });

  if (window.lucide) window.lucide.createIcons();
}

function initAdminTheme() {
  const mode = localStorage.getItem(THEME_STORAGE_KEY) || 'system';
  applyAdminTheme(mode);

  systemMediaMatch.addEventListener('change', () => {
    if ((localStorage.getItem(THEME_STORAGE_KEY) || 'system') === 'system') {
      applyAdminTheme('system');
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
        const selected = item.dataset.mode;
        localStorage.setItem(THEME_STORAGE_KEY, selected);
        applyAdminTheme(selected);
        dropdown.classList.remove('show');
      });
    });
  }
}

/* --------------------------------------------------------------------------
   2. Authentication & Role Enforcement
   -------------------------------------------------------------------------- */
function initAuthentication() {
  const authGate = document.getElementById('auth-gate');
  const accessDeniedGate = document.getElementById('access-denied-gate');
  const adminWorkspace = document.getElementById('admin-workspace');
  const btnLoginHeader = document.getElementById('btn-login-header');
  const btnLoginGate = document.getElementById('btn-login-gate');
  const btnLogout = document.getElementById('btn-logout');
  const btnDeniedSignout = document.getElementById('btn-denied-signout');
  const userProfileBadge = document.getElementById('user-profile-badge');
  const userDisplayEmail = document.getElementById('user-display-email');
  const deniedUserText = document.getElementById('denied-user-text');

  // Trigger Google Login
  async function handleLogin() {
    if (!isConfigured) {
      // Local development / demo fallback mode
      alert(`Firebase configuration is currently using placeholder credentials in 'js/firebase-config.js'.\n\nFor testing before setting up your Firebase project, we are opening the Admin interface in Local Preview Mode for: ${OWNER_EMAIL}`);
      renderWorkspaceAsOwner(OWNER_EMAIL);
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
      showToast(`Login failed: ${error.message}`, 'error');
    }
  }

  // Trigger Signout
  async function handleLogout() {
    if (isConfigured && auth) {
      await signOut(auth);
    }
    showToast('Signed out successfully');
    location.reload();
  }

  if (btnLoginHeader) btnLoginHeader.addEventListener('click', handleLogin);
  if (btnLoginGate) btnLoginGate.addEventListener('click', handleLogin);
  if (btnLogout) btnLogout.addEventListener('click', handleLogout);
  if (btnDeniedSignout) btnDeniedSignout.addEventListener('click', handleLogout);

  if (isConfigured && auth) {
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        // Not signed in
        authGate.style.display = 'block';
        accessDeniedGate.style.display = 'none';
        adminWorkspace.style.display = 'none';
        btnLoginHeader.style.display = 'inline-flex';
        userProfileBadge.style.display = 'none';
      } else {
        // Signed in: verify email strictly
        const userEmail = (user.email || '').toLowerCase().trim();
        const targetOwner = OWNER_EMAIL.toLowerCase().trim();

        if (userEmail === targetOwner) {
          // Authorized owner!
          renderWorkspaceAsOwner(user.email);
        } else {
          // Unauthorized visitor with Google account
          authGate.style.display = 'none';
          adminWorkspace.style.display = 'none';
          accessDeniedGate.style.display = 'block';
          btnLoginHeader.style.display = 'none';
          userProfileBadge.style.display = 'inline-flex';
          userDisplayEmail.textContent = user.email;
          deniedUserText.textContent = `You are currently authenticated as ${user.email}. Only ${OWNER_EMAIL} has administrative permissions.`;
          showToast('Access denied: Unauthorized account', 'error');
        }
      }
    });
  } else {
    // If not yet configured, show note on auth gate
    const gateErrMsg = document.getElementById('gate-error-message');
    if (gateErrMsg) {
      gateErrMsg.style.display = 'block';
      gateErrMsg.innerHTML = `<small>Notice: Running in local setup mode. Click below to inspect admin features locally or configure Firebase in <code>js/firebase-config.js</code>.</small>`;
    }
  }

  function renderWorkspaceAsOwner(email) {
    authGate.style.display = 'none';
    accessDeniedGate.style.display = 'none';
    adminWorkspace.style.display = 'grid';
    btnLoginHeader.style.display = 'none';
    userProfileBadge.style.display = 'inline-flex';
    userDisplayEmail.textContent = email;
    loadAllAdminData();
    showToast(`Signed in as ${email}`);
  }
}

/* --------------------------------------------------------------------------
   3. Navigation & Section Tabs
   -------------------------------------------------------------------------- */
function initSidebarTabs() {
  const tabs = document.querySelectorAll('.admin-nav-item[data-target]');
  const panels = document.querySelectorAll('.admin-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPanel = document.getElementById(tab.dataset.target);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
    });
  });
}

/* --------------------------------------------------------------------------
   4. Data Operations (Firestore Sync & Fallbacks)
   -------------------------------------------------------------------------- */
async function loadAllAdminData() {
  const CACHE_KEY = 'cached-portfolio-content';

  // Read cache first
  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      currentData = JSON.parse(cached);
    } catch (e) {
      currentData = window.DEFAULT_PORTFOLIO_DATA;
    }
  }

  // Read remote doc if Firebase connected
  if (isConfigured && db) {
    try {
      const docRef = doc(db, 'portfolio', 'content');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        currentData = { ...window.DEFAULT_PORTFOLIO_DATA, ...docSnap.data() };
        localStorage.setItem(CACHE_KEY, JSON.stringify(currentData));
      }
    } catch (err) {
      console.warn("Could not fetch remote content, using local state", err);
    }
  }

  populateAllEditors();
}

async function saveCurrentDataToDatabase() {
  const CACHE_KEY = 'cached-portfolio-content';
  localStorage.setItem(CACHE_KEY, JSON.stringify(currentData));

  if (isConfigured && db) {
    try {
      const docRef = doc(db, 'portfolio', 'content');
      await setDoc(docRef, currentData, { merge: true });
      showToast('Changes saved to Cloud Firestore!');
    } catch (err) {
      console.error("Save failed:", err);
      showToast(`Error saving to Firestore: ${err.message}`, 'error');
    }
  } else {
    showToast('Saved locally (configure Firebase to sync to cloud)!');
  }
}

function populateAllEditors() {
  populateAchievementsList();
  populateProfileForm();
  populateAboutForm();
  populateSkillsEditor();
  populateProjectsEditor();
  populateExperienceEditor();
  populateEducationEditor();
  populateCertificationsEditor();
  populateContactForm();

  if (window.lucide) window.lucide.createIcons();
}

/* --------------------------------------------------------------------------
   5. Achievements Editor (Smooth CRUD & Live Preview)
   -------------------------------------------------------------------------- */
function initAchievementsEditor() {
  const formCard = document.getElementById('achievement-form-card');
  const form = document.getElementById('achievement-form');
  const btnShowAdd = document.getElementById('btn-show-add-achievement');
  const btnCancel = document.getElementById('btn-cancel-achievement');
  const formTitle = document.getElementById('achievement-form-title');
  const editIdInput = document.getElementById('achievement-edit-id');

  // Input elements for live preview
  const titleInput = document.getElementById('ach-title');
  const categorySelect = document.getElementById('ach-category');
  const dateInput = document.getElementById('ach-date');
  const linkInput = document.getElementById('ach-link');
  const imageInput = document.getElementById('ach-image');
  const descInput = document.getElementById('ach-description');

  // Live preview targets
  const prevTitle = document.getElementById('preview-title');
  const prevCategory = document.getElementById('preview-category');
  const prevDate = document.getElementById('preview-date');
  const prevDesc = document.getElementById('preview-desc');

  function updateLivePreview() {
    prevTitle.textContent = titleInput.value.trim() || 'Achievement Title Preview';
    prevCategory.textContent = categorySelect.value || 'Certification';
    prevDate.textContent = dateInput.value.trim() || '2024';
    prevDesc.textContent = descInput.value.trim() || 'Achievement description will appear here as you type.';
  }

  [titleInput, categorySelect, dateInput, descInput].forEach(el => {
    el.addEventListener('input', updateLivePreview);
  });

  btnShowAdd.addEventListener('click', () => {
    form.reset();
    editIdInput.value = '';
    formTitle.textContent = 'Add New Achievement';
    updateLivePreview();
    formCard.style.display = 'block';
    formCard.scrollIntoView({ behavior: 'smooth' });
  });

  btnCancel.addEventListener('click', () => {
    form.reset();
    formCard.style.display = 'none';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = titleInput.value.trim();
    const category = categorySelect.value;
    const date = dateInput.value.trim();
    const link = linkInput.value.trim();
    const imageUrl = imageInput.value.trim();
    const description = descInput.value.trim();
    const editId = editIdInput.value;

    if (!title || !description || !date) {
      showToast('Please fill out all required fields', 'error');
      return;
    }

    if (!currentData.achievements) currentData.achievements = [];

    if (editId) {
      // Update existing
      const index = currentData.achievements.findIndex(a => a.id === editId);
      if (index !== -1) {
        currentData.achievements[index] = {
          ...currentData.achievements[index],
          title,
          category,
          date,
          link,
          imageUrl,
          description
        };
      }
    } else {
      // Create new
      const newAch = {
        id: 'ach-' + Date.now(),
        title,
        category,
        date,
        link,
        imageUrl,
        description
      };
      // Prepend so newest is at the top
      currentData.achievements.unshift(newAch);
    }

    await saveCurrentDataToDatabase();
    populateAchievementsList();
    form.reset();
    formCard.style.display = 'none';
  });
}

function populateAchievementsList() {
  const container = document.getElementById('admin-achievements-list');
  if (!container) return;

  const achievements = currentData.achievements || [];

  if (achievements.length === 0) {
    container.innerHTML = `<div class="empty-state">No achievements recorded yet. Click "Add New Achievement" to create one.</div>`;
    return;
  }

  container.innerHTML = achievements.map(ach => `
    <div class="item-list-row">
      <div>
        <strong style="display: block; font-size: 1.05rem;">${escapeHTML(ach.title)}</strong>
        <div style="font-size: 0.825rem; color: var(--text-muted); margin-top: 0.2rem;">
          <span class="badge" style="background: var(--badge-bg); color: var(--badge-text); padding: 0.15rem 0.5rem; border-radius: var(--radius-full);">${escapeHTML(ach.category)}</span>
          &bull; ${escapeHTML(ach.date)}
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <button class="btn btn-outline btn-sm btn-edit-ach" data-id="${ach.id}">
          <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i> Edit
        </button>
        <button class="btn btn-danger btn-sm btn-del-ach" data-id="${ach.id}">
          <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i> Delete
        </button>
      </div>
    </div>
  `).join('');

  if (window.lucide) window.lucide.createIcons();

  // Wire Edit buttons
  container.querySelectorAll('.btn-edit-ach').forEach(btn => {
    btn.addEventListener('click', () => {
      const ach = achievements.find(a => a.id === btn.dataset.id);
      if (!ach) return;

      document.getElementById('achievement-form-card').style.display = 'block';
      document.getElementById('achievement-form-title').textContent = 'Edit Achievement';
      document.getElementById('achievement-edit-id').value = ach.id;
      document.getElementById('ach-title').value = ach.title;
      document.getElementById('ach-category').value = ach.category || 'Certification';
      document.getElementById('ach-date').value = ach.date;
      document.getElementById('ach-link').value = ach.link || '';
      document.getElementById('ach-image').value = ach.imageUrl || '';
      document.getElementById('ach-description').value = ach.description;

      // Update live preview
      document.getElementById('preview-title').textContent = ach.title;
      document.getElementById('preview-category').textContent = ach.category;
      document.getElementById('preview-date').textContent = ach.date;
      document.getElementById('preview-desc').textContent = ach.description;

      document.getElementById('achievement-form-card').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Wire Delete buttons with modal confirmation
  container.querySelectorAll('.btn-del-ach').forEach(btn => {
    btn.addEventListener('click', () => {
      const ach = achievements.find(a => a.id === btn.dataset.id);
      if (!ach) return;

      promptDelete(`Are you sure you want to delete the achievement: "${ach.title}"?`, async () => {
        currentData.achievements = currentData.achievements.filter(a => a.id !== ach.id);
        await saveCurrentDataToDatabase();
        populateAchievementsList();
      });
    });
  });
}

/* --------------------------------------------------------------------------
   6. Other Editors (Profile, About, Skills, Projects, Experience, Edu, Certs)
   -------------------------------------------------------------------------- */
function populateProfileForm() {
  const p = currentData.profile || {};
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };

  setVal('prof-name', p.name);
  setVal('prof-full-name', p.fullName);
  setVal('prof-role-bio', p.roleBio);
  setVal('prof-typing-roles', (p.typingRoles || []).join(', '));
  setVal('prof-email', p.email);
  setVal('prof-phone', p.phone);
  setVal('prof-linkedin', p.linkedin);
  setVal('prof-github', p.github);
  setVal('prof-resume', p.resumeUrl);
  setVal('prof-avatar', p.avatarUrl);
}

function initProfileEditor() {
  const form = document.getElementById('form-edit-profile');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentData.profile) currentData.profile = {};

    currentData.profile.name = document.getElementById('prof-name').value.trim();
    currentData.profile.fullName = document.getElementById('prof-full-name').value.trim();
    currentData.profile.roleBio = document.getElementById('prof-role-bio').value.trim();
    currentData.profile.typingRoles = document.getElementById('prof-typing-roles').value
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    currentData.profile.email = document.getElementById('prof-email').value.trim();
    currentData.profile.phone = document.getElementById('prof-phone').value.trim();
    currentData.profile.linkedin = document.getElementById('prof-linkedin').value.trim();
    currentData.profile.github = document.getElementById('prof-github').value.trim();
    currentData.profile.resumeUrl = document.getElementById('prof-resume').value.trim();
    currentData.profile.avatarUrl = document.getElementById('prof-avatar').value.trim();

    await saveCurrentDataToDatabase();
  });
}

function populateAboutForm() {
  const aboutInput = document.getElementById('about-summary-input');
  if (aboutInput && currentData.about) {
    aboutInput.value = currentData.about.summary || '';
  }
}

function initAboutEditor() {
  const form = document.getElementById('form-edit-about');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentData.about) currentData.about = {};
    currentData.about.summary = document.getElementById('about-summary-input').value.trim();
    await saveCurrentDataToDatabase();
  });
}

function populateSkillsEditor() {
  const container = document.getElementById('admin-skills-list');
  if (!container) return;

  const skills = currentData.skills || [];
  container.innerHTML = skills.map((group, gIdx) => `
    <div style="background: var(--bg-alt); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle); margin-bottom: 1rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
        <input type="text" class="form-control skill-group-title" value="${escapeHTML(group.category)}" style="font-weight: 700; width: 60%;" data-idx="${gIdx}">
        <button type="button" class="btn btn-outline btn-sm btn-del-skill-group" data-idx="${gIdx}" style="color: var(--danger);">
          <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i> Remove Group
        </button>
      </div>
      <label style="font-size: 0.8rem; color: var(--text-muted); display: block; margin-bottom: 0.35rem;">Items (comma-separated):</label>
      <input type="text" class="form-control skill-group-items" value="${escapeHTML((group.items || []).join(', '))}" data-idx="${gIdx}">
    </div>
  `).join('');

  if (window.lucide) window.lucide.createIcons();

  container.querySelectorAll('.btn-del-skill-group').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx, 10);
      currentData.skills.splice(idx, 1);
      populateSkillsEditor();
    });
  });
}

function initSkillsEditor() {
  const btnAdd = document.getElementById('btn-add-skill-group');
  const btnSave = document.getElementById('btn-save-skills');

  if (btnAdd) {
    btnAdd.addEventListener('click', () => {
      if (!currentData.skills) currentData.skills = [];
      currentData.skills.push({
        category: "New Skill Category",
        icon: "code",
        items: ["Sample Skill 1", "Sample Skill 2"]
      });
      populateSkillsEditor();
    });
  }

  if (btnSave) {
    btnSave.addEventListener('click', async () => {
      const groupTitles = document.querySelectorAll('.skill-group-title');
      const groupItems = document.querySelectorAll('.skill-group-items');

      currentData.skills = Array.from(groupTitles).map((tInput, idx) => ({
        category: tInput.value.trim(),
        icon: (currentData.skills[idx] && currentData.skills[idx].icon) || "code",
        items: groupItems[idx].value.split(',').map(s => s.trim()).filter(Boolean)
      }));

      await saveCurrentDataToDatabase();
    });
  }
}

function populateProjectsEditor() {
  const container = document.getElementById('admin-projects-list');
  if (!container) return;

  const projects = currentData.projects || [];
  container.innerHTML = projects.map(p => `
    <div class="item-list-row">
      <div>
        <strong style="font-size: 1.05rem;">${escapeHTML(p.title)}</strong>
        ${p.featured ? `<span class="badge" style="background: var(--badge-bg); color: var(--badge-text); margin-left: 0.5rem; font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius: 4px;">Featured</span>` : ''}
        <div style="font-size: 0.825rem; color: var(--text-muted); margin-top: 0.2rem;">
          Category: ${escapeHTML(p.category)} &bull; Tech: ${(p.tech || []).join(', ')}
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <button class="btn btn-outline btn-sm btn-edit-proj" data-id="${p.id}">Edit</button>
        <button class="btn btn-danger btn-sm btn-del-proj" data-id="${p.id}">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.btn-del-proj').forEach(btn => {
    btn.addEventListener('click', () => {
      const proj = projects.find(p => p.id === btn.dataset.id);
      if (!proj) return;
      promptDelete(`Delete project "${proj.title}"?`, async () => {
        currentData.projects = currentData.projects.filter(p => p.id !== proj.id);
        await saveCurrentDataToDatabase();
        populateProjectsEditor();
      });
    });
  });

  container.querySelectorAll('.btn-edit-proj').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = projects.find(proj => proj.id === btn.dataset.id);
      if (!p) return;
      const newTitle = prompt("Update Project Title:", p.title);
      if (newTitle !== null && newTitle.trim()) {
        p.title = newTitle.trim();
        const newDesc = prompt("Update Project Description:", p.description);
        if (newDesc !== null) p.description = newDesc.trim();
        saveCurrentDataToDatabase().then(() => populateProjectsEditor());
      }
    });
  });
}

function initProjectsEditor() {
  const btnAdd = document.getElementById('btn-add-project');
  if (btnAdd) {
    btnAdd.addEventListener('click', async () => {
      const title = prompt("Enter Project Title:");
      if (!title || !title.trim()) return;
      const desc = prompt("Enter Project Description:") || "";
      const cat = prompt("Enter Category (Web / AI / IoT):", "Web") || "Web";
      const tech = (prompt("Enter technologies (comma separated):", "HTML, CSS, JavaScript") || "").split(',').map(s => s.trim()).filter(Boolean);

      if (!currentData.projects) currentData.projects = [];
      currentData.projects.push({
        id: 'proj-' + Date.now(),
        title: title.trim(),
        category: cat.trim(),
        featured: false,
        description: desc.trim(),
        tech,
        githubUrl: "#",
        liveUrl: "#"
      });

      await saveCurrentDataToDatabase();
      populateProjectsEditor();
    });
  }
}

function populateExperienceEditor() {
  const container = document.getElementById('admin-experience-list');
  if (!container) return;

  const exps = currentData.experience || [];
  container.innerHTML = exps.map(exp => `
    <div class="item-list-row">
      <div>
        <strong style="font-size: 1.05rem;">${escapeHTML(exp.role)}</strong>
        <div style="font-size: 0.85rem; color: var(--text-muted);">${escapeHTML(exp.organization)} &bull; ${escapeHTML(exp.duration)}</div>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <button class="btn btn-danger btn-sm btn-del-exp" data-id="${exp.id}">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.btn-del-exp').forEach(btn => {
    btn.addEventListener('click', () => {
      promptDelete("Delete this experience role?", async () => {
        currentData.experience = currentData.experience.filter(e => e.id !== btn.dataset.id);
        await saveCurrentDataToDatabase();
        populateExperienceEditor();
      });
    });
  });
}

function initExperienceEditor() {
  const btnAdd = document.getElementById('btn-add-experience');
  if (btnAdd) {
    btnAdd.addEventListener('click', async () => {
      const role = prompt("Enter Role Title (e.g. Intern):");
      if (!role) return;
      const org = prompt("Enter Organization / Program:") || "";
      const duration = prompt("Enter Duration (e.g. 4 weeks):") || "";
      const highlight = prompt("Enter primary highlight:") || "";

      if (!currentData.experience) currentData.experience = [];
      currentData.experience.push({
        id: 'exp-' + Date.now(),
        role: role.trim(),
        organization: org.trim(),
        duration: duration.trim(),
        highlights: [highlight.trim()].filter(Boolean)
      });

      await saveCurrentDataToDatabase();
      populateExperienceEditor();
    });
  }
}

function populateEducationEditor() {
  const container = document.getElementById('admin-education-list');
  if (!container) return;

  const edus = currentData.education || [];
  container.innerHTML = edus.map(edu => `
    <div class="item-list-row">
      <div>
        <strong>${escapeHTML(edu.degree)}</strong>
        <div style="font-size: 0.85rem; color: var(--text-muted);">${escapeHTML(edu.institution)} &bull; ${escapeHTML(edu.duration)} &bull; ${escapeHTML(edu.grade)}</div>
      </div>
      <button class="btn btn-danger btn-sm btn-del-edu" data-id="${edu.id}">Delete</button>
    </div>
  `).join('');

  container.querySelectorAll('.btn-del-edu').forEach(btn => {
    btn.addEventListener('click', () => {
      promptDelete("Delete this education qualification?", async () => {
        currentData.education = currentData.education.filter(e => e.id !== btn.dataset.id);
        await saveCurrentDataToDatabase();
        populateEducationEditor();
      });
    });
  });
}

function initEducationEditor() {
  const btnAdd = document.getElementById('btn-add-education');
  if (btnAdd) {
    btnAdd.addEventListener('click', async () => {
      const degree = prompt("Enter Degree / Certificate:");
      if (!degree) return;
      const inst = prompt("Enter Institute:") || "";
      const duration = prompt("Enter Duration (e.g. 2023 - 2027):") || "";
      const grade = prompt("Enter Grade / Score:") || "";

      if (!currentData.education) currentData.education = [];
      currentData.education.push({
        id: 'edu-' + Date.now(),
        degree: degree.trim(),
        institution: inst.trim(),
        duration: duration.trim(),
        grade: grade.trim()
      });

      await saveCurrentDataToDatabase();
      populateEducationEditor();
    });
  }
}

function populateCertificationsEditor() {
  const container = document.getElementById('admin-certifications-list');
  if (!container) return;

  const certs = currentData.certifications || [];
  container.innerHTML = certs.map((c, idx) => `
    <div class="item-list-row">
      <div>
        <strong>${escapeHTML(c.title)}</strong>
        <div style="font-size: 0.85rem; color: var(--text-muted);">${escapeHTML(c.issuer)}</div>
      </div>
      <button class="btn btn-danger btn-sm btn-del-cert" data-idx="${idx}">Delete</button>
    </div>
  `).join('');

  container.querySelectorAll('.btn-del-cert').forEach(btn => {
    btn.addEventListener('click', () => {
      promptDelete("Delete this certification?", async () => {
        currentData.certifications.splice(parseInt(btn.dataset.idx, 10), 1);
        await saveCurrentDataToDatabase();
        populateCertificationsEditor();
      });
    });
  });
}

function initCertificationsEditor() {
  const btnAdd = document.getElementById('btn-add-cert');
  if (btnAdd) {
    btnAdd.addEventListener('click', async () => {
      const title = prompt("Enter Certification Title:");
      if (!title) return;
      const issuer = prompt("Enter Issuer (e.g. Microsoft):") || "";

      if (!currentData.certifications) currentData.certifications = [];
      currentData.certifications.push({
        title: title.trim(),
        issuer: issuer.trim(),
        icon: "award"
      });

      await saveCurrentDataToDatabase();
      populateCertificationsEditor();
    });
  }
}

function populateContactForm() {
  const c = currentData.contact || {};
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  setVal('contact-avail-input', c.availabilityMessage);
  setVal('contact-email-input', c.email);
  setVal('contact-phone-input', c.phone);
  setVal('contact-loc-input', c.location);
}

function initContactEditor() {
  const form = document.getElementById('form-edit-contact');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentData.contact) currentData.contact = {};
    currentData.contact.availabilityMessage = document.getElementById('contact-avail-input').value.trim();
    currentData.contact.email = document.getElementById('contact-email-input').value.trim();
    currentData.contact.phone = document.getElementById('contact-phone-input').value.trim();
    currentData.contact.location = document.getElementById('contact-loc-input').value.trim();

    await saveCurrentDataToDatabase();
  });
}

/* --------------------------------------------------------------------------
   7. Backup Export & Reset Tools
   -------------------------------------------------------------------------- */
function initDataTools() {
  const btnExport = document.getElementById('btn-export-json');
  const btnReset = document.getElementById('btn-reset-defaults');

  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast('Exported JSON backup!');
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      promptDelete("Are you completely sure you want to RESET ALL sections to their default values? All edits will be replaced.", async () => {
        currentData = JSON.parse(JSON.stringify(window.DEFAULT_PORTFOLIO_DATA));
        await saveCurrentDataToDatabase();
        populateAllEditors();
        showToast('Reset all sections to initial defaults!');
      });
    });
  }
}

/* --------------------------------------------------------------------------
   8. Modal Confirmation Helper
   -------------------------------------------------------------------------- */
function promptDelete(message, onConfirm) {
  const modal = document.getElementById('delete-confirm-modal');
  const msgEl = document.getElementById('delete-modal-msg');
  const btnConfirm = document.getElementById('btn-delete-confirm');
  const btnCancel = document.getElementById('btn-delete-cancel');

  if (!modal) {
    if (confirm(message)) onConfirm();
    return;
  }

  msgEl.textContent = message;
  modal.classList.add('open');

  pendingDeleteAction = () => {
    modal.classList.remove('open');
    onConfirm();
  };

  btnConfirm.onclick = () => {
    if (pendingDeleteAction) pendingDeleteAction();
  };

  btnCancel.onclick = () => {
    modal.classList.remove('open');
    pendingDeleteAction = null;
  };
}

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* --------------------------------------------------------------------------
   Initialization
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  initAdminTheme();
  initAuthentication();
  initSidebarTabs();
  initAchievementsEditor();
  initProfileEditor();
  initAboutEditor();
  initSkillsEditor();
  initProjectsEditor();
  initExperienceEditor();
  initEducationEditor();
  initCertificationsEditor();
  initContactEditor();
  initDataTools();
});
