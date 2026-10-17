/**
 * Admin panel script for Aakash Patil's portfolio
 * Simple, accessible vanilla JavaScript with Firebase modular SDK
 */

import { 
  auth, 
  db, 
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut, 
  onAuthStateChanged,
  doc, 
  getDoc, 
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  isConfigured,
  ADMIN_UIDS 
} from './firebase-config.js';

import { showToast } from './main.js';

// Application state
let currentData = JSON.parse(JSON.stringify(window.DEFAULT_PORTFOLIO_DATA || {}));
let activeCustomSectionId = null;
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
   2. Image Compression Utility (Runs inside browser)
   -------------------------------------------------------------------------- */
function compressImage(file, maxWidth, maxHeight, quality, maxSizeBytes) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('Please choose a valid image (JPG or PNG).'));
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;

        if (w > maxWidth || h > maxHeight) {
          const ratio = Math.min(maxWidth / w, maxHeight / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const approxBytes = Math.round((dataUrl.length - 22) * 3 / 4);

        if (approxBytes > maxSizeBytes) {
          return reject(new Error(`Image is too big (${Math.round(approxBytes / 1024)} KB). Please choose a smaller photo under ${Math.round(maxSizeBytes / 1024)} KB.`));
        }

        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Could not process this image.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

/* --------------------------------------------------------------------------
   3. Authentication & Access Guard
   -------------------------------------------------------------------------- */
let inactivityTimer = null;
let warningTimer = null;
const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
const WARNING_TIME_MS = 29 * 60 * 1000;     // 29 minutes (1 minute before)

// Default Admin Credentials (SHA-256 hashed - plaintext is NEVER saved in code)
const DEFAULT_ADMIN_EMAIL = 'patilaakash0081@gmail.com';
const DEFAULT_ADMIN_HASH = 'a17599021babd3d098a9252a57ea60d9ce94b8c75e5bce5a9d16418aa1d229e8';

async function sha256Hash(message) {
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function initAuthentication() {
  const authGate = document.getElementById('auth-gate');
  const accessDeniedGate = document.getElementById('access-denied-gate');
  const adminWorkspace = document.getElementById('admin-workspace');
  const formLogin = document.getElementById('form-login');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const btnTogglePassword = document.getElementById('btn-toggle-password');
  const iconTogglePassword = document.getElementById('icon-toggle-password');
  const btnForgotPassword = document.getElementById('btn-forgot-password');
  const btnLoginSubmit = document.getElementById('btn-login-submit');
  const loginErrorMsg = document.getElementById('login-error-message');
  const loginInfoMsg = document.getElementById('login-info-message');
  const btnLogout = document.getElementById('btn-logout');
  const btnDeniedSignout = document.getElementById('btn-denied-signout');
  const btnChangePassword = document.getElementById('btn-change-password');
  const userProfileBadge = document.getElementById('user-profile-badge');
  const userDisplayEmail = document.getElementById('user-display-email');
  const deniedUserText = document.getElementById('denied-user-text');

  let currentLoggedInEmail = '';

  // Toggle password visibility (eye icon)
  if (btnTogglePassword && loginPassword) {
    btnTogglePassword.addEventListener('click', () => {
      const isPassword = loginPassword.type === 'password';
      loginPassword.type = isPassword ? 'text' : 'password';
      const label = isPassword ? 'Hide password' : 'Show password';
      btnTogglePassword.setAttribute('aria-label', label);
      btnTogglePassword.setAttribute('title', label);
      if (iconTogglePassword) {
        iconTogglePassword.setAttribute('data-lucide', isPassword ? 'eye-off' : 'eye');
        if (window.lucide) window.lucide.createIcons();
      }
    });
  }

  // Forgot password handler
  if (btnForgotPassword) {
    btnForgotPassword.addEventListener('click', async () => {
      const email = loginEmail.value.trim().toLowerCase();
      loginErrorMsg.style.display = 'none';
      loginInfoMsg.style.display = 'none';

      if (!email) {
        loginErrorMsg.textContent = 'Please type your email above first.';
        loginErrorMsg.style.display = 'block';
        loginEmail.focus();
        return;
      }

      if (isConfigured && auth) {
        try {
          await sendPasswordResetEmail(auth, email);
          loginInfoMsg.textContent = 'We sent a reset link to your email.';
          loginInfoMsg.style.display = 'block';
          showToast('We sent a reset link to your email.');
        } catch (error) {
          if (error.code === 'auth/network-request-failed') {
            loginErrorMsg.textContent = 'No internet. Please check your connection.';
            loginErrorMsg.style.display = 'block';
          } else {
            loginInfoMsg.textContent = 'We sent a reset link to your email.';
            loginInfoMsg.style.display = 'block';
            showToast('We sent a reset link to your email.');
          }
        }
      } else {
        if (email === DEFAULT_ADMIN_EMAIL) {
          loginInfoMsg.textContent = 'Hint: Your password starts with your student ID and ends with your name.';
        } else {
          loginInfoMsg.textContent = 'We sent a reset link to your email.';
        }
        loginInfoMsg.style.display = 'block';
      }
    });
  }

  // Login form submission
  if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginErrorMsg.style.display = 'none';
      loginInfoMsg.style.display = 'none';

      const email = loginEmail.value.trim().toLowerCase();
      const password = loginPassword.value;

      if (!email || !password) {
        loginErrorMsg.textContent = 'Email or password is not correct.';
        loginErrorMsg.style.display = 'block';
        return;
      }

      btnLoginSubmit.disabled = true;
      btnLoginSubmit.textContent = 'Logging in...';

      // If Firebase is NOT configured yet (Option 1 mode)
      if (!isConfigured || !auth) {
        setTimeout(async () => {
          btnLoginSubmit.disabled = false;
          btnLoginSubmit.textContent = 'Log in';

          const storedHashKey = 'admin_pwd_hash_' + email;
          const expectedHash = localStorage.getItem(storedHashKey) || (email === DEFAULT_ADMIN_EMAIL ? DEFAULT_ADMIN_HASH : null);

          if (!expectedHash) {
            loginErrorMsg.textContent = 'Email or password is not correct.';
            loginErrorMsg.style.display = 'block';
            return;
          }

          const inputHash = await sha256Hash(password);
          if (inputHash === expectedHash) {
            sessionStorage.setItem('portfolio_admin_session', JSON.stringify({
              email: email,
              loginAt: Date.now()
            }));
            renderWorkspaceAsAdmin(email);
          } else {
            loginErrorMsg.textContent = 'Email or password is not correct.';
            loginErrorMsg.style.display = 'block';
          }
        }, 300);
        return;
      }

      // If Firebase is configured
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (error) {
        btnLoginSubmit.disabled = false;
        btnLoginSubmit.textContent = 'Log in';
        console.error("Login error:", error.code);

        let friendlyMsg = 'Could not log in. Please try again.';
        if (
          error.code === 'auth/invalid-credential' ||
          error.code === 'auth/user-not-found' ||
          error.code === 'auth/wrong-password' ||
          error.code === 'auth/invalid-email'
        ) {
          friendlyMsg = 'Email or password is not correct.';
        } else if (error.code === 'auth/too-many-requests') {
          friendlyMsg = 'Too many tries. Please wait a few minutes and try again.';
        } else if (error.code === 'auth/network-request-failed') {
          friendlyMsg = 'No internet. Please check your connection.';
        }

        loginErrorMsg.textContent = friendlyMsg;
        loginErrorMsg.style.display = 'block';
      }
    });
  }

  // Change password modal & handler
  const modalChangePwd = document.getElementById('modal-change-password');
  const formChangePwd = document.getElementById('form-change-password');
  const changePwdError = document.getElementById('change-pwd-error');
  const inputOldPwd = document.getElementById('input-old-password');
  const inputNewPwd = document.getElementById('input-new-password');
  const inputConfirmPwd = document.getElementById('input-confirm-password');

  if (btnChangePassword) {
    btnChangePassword.addEventListener('click', () => {
      if (modalChangePwd) {
        if (formChangePwd) formChangePwd.reset();
        if (changePwdError) changePwdError.style.display = 'none';
        modalChangePwd.classList.add('open');
      }
    });
  }

  if (formChangePwd) {
    formChangePwd.addEventListener('submit', async (e) => {
      e.preventDefault();
      changePwdError.style.display = 'none';

      const oldPwd = inputOldPwd.value;
      const newPwd = inputNewPwd.value;
      const confirmPwd = inputConfirmPwd.value;

      if (newPwd.length < 6) {
        changePwdError.textContent = 'New password must have at least 6 characters.';
        changePwdError.style.display = 'block';
        return;
      }

      if (newPwd !== confirmPwd) {
        changePwdError.textContent = 'New passwords do not match.';
        changePwdError.style.display = 'block';
        return;
      }

      const email = currentLoggedInEmail || DEFAULT_ADMIN_EMAIL;
      const storedHashKey = 'admin_pwd_hash_' + email;
      const currentExpectedHash = localStorage.getItem(storedHashKey) || (email === DEFAULT_ADMIN_EMAIL ? DEFAULT_ADMIN_HASH : null);

      const oldHash = await sha256Hash(oldPwd);
      if (oldHash !== currentExpectedHash) {
        changePwdError.textContent = 'Current password is not correct.';
        changePwdError.style.display = 'block';
        return;
      }

      const newHash = await sha256Hash(newPwd);
      localStorage.setItem(storedHashKey, newHash);
      showToast('Password changed successfully!');
      modalChangePwd.classList.remove('open');
    });
  }

  async function handleLogout() {
    stopInactivityTimer();
    sessionStorage.removeItem('portfolio_admin_session');
    if (isConfigured && auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.warn(e);
      }
    }
    showToast('Logged out successfully');
    location.reload();
  }

  if (btnLogout) btnLogout.addEventListener('click', handleLogout);
  if (btnDeniedSignout) btnDeniedSignout.addEventListener('click', handleLogout);

  // Check existing session on load (Option 1)
  const savedSession = sessionStorage.getItem('portfolio_admin_session');
  if (savedSession) {
    try {
      const parsed = JSON.parse(savedSession);
      if (parsed && parsed.email) {
        renderWorkspaceAsAdmin(parsed.email);
        return;
      }
    } catch (e) {
      sessionStorage.removeItem('portfolio_admin_session');
    }
  }

  // Monitor Firebase auth state if configured
  if (isConfigured && auth) {
    onAuthStateChanged(auth, async (user) => {
      if (btnLoginSubmit) {
        btnLoginSubmit.disabled = false;
        btnLoginSubmit.textContent = 'Log in';
      }

      if (!user) {
        stopInactivityTimer();
        authGate.style.display = 'block';
        accessDeniedGate.style.display = 'none';
        adminWorkspace.style.display = 'none';
        userProfileBadge.style.display = 'none';
      } else {
        const isAuthorized = Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(user.uid);

        if (isAuthorized) {
          renderWorkspaceAsAdmin(user.email);
        } else {
          stopInactivityTimer();
          authGate.style.display = 'none';
          adminWorkspace.style.display = 'none';
          accessDeniedGate.style.display = 'block';
          userProfileBadge.style.display = 'none';
          if (deniedUserText) {
            deniedUserText.textContent = `Logged in as ${user.email}. This account does not have admin permissions.`;
          }
          showToast('Access denied', 'error');
          try {
            await signOut(auth);
          } catch (e) {
            console.warn("Sign out error:", e);
          }
        }
      }
    });
  }

  function renderWorkspaceAsAdmin(email) {
    currentLoggedInEmail = email;
    authGate.style.display = 'none';
    accessDeniedGate.style.display = 'none';
    adminWorkspace.style.display = 'grid';
    userProfileBadge.style.display = 'inline-flex';
    userDisplayEmail.textContent = `Logged in as ${email}`;
    loadAllAdminData();
    startInactivityTimer();
    showToast(`Welcome! Logged in as ${email}`);
  }
}

/* --------------------------------------------------------------------------
   Inactivity Timer (Auto log out after 30 minutes, warning at 29 minutes)
   -------------------------------------------------------------------------- */
let activityLastTime = Date.now();

function handleUserActivity() {
  const now = Date.now();
  // Throttle updates to at most once every 3 seconds
  if (now - activityLastTime < 3000) return;
  activityLastTime = now;

  const modal = document.getElementById('inactivity-warning-modal');
  if (modal && modal.classList.contains('open')) {
    modal.classList.remove('open');
  }

  clearTimeout(warningTimer);
  clearTimeout(inactivityTimer);

  warningTimer = setTimeout(() => {
    const m = document.getElementById('inactivity-warning-modal');
    if (m) {
      m.classList.add('open');
      if (window.lucide) window.lucide.createIcons();
    }
  }, WARNING_TIME_MS);

  inactivityTimer = setTimeout(async () => {
    const m = document.getElementById('inactivity-warning-modal');
    if (m) m.classList.remove('open');
    if (isConfigured && auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.warn(e);
      }
    }
    alert('Logged out due to inactivity.');
    location.reload();
  }, INACTIVITY_LIMIT_MS);
}

function startInactivityTimer() {
  const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
  events.forEach(evt => window.addEventListener(evt, handleUserActivity, { passive: true }));
  handleUserActivity();

  const btnStay = document.getElementById('btn-inactivity-stay');
  if (btnStay) {
    btnStay.onclick = () => {
      handleUserActivity();
      showToast('Session extended');
    };
  }

  const btnLogoutNow = document.getElementById('btn-inactivity-logout');
  if (btnLogoutNow) {
    btnLogoutNow.onclick = async () => {
      stopInactivityTimer();
      if (isConfigured && auth) {
        await signOut(auth);
      }
      location.reload();
    };
  }
}

function stopInactivityTimer() {
  clearTimeout(warningTimer);
  clearTimeout(inactivityTimer);
  const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
  events.forEach(evt => window.removeEventListener(evt, handleUserActivity));
}

/* --------------------------------------------------------------------------
   4. Navigation Tabs & Section Switchers
   -------------------------------------------------------------------------- */
function initSidebarTabs() {
  const tabs = document.querySelectorAll('.admin-nav-item[data-target]');
  const panels = document.querySelectorAll('.admin-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-nav-item').forEach(t => t.classList.remove('active'));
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
   5. Data Operations (Firestore Sync)
   -------------------------------------------------------------------------- */
async function loadAllAdminData() {
  const CACHE_KEY = 'cached-portfolio-content';

  const cached = localStorage.getItem(CACHE_KEY);
  if (cached) {
    try {
      currentData = JSON.parse(cached);
    } catch (e) {
      currentData = window.DEFAULT_PORTFOLIO_DATA;
    }
  }

  if (isConfigured && db) {
    try {
      const docRef = doc(db, 'portfolio', 'content');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        currentData = { ...window.DEFAULT_PORTFOLIO_DATA, ...docSnap.data() };
      }

      // Fetch certificates collection
      try {
        const certSnap = await getDocs(collection(db, 'certificates'));
        if (!certSnap.empty) {
          const list = [];
          certSnap.forEach(d => list.push({ id: d.id, ...d.data() }));
          if (list.length > 0) currentData.certifications = list;
        }
      } catch (e) {
        console.warn("Certificates collection notice:", e);
      }

      // Fetch customSections collection
      try {
        const secSnap = await getDocs(collection(db, 'customSections'));
        if (!secSnap.empty) {
          const list = [];
          secSnap.forEach(d => list.push({ id: d.id, ...d.data() }));
          if (list.length > 0) currentData.customSections = list;
        }
      } catch (e) {
        console.warn("Custom sections collection notice:", e);
      }

      localStorage.setItem(CACHE_KEY, JSON.stringify(currentData));
    } catch (err) {
      console.warn("Using local cached data", err);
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
      showToast('Changes saved to Firestore!');
    } catch (err) {
      console.error("Save failed:", err);
      showToast(`Error saving: ${err.message}`, 'error');
    }
  } else {
    showToast('Saved locally!');
  }
}

function populateAllEditors() {
  populateSectionVisibilitySwitches();
  populateAchievementsList();
  populateProfileForm();
  populateAboutForm();
  populateSkillsEditor();
  populateProjectsEditor();
  populateExperienceEditor();
  populateEducationEditor();
  populateCertificationsEditor();
  populateCustomSectionsNav();
  populateContactForm();

  if (window.lucide) window.lucide.createIcons();
}

/* --------------------------------------------------------------------------
   6. Section Visibility Switches
   -------------------------------------------------------------------------- */
function populateSectionVisibilitySwitches() {
  if (!currentData.sectionVisibility) {
    currentData.sectionVisibility = {
      about: true,
      skills: true,
      projects: true,
      experience: true,
      achievements: true,
      education: true,
      certifications: true,
      contact: true
    };
  }

  const sections = ['achievements', 'about', 'skills', 'projects', 'experience', 'education', 'certifications', 'contact'];
  sections.forEach(secKey => {
    const sw = document.getElementById(`switch-vis-${secKey}`);
    if (sw) {
      sw.checked = currentData.sectionVisibility[secKey] !== false;
      sw.onchange = () => {
        currentData.sectionVisibility[secKey] = sw.checked;
        saveCurrentDataToDatabase();
        showToast(`Section ${sw.checked ? 'shown' : 'hidden'}`);
      };
    }
  });
}

/* --------------------------------------------------------------------------
   7. Achievements Editor (Smooth CRUD & Live Preview)
   -------------------------------------------------------------------------- */
function initAchievementsEditor() {
  const formCard = document.getElementById('achievement-form-card');
  const form = document.getElementById('achievement-form');
  const btnShowAdd = document.getElementById('btn-show-add-achievement');
  const btnCancel = document.getElementById('btn-cancel-achievement');
  const formTitle = document.getElementById('achievement-form-title');
  const editIdInput = document.getElementById('achievement-edit-id');

  const titleInput = document.getElementById('ach-title');
  const categorySelect = document.getElementById('ach-category');
  const dateInput = document.getElementById('ach-date');
  const linkInput = document.getElementById('ach-link');
  const imageInput = document.getElementById('ach-image');
  const descInput = document.getElementById('ach-description');
  const fileInput = document.getElementById('ach-file-input');
  const imgPreview = document.getElementById('ach-img-preview');
  const btnRemoveImg = document.getElementById('btn-ach-remove-img');

  const prevTitle = document.getElementById('preview-title');
  const prevCategory = document.getElementById('preview-category');
  const prevDate = document.getElementById('preview-date');
  const prevDesc = document.getElementById('preview-desc');

  function updateLivePreview() {
    prevTitle.textContent = titleInput.value.trim() || 'Title preview';
    prevCategory.textContent = categorySelect.value || 'Certification';
    prevDate.textContent = dateInput.value.trim() || '2024';
    prevDesc.textContent = descInput.value.trim() || 'Description preview appears here.';
  }

  [titleInput, categorySelect, dateInput, descInput].forEach(el => {
    el.addEventListener('input', updateLivePreview);
  });

  // Photo compression handler
  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;

      try {
        const compressed = await compressImage(file, 800, 800, 0.8, 250 * 1024);
        imageInput.value = compressed;
        imgPreview.src = compressed;
        imgPreview.style.display = 'block';
        btnRemoveImg.style.display = 'inline-flex';
        showToast('Image attached');
      } catch (err) {
        showToast(err.message, 'error');
        fileInput.value = '';
      }
    });
  }

  if (btnRemoveImg) {
    btnRemoveImg.addEventListener('click', () => {
      imageInput.value = '';
      imgPreview.src = '';
      imgPreview.style.display = 'none';
      btnRemoveImg.style.display = 'none';
      if (fileInput) fileInput.value = '';
    });
  }

  if (btnShowAdd) {
    btnShowAdd.addEventListener('click', () => {
      form.reset();
      editIdInput.value = '';
      formTitle.textContent = 'Add new achievement';
      imgPreview.style.display = 'none';
      btnRemoveImg.style.display = 'none';
      updateLivePreview();
      formCard.style.display = 'block';
      formCard.scrollIntoView({ behavior: 'smooth' });
    });
  }

  if (btnCancel) {
    btnCancel.addEventListener('click', () => {
      form.reset();
      formCard.style.display = 'none';
    });
  }

  if (form) {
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
        showToast('Please fill out all required fields.', 'error');
        return;
      }

      if (!currentData.achievements) currentData.achievements = [];

      if (editId) {
        const index = currentData.achievements.findIndex(a => a.id === editId);
        if (index !== -1) {
          currentData.achievements[index] = {
            ...currentData.achievements[index],
            title, category, date, link, imageUrl, description
          };
        }
      } else {
        currentData.achievements.unshift({
          id: 'ach-' + Date.now(),
          title, category, date, link, imageUrl, description
        });
      }

      await saveCurrentDataToDatabase();
      populateAchievementsList();
      form.reset();
      formCard.style.display = 'none';
    });
  }
}

function populateAchievementsList() {
  const container = document.getElementById('admin-achievements-list');
  if (!container) return;

  const achievements = currentData.achievements || [];

  if (achievements.length === 0) {
    container.innerHTML = `<div class="empty-state">No achievements added yet. Click "Add new item" above.</div>`;
    return;
  }

  container.innerHTML = achievements.map(ach => `
    <div class="item-list-row">
      <div>
        <strong style="font-size: 1.05rem;">${escapeHTML(ach.title)}</strong>
        <div style="font-size: 0.825rem; color: var(--text-muted); margin-top: 0.2rem;">
          <span style="background: var(--badge-bg); color: var(--badge-text); padding: 0.15rem 0.5rem; border-radius: var(--radius-full);">${escapeHTML(ach.category)}</span>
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

  container.querySelectorAll('.btn-edit-ach').forEach(btn => {
    btn.addEventListener('click', () => {
      const ach = achievements.find(a => a.id === btn.dataset.id);
      if (!ach) return;

      document.getElementById('achievement-form-card').style.display = 'block';
      document.getElementById('achievement-form-title').textContent = 'Edit achievement';
      document.getElementById('achievement-edit-id').value = ach.id;
      document.getElementById('ach-title').value = ach.title;
      document.getElementById('ach-category').value = ach.category || 'Certification';
      document.getElementById('ach-date').value = ach.date;
      document.getElementById('ach-link').value = ach.link || '';
      document.getElementById('ach-image').value = ach.imageUrl || '';
      document.getElementById('ach-description').value = ach.description;

      const imgPrev = document.getElementById('ach-img-preview');
      const btnRem = document.getElementById('btn-ach-remove-img');
      if (ach.imageUrl) {
        imgPrev.src = ach.imageUrl;
        imgPrev.style.display = 'block';
        btnRem.style.display = 'inline-flex';
      } else {
        imgPrev.style.display = 'none';
        btnRem.style.display = 'none';
      }

      document.getElementById('preview-title').textContent = ach.title;
      document.getElementById('preview-category').textContent = ach.category;
      document.getElementById('preview-date').textContent = ach.date;
      document.getElementById('preview-desc').textContent = ach.description;

      document.getElementById('achievement-form-card').scrollIntoView({ behavior: 'smooth' });
    });
  });

  container.querySelectorAll('.btn-del-ach').forEach(btn => {
    btn.addEventListener('click', () => {
      const ach = achievements.find(a => a.id === btn.dataset.id);
      if (!ach) return;

      promptDelete(`Are you sure you want to delete "${ach.title}"?`, async () => {
        currentData.achievements = currentData.achievements.filter(a => a.id !== ach.id);
        await saveCurrentDataToDatabase();
        populateAchievementsList();
      });
    });
  });
}

/* --------------------------------------------------------------------------
   8. Profile & Hero Editor with Image Resizing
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

  const prev = document.getElementById('prof-img-preview');
  const remBtn = document.getElementById('btn-prof-remove-img');
  if (p.avatarUrl && p.avatarUrl.trim() !== '') {
    prev.src = p.avatarUrl;
    prev.style.display = 'block';
    remBtn.style.display = 'inline-flex';
  } else {
    prev.style.display = 'none';
    remBtn.style.display = 'none';
  }
}

function initProfileEditor() {
  const form = document.getElementById('form-edit-profile');
  const fileInput = document.getElementById('prof-file-input');
  const avatarInput = document.getElementById('prof-avatar');
  const prevImg = document.getElementById('prof-img-preview');
  const remBtn = document.getElementById('btn-prof-remove-img');

  // Compress profile image to max 400x400, < 150 KB
  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;

      try {
        const compressed = await compressImage(file, 400, 400, 0.8, 150 * 1024);
        avatarInput.value = compressed;
        prevImg.src = compressed;
        prevImg.style.display = 'block';
        remBtn.style.display = 'inline-flex';
        showToast('Profile photo ready');
      } catch (err) {
        showToast(err.message, 'error');
        fileInput.value = '';
      }
    });
  }

  if (remBtn) {
    remBtn.addEventListener('click', () => {
      avatarInput.value = '';
      prevImg.src = '';
      prevImg.style.display = 'none';
      remBtn.style.display = 'none';
      if (fileInput) fileInput.value = '';
      showToast('Photo removed');
    });
  }

  if (avatarInput) {
    avatarInput.addEventListener('input', () => {
      if (avatarInput.value.trim()) {
        prevImg.src = avatarInput.value.trim();
        prevImg.style.display = 'block';
        remBtn.style.display = 'inline-flex';
      } else {
        prevImg.style.display = 'none';
        remBtn.style.display = 'none';
      }
    });
  }

  if (form) {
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
      currentData.profile.avatarUrl = avatarInput.value.trim();

      await saveCurrentDataToDatabase();
    });
  }
}

/* --------------------------------------------------------------------------
   9. About Editor
   -------------------------------------------------------------------------- */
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

/* --------------------------------------------------------------------------
   10. Skills Editor
   -------------------------------------------------------------------------- */
function populateSkillsEditor() {
  const container = document.getElementById('admin-skills-list');
  if (!container) return;

  const skills = currentData.skills || [];
  container.innerHTML = skills.map((group, gIdx) => `
    <div style="background: var(--bg-alt); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle); margin-bottom: 1rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
        <input type="text" class="form-control skill-group-title" value="${escapeHTML(group.category)}" style="font-weight: 700; width: 60%;" data-idx="${gIdx}">
        <button type="button" class="btn btn-outline btn-sm btn-del-skill-group" data-idx="${gIdx}" style="color: var(--danger);">
          <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i> Delete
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
      promptDelete('Are you sure you want to delete this skill group?', () => {
        currentData.skills.splice(idx, 1);
        populateSkillsEditor();
      });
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
        category: "New skill group",
        icon: "code",
        items: ["Skill 1", "Skill 2"]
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

/* --------------------------------------------------------------------------
   11. Projects Editor (Categories checkboxes: Web, AI, IoT, Other)
   -------------------------------------------------------------------------- */
function populateProjectsEditor() {
  const container = document.getElementById('admin-projects-list');
  if (!container) return;

  const projects = currentData.projects || [];
  container.innerHTML = projects.map(p => {
    const cats = Array.isArray(p.categories) ? p.categories : (p.category ? [p.category] : []);
    return `
      <div class="item-list-row">
        <div>
          <strong style="font-size: 1.05rem;">${escapeHTML(p.title)}</strong>
          ${p.featured ? `<span style="background: var(--badge-bg); color: var(--badge-text); margin-left: 0.5rem; font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius: 4px;">Featured</span>` : ''}
          <div style="font-size: 0.825rem; color: var(--text-muted); margin-top: 0.2rem;">
            Categories: ${cats.join(', ')} &bull; Tech: ${(p.tech || []).join(', ')}
          </div>
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <button class="btn btn-outline btn-sm btn-edit-proj" data-id="${p.id}">Edit</button>
          <button class="btn btn-danger btn-sm btn-del-proj" data-id="${p.id}">Delete</button>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.btn-del-proj').forEach(btn => {
    btn.addEventListener('click', () => {
      const proj = projects.find(p => p.id === btn.dataset.id);
      if (!proj) return;
      promptDelete(`Are you sure you want to delete "${proj.title}"?`, async () => {
        currentData.projects = currentData.projects.filter(p => p.id !== proj.id);
        await saveCurrentDataToDatabase();
        populateProjectsEditor();
      });
    });
  });

  container.querySelectorAll('.btn-edit-proj').forEach(btn => {
    btn.addEventListener('click', () => {
      openProjectModal(btn.dataset.id);
    });
  });
}

function openProjectModal(editId = null) {
  const modal = document.getElementById('modal-project');
  const titleEl = document.getElementById('modal-project-title');
  const idInput = document.getElementById('modal-proj-id');
  const nameInput = document.getElementById('modal-proj-title');
  const descInput = document.getElementById('modal-proj-desc');
  const techInput = document.getElementById('modal-proj-tech');
  const githubInput = document.getElementById('modal-proj-github');
  const liveInput = document.getElementById('modal-proj-demo');
  const featInput = document.getElementById('modal-proj-featured');
  const catBoxes = document.querySelectorAll('input[name="proj-cat"]');

  catBoxes.forEach(b => b.checked = false);

  if (editId) {
    const p = (currentData.projects || []).find(proj => proj.id === editId);
    if (!p) return;
    titleEl.textContent = 'Edit project';
    idInput.value = p.id;
    nameInput.value = p.title;
    descInput.value = p.description;
    techInput.value = (p.tech || []).join(', ');
    githubInput.value = p.githubUrl || '';
    liveInput.value = p.liveUrl || '';
    featInput.checked = Boolean(p.featured);

    const cats = Array.isArray(p.categories) ? p.categories : (p.category ? [p.category] : []);
    catBoxes.forEach(b => {
      b.checked = cats.some(c => c.toLowerCase() === b.value.toLowerCase());
    });
  } else {
    titleEl.textContent = 'Add new project';
    idInput.value = '';
    nameInput.value = '';
    descInput.value = '';
    techInput.value = '';
    githubInput.value = '';
    liveInput.value = '';
    featInput.checked = false;
    document.querySelector('input[name="proj-cat"][value="Web"]').checked = true;
  }

  modal.classList.add('open');
}

function initProjectsEditor() {
  const btnAdd = document.getElementById('btn-add-project');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openProjectModal(null));
  }

  const form = document.getElementById('form-project-modal');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const editId = document.getElementById('modal-proj-id').value;
      const title = document.getElementById('modal-proj-title').value.trim();
      const description = document.getElementById('modal-proj-desc').value.trim();
      const tech = document.getElementById('modal-proj-tech').value.split(',').map(s => s.trim()).filter(Boolean);
      const githubUrl = document.getElementById('modal-proj-github').value.trim();
      const liveUrl = document.getElementById('modal-proj-demo').value.trim();
      const featured = document.getElementById('modal-proj-featured').checked;

      const checkedCats = Array.from(document.querySelectorAll('input[name="proj-cat"]:checked')).map(b => b.value);
      if (checkedCats.length === 0) checkedCats.push('Other');

      if (!currentData.projects) currentData.projects = [];

      if (editId) {
        const idx = currentData.projects.findIndex(p => p.id === editId);
        if (idx !== -1) {
          currentData.projects[idx] = {
            ...currentData.projects[idx],
            title, description, tech, githubUrl, liveUrl, featured,
            categories: checkedCats
          };
        }
      } else {
        currentData.projects.push({
          id: 'proj-' + Date.now(),
          title, description, tech, githubUrl, liveUrl, featured,
          categories: checkedCats
        });
      }

      await saveCurrentDataToDatabase();
      populateProjectsEditor();
      document.getElementById('modal-project').classList.remove('open');
    });
  }
}

/* --------------------------------------------------------------------------
   12. Experience Editor
   -------------------------------------------------------------------------- */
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
        <button class="btn btn-outline btn-sm btn-edit-exp" data-id="${exp.id}">Edit</button>
        <button class="btn btn-danger btn-sm btn-del-exp" data-id="${exp.id}">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.btn-del-exp').forEach(btn => {
    btn.addEventListener('click', () => {
      promptDelete("Are you sure you want to delete this role?", async () => {
        currentData.experience = currentData.experience.filter(e => e.id !== btn.dataset.id);
        await saveCurrentDataToDatabase();
        populateExperienceEditor();
      });
    });
  });

  container.querySelectorAll('.btn-edit-exp').forEach(btn => {
    btn.addEventListener('click', () => {
      const exp = exps.find(e => e.id === btn.dataset.id);
      if (!exp) return;
      const newRole = prompt("Edit role:", exp.role);
      if (newRole !== null && newRole.trim()) {
        exp.role = newRole.trim();
        const newOrg = prompt("Edit organization:", exp.organization);
        if (newOrg !== null) exp.organization = newOrg.trim();
        const newDur = prompt("Edit duration:", exp.duration);
        if (newDur !== null) exp.duration = newDur.trim();
        saveCurrentDataToDatabase().then(() => populateExperienceEditor());
      }
    });
  });
}

function initExperienceEditor() {
  const btnAdd = document.getElementById('btn-add-experience');
  if (btnAdd) {
    btnAdd.addEventListener('click', async () => {
      const role = prompt("Enter role (e.g. Intern):");
      if (!role || !role.trim()) return;
      const org = prompt("Enter organization:") || "";
      const duration = prompt("Enter duration (e.g. 6 weeks):") || "";
      const highlight = prompt("Enter one key highlight:") || "";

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

/* --------------------------------------------------------------------------
   13. Education Editor
   -------------------------------------------------------------------------- */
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
      <div style="display: flex; gap: 0.5rem;">
        <button class="btn btn-outline btn-sm btn-edit-edu" data-id="${edu.id}">Edit</button>
        <button class="btn btn-danger btn-sm btn-del-edu" data-id="${edu.id}">Delete</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.btn-del-edu').forEach(btn => {
    btn.addEventListener('click', () => {
      promptDelete("Are you sure you want to delete this education item?", async () => {
        currentData.education = currentData.education.filter(e => e.id !== btn.dataset.id);
        await saveCurrentDataToDatabase();
        populateEducationEditor();
      });
    });
  });

  container.querySelectorAll('.btn-edit-edu').forEach(btn => {
    btn.addEventListener('click', () => {
      const edu = edus.find(e => e.id === btn.dataset.id);
      if (!edu) return;
      const newDeg = prompt("Edit qualification:", edu.degree);
      if (newDeg !== null && newDeg.trim()) {
        edu.degree = newDeg.trim();
        const newInst = prompt("Edit school / college:", edu.institution);
        if (newInst !== null) edu.institution = newInst.trim();
        const newDur = prompt("Edit years:", edu.duration);
        if (newDur !== null) edu.duration = newDur.trim();
        const newGrade = prompt("Edit grade:", edu.grade);
        if (newGrade !== null) edu.grade = newGrade.trim();
        saveCurrentDataToDatabase().then(() => populateEducationEditor());
      }
    });
  });
}

function initEducationEditor() {
  const btnAdd = document.getElementById('btn-add-education');
  if (btnAdd) {
    btnAdd.addEventListener('click', async () => {
      const degree = prompt("Enter qualification / degree:");
      if (!degree || !degree.trim()) return;
      const inst = prompt("Enter school / institute:") || "";
      const duration = prompt("Enter years (e.g. 2023 – 2027):") || "";
      const grade = prompt("Enter grade (e.g. CGPA 9.20):") || "";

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

/* --------------------------------------------------------------------------
   14. Certifications Editor (Own Firestore documents & Image upload)
   -------------------------------------------------------------------------- */
function populateCertificationsEditor() {
  const container = document.getElementById('admin-certifications-list');
  if (!container) return;

  const certs = currentData.certifications || [];
  container.innerHTML = certs.map((c, idx) => {
    const certId = c.id || `cert-${idx}`;
    return `
      <div class="item-list-row">
        <div>
          <strong style="font-size: 1.05rem;">${escapeHTML(c.title)}</strong>
          <div style="font-size: 0.85rem; color: var(--text-muted);">${escapeHTML(c.issuer)} ${c.date ? '&bull; ' + escapeHTML(c.date) : ''}</div>
          <div style="font-size: 0.8rem; margin-top: 0.2rem;">
            ${c.imageUrl ? '<span style="color: var(--primary);">✓ Photo added</span>' : '<span style="color: var(--text-muted);">No photo</span>'}
            ${(c.verifyUrl || c.link) ? '&bull; <span style="color: var(--success);">✓ Link attached</span>' : ''}
          </div>
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <button class="btn btn-outline btn-sm btn-edit-cert" data-id="${certId}">Edit</button>
          <button class="btn btn-danger btn-sm btn-del-cert" data-id="${certId}">Delete</button>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.btn-del-cert').forEach(btn => {
    btn.addEventListener('click', () => {
      const certId = btn.dataset.id;
      const c = certs.find((item, idx) => (item.id || `cert-${idx}`) === certId);
      if (!c) return;

      promptDelete(`Are you sure you want to delete "${c.title}"?`, async () => {
        currentData.certifications = currentData.certifications.filter((item, idx) => (item.id || `cert-${idx}`) !== certId);

        // Delete from Firestore collection if connected
        if (isConfigured && db) {
          try {
            await deleteDoc(doc(db, 'certificates', certId));
          } catch (err) {
            console.warn("Notice: Firestore certificate document delete:", err);
          }
        }

        await saveCurrentDataToDatabase();
        populateCertificationsEditor();
      });
    });
  });

  container.querySelectorAll('.btn-edit-cert').forEach(btn => {
    btn.addEventListener('click', () => {
      openCertModal(btn.dataset.id);
    });
  });
}

function openCertModal(certId = null) {
  const modal = document.getElementById('modal-cert');
  const titleEl = document.getElementById('modal-cert-title');
  const idInput = document.getElementById('modal-cert-id');
  const nameInput = document.getElementById('modal-cert-name');
  const issuerInput = document.getElementById('modal-cert-issuer');
  const dateInput = document.getElementById('modal-cert-date');
  const urlInput = document.getElementById('modal-cert-img-url');
  const linkInput = document.getElementById('modal-cert-link');
  const prevImg = document.getElementById('modal-cert-preview');
  const remBtn = document.getElementById('btn-cert-remove-img');

  if (certId) {
    const c = (currentData.certifications || []).find((item, idx) => (item.id || `cert-${idx}`) === certId);
    if (!c) return;
    titleEl.textContent = 'Edit certificate';
    idInput.value = certId;
    nameInput.value = c.title;
    issuerInput.value = c.issuer || '';
    dateInput.value = c.date || '';
    urlInput.value = c.imageUrl || '';
    linkInput.value = c.verifyUrl || c.link || '';

    if (c.imageUrl) {
      prevImg.src = c.imageUrl;
      prevImg.style.display = 'block';
      remBtn.style.display = 'inline-flex';
    } else {
      prevImg.style.display = 'none';
      remBtn.style.display = 'none';
    }
  } else {
    titleEl.textContent = 'Add new certificate';
    idInput.value = '';
    nameInput.value = '';
    issuerInput.value = '';
    dateInput.value = '';
    urlInput.value = '';
    linkInput.value = '';
    prevImg.style.display = 'none';
    remBtn.style.display = 'none';
  }

  modal.classList.add('open');
}

function initCertificationsEditor() {
  const btnAdd = document.getElementById('btn-add-cert');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openCertModal(null));
  }

  const fileInput = document.getElementById('modal-cert-file-input');
  const urlInput = document.getElementById('modal-cert-img-url');
  const prevImg = document.getElementById('modal-cert-preview');
  const remBtn = document.getElementById('btn-cert-remove-img');

  // Resize certificate image to max 1200px wide, < 500 KB
  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      if (!file) return;

      try {
        const compressed = await compressImage(file, 1200, 1200, 0.8, 500 * 1024);
        urlInput.value = compressed;
        prevImg.src = compressed;
        prevImg.style.display = 'block';
        remBtn.style.display = 'inline-flex';
        showToast('Certificate photo ready');
      } catch (err) {
        showToast(err.message, 'error');
        fileInput.value = '';
      }
    });
  }

  if (remBtn) {
    remBtn.addEventListener('click', () => {
      urlInput.value = '';
      prevImg.src = '';
      prevImg.style.display = 'none';
      remBtn.style.display = 'none';
      if (fileInput) fileInput.value = '';
    });
  }

  const form = document.getElementById('form-cert-modal');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const editId = document.getElementById('modal-cert-id').value;
      const title = document.getElementById('modal-cert-name').value.trim();
      const issuer = document.getElementById('modal-cert-issuer').value.trim();
      const date = document.getElementById('modal-cert-date').value.trim();
      const imageUrl = urlInput.value.trim();
      const verifyUrl = document.getElementById('modal-cert-link').value.trim();

      const certId = editId || ('cert-' + Date.now());

      const certObj = {
        id: certId,
        title,
        issuer,
        date,
        imageUrl,
        verifyUrl,
        icon: "award"
      };

      if (!currentData.certifications) currentData.certifications = [];

      if (editId) {
        const idx = currentData.certifications.findIndex((item, i) => (item.id || `cert-${i}`) === editId);
        if (idx !== -1) currentData.certifications[idx] = certObj;
      } else {
        currentData.certifications.push(certObj);
      }

      // Save each certificate document in Firestore collection "certificates"
      if (isConfigured && db) {
        try {
          await setDoc(doc(db, 'certificates', certId), certObj, { merge: true });
        } catch (err) {
          console.warn("Could not save to certificates collection:", err);
        }
      }

      await saveCurrentDataToDatabase();
      populateCertificationsEditor();
      document.getElementById('modal-cert').classList.remove('open');
    });
  }
}

/* --------------------------------------------------------------------------
   15. Custom Sections System
   -------------------------------------------------------------------------- */
function populateCustomSectionsNav() {
  const navContainer = document.getElementById('admin-custom-sections-nav');
  if (!navContainer) return;

  const sections = currentData.customSections || [];
  navContainer.innerHTML = sections.map(sec => `
    <button class="admin-nav-item btn-custom-sec-nav" data-sec-id="${sec.id}">
      <i data-lucide="layers"></i> ${escapeHTML(sec.title)}
      ${sec.hidden ? '<small style="margin-left: auto; color: var(--text-muted);">(Hidden)</small>' : ''}
    </button>
  `).join('');

  if (window.lucide) window.lucide.createIcons();

  navContainer.querySelectorAll('.btn-custom-sec-nav').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-nav-item').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      activeCustomSectionId = btn.dataset.secId;
      renderCustomSectionEditor(activeCustomSectionId);

      const panel = document.getElementById('panel-custom-section');
      if (panel) panel.classList.add('active');
    });
  });
}

function renderCustomSectionEditor(secId) {
  const card = document.getElementById('custom-section-editor-card');
  if (!card) return;

  const section = (currentData.customSections || []).find(s => s.id === secId);
  if (!section) return;

  card.innerHTML = `
    <div class="admin-header-row">
      <div>
        <h2 style="font-size: 1.5rem;">${escapeHTML(section.title)}</h2>
        <span style="font-size: 0.8rem; background: var(--badge-bg); color: var(--badge-text); padding: 0.2rem 0.5rem; border-radius: 4px;">
          Layout: ${escapeHTML(section.layout)}
        </span>
      </div>
      <button class="btn btn-primary btn-sm" id="btn-custom-add-item">
        <i data-lucide="plus"></i> Add new item
      </button>
    </div>

    <!-- Section Controls -->
    <div class="section-visibility-bar">
      <label class="toggle-label">
        <span>Show this section on public site</span>
        <input type="checkbox" id="switch-vis-custom-${section.id}" class="switch-input" ${section.hidden ? '' : 'checked'}>
      </label>
      <div style="display: flex; gap: 0.5rem;">
        <button class="btn btn-outline btn-sm" id="btn-rename-custom-sec">Rename</button>
        <button class="btn btn-outline btn-sm" id="btn-move-custom-sec-up" title="Move section up">↑</button>
        <button class="btn btn-outline btn-sm" id="btn-move-custom-sec-down" title="Move section down">↓</button>
        <button class="btn btn-danger btn-sm" id="btn-delete-custom-sec">Delete section</button>
      </div>
    </div>

    <h3 style="margin: 1.5rem 0 1rem 0; font-size: 1.15rem;">Items in this section</h3>
    <div id="custom-sec-items-list">
      ${(section.items || []).length === 0 ? '<div class="empty-state">No items added yet. Click "Add new item" above.</div>' : ''}
      ${(section.items || []).map(it => `
        <div class="item-list-row">
          <div>
            <strong>${escapeHTML(it.title)}</strong>
            <p style="font-size: 0.85rem; color: var(--text-muted);">${escapeHTML(it.description)}</p>
          </div>
          <div style="display: flex; gap: 0.5rem;">
            <button class="btn btn-outline btn-sm btn-edit-custom-item" data-id="${it.id}">Edit</button>
            <button class="btn btn-danger btn-sm btn-del-custom-item" data-id="${it.id}">Delete</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();

  // Visibility toggle
  const sw = document.getElementById(`switch-vis-custom-${section.id}`);
  if (sw) {
    sw.onchange = async () => {
      section.hidden = !sw.checked;
      await syncCustomSectionToFirestore(section);
      populateCustomSectionsNav();
    };
  }

  // Rename
  document.getElementById('btn-rename-custom-sec').onclick = async () => {
    const newName = prompt('Enter new section name:', section.title);
    if (newName && newName.trim()) {
      section.title = newName.trim();
      await syncCustomSectionToFirestore(section);
      populateCustomSectionsNav();
      renderCustomSectionEditor(secId);
    }
  };

  // Move up
  document.getElementById('btn-move-custom-sec-up').onclick = async () => {
    const idx = currentData.customSections.findIndex(s => s.id === secId);
    if (idx > 0) {
      const temp = currentData.customSections[idx - 1];
      currentData.customSections[idx - 1] = currentData.customSections[idx];
      currentData.customSections[idx] = temp;
      await saveCurrentDataToDatabase();
      populateCustomSectionsNav();
    }
  };

  // Move down
  document.getElementById('btn-move-custom-sec-down').onclick = async () => {
    const idx = currentData.customSections.findIndex(s => s.id === secId);
    if (idx < currentData.customSections.length - 1) {
      const temp = currentData.customSections[idx + 1];
      currentData.customSections[idx + 1] = currentData.customSections[idx];
      currentData.customSections[idx] = temp;
      await saveCurrentDataToDatabase();
      populateCustomSectionsNav();
    }
  };

  // Delete Section
  document.getElementById('btn-delete-custom-sec').onclick = () => {
    promptDelete(`Are you sure you want to delete the whole section "${section.title}"?`, async () => {
      currentData.customSections = currentData.customSections.filter(s => s.id !== secId);

      if (isConfigured && db) {
        try {
          await deleteDoc(doc(db, 'customSections', secId));
        } catch (e) {
          console.warn("Delete custom section error:", e);
        }
      }

      await saveCurrentDataToDatabase();
      populateCustomSectionsNav();

      // Switch back to achievements
      document.querySelector('.admin-nav-item[data-target="panel-achievements"]').click();
    });
  };

  // Add Item to Custom Section
  document.getElementById('btn-custom-add-item').onclick = () => {
    openCustomItemModal(secId, null);
  };

  // Edit Item
  card.querySelectorAll('.btn-edit-custom-item').forEach(btn => {
    btn.onclick = () => openCustomItemModal(secId, btn.dataset.id);
  });

  // Delete Item
  card.querySelectorAll('.btn-del-custom-item').forEach(btn => {
    btn.onclick = () => {
      promptDelete("Are you sure you want to delete this item?", async () => {
        section.items = (section.items || []).filter(it => it.id !== btn.dataset.id);
        await syncCustomSectionToFirestore(section);
        renderCustomSectionEditor(secId);
      });
    };
  });
}

async function syncCustomSectionToFirestore(section) {
  if (isConfigured && db) {
    try {
      await setDoc(doc(db, 'customSections', section.id), section, { merge: true });
    } catch (e) {
      console.warn("Could not sync custom section:", e);
    }
  }
  await saveCurrentDataToDatabase();
}

function openCustomItemModal(secId, itemId = null) {
  const modal = document.getElementById('modal-custom-item');
  const titleEl = document.getElementById('modal-custom-item-title');
  const secIdInput = document.getElementById('modal-custom-sec-id');
  const itemIdInput = document.getElementById('modal-custom-item-id');
  const tInput = document.getElementById('modal-item-title');
  const dInput = document.getElementById('modal-item-desc');
  const dateInput = document.getElementById('modal-item-date');
  const linkInput = document.getElementById('modal-item-link');
  const imgInput = document.getElementById('modal-item-img-url');
  const prevImg = document.getElementById('modal-item-preview');
  const remBtn = document.getElementById('btn-custom-remove-img');

  secIdInput.value = secId;
  itemIdInput.value = itemId || '';

  const sec = (currentData.customSections || []).find(s => s.id === secId);
  const item = itemId && sec ? (sec.items || []).find(it => it.id === itemId) : null;

  if (item) {
    titleEl.textContent = 'Edit item';
    tInput.value = item.title || '';
    dInput.value = item.description || '';
    dateInput.value = item.date || '';
    linkInput.value = item.link || '';
    imgInput.value = item.imageUrl || '';
    if (item.imageUrl) {
      prevImg.src = item.imageUrl;
      prevImg.style.display = 'block';
      remBtn.style.display = 'inline-flex';
    } else {
      prevImg.style.display = 'none';
      remBtn.style.display = 'none';
    }
  } else {
    titleEl.textContent = 'Add item';
    tInput.value = '';
    dInput.value = '';
    dateInput.value = '';
    linkInput.value = '';
    imgInput.value = '';
    prevImg.style.display = 'none';
    remBtn.style.display = 'none';
  }

  modal.classList.add('open');
}

function initCustomSections() {
  const btnOpenModal = document.getElementById('btn-open-add-section-modal');
  const addModal = document.getElementById('modal-add-section');
  const addForm = document.getElementById('form-add-section');

  if (btnOpenModal && addModal) {
    btnOpenModal.addEventListener('click', () => {
      addForm.reset();
      addModal.classList.add('open');
    });
  }

  if (addForm) {
    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('modal-sec-name').value.trim();
      const layout = document.getElementById('modal-sec-layout').value;
      const showInNav = document.getElementById('modal-sec-nav').value === 'yes';

      if (!name) return;

      const newSec = {
        id: 'sec-' + Date.now(),
        title: name,
        layout: layout,
        showInNav: showInNav,
        hidden: false,
        items: []
      };

      if (!currentData.customSections) currentData.customSections = [];
      currentData.customSections.push(newSec);

      await syncCustomSectionToFirestore(newSec);
      populateCustomSectionsNav();
      addModal.classList.remove('open');

      // Select newly created section
      activeCustomSectionId = newSec.id;
      renderCustomSectionEditor(newSec.id);
      document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
      document.getElementById('panel-custom-section').classList.add('active');
    });
  }

  // Custom Item Modal Image Handler
  const itemFileInput = document.getElementById('modal-item-file-input');
  const itemImgInput = document.getElementById('modal-item-img-url');
  const itemPrev = document.getElementById('modal-item-preview');
  const itemRemBtn = document.getElementById('btn-custom-remove-img');

  if (itemFileInput) {
    itemFileInput.addEventListener('change', async () => {
      const file = itemFileInput.files[0];
      if (!file) return;

      try {
        const compressed = await compressImage(file, 800, 800, 0.8, 250 * 1024);
        itemImgInput.value = compressed;
        itemPrev.src = compressed;
        itemPrev.style.display = 'block';
        itemRemBtn.style.display = 'inline-flex';
        showToast('Image attached');
      } catch (err) {
        showToast(err.message, 'error');
        itemFileInput.value = '';
      }
    });
  }

  if (itemRemBtn) {
    itemRemBtn.addEventListener('click', () => {
      itemImgInput.value = '';
      itemPrev.src = '';
      itemPrev.style.display = 'none';
      itemRemBtn.style.display = 'none';
      if (itemFileInput) itemFileInput.value = '';
    });
  }

  const customItemForm = document.getElementById('form-custom-item');
  if (customItemForm) {
    customItemForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const secId = document.getElementById('modal-custom-sec-id').value;
      const itemId = document.getElementById('modal-custom-item-id').value;
      const title = document.getElementById('modal-item-title').value.trim();
      const description = document.getElementById('modal-item-desc').value.trim();
      const date = document.getElementById('modal-item-date').value.trim();
      const link = document.getElementById('modal-item-link').value.trim();
      const imageUrl = itemImgInput.value.trim();

      const sec = (currentData.customSections || []).find(s => s.id === secId);
      if (!sec) return;

      if (!sec.items) sec.items = [];

      if (itemId) {
        const idx = sec.items.findIndex(it => it.id === itemId);
        if (idx !== -1) {
          sec.items[idx] = { ...sec.items[idx], title, description, date, link, imageUrl };
        }
      } else {
        sec.items.push({
          id: 'item-' + Date.now(),
          title, description, date, link, imageUrl
        });
      }

      await syncCustomSectionToFirestore(sec);
      renderCustomSectionEditor(secId);
      document.getElementById('modal-custom-item').classList.remove('open');
    });
  }
}

/* --------------------------------------------------------------------------
   16. Contact Editor
   -------------------------------------------------------------------------- */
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
   17. Backup & Reset Tools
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
      promptDelete("Are you sure you want to reset all sections to default? All edits will be replaced.", async () => {
        currentData = JSON.parse(JSON.stringify(window.DEFAULT_PORTFOLIO_DATA));
        await saveCurrentDataToDatabase();
        populateAllEditors();
        showToast('Reset all sections to defaults!');
      });
    });
  }

  // Generic modal close handler
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
    });
  });
}

/* --------------------------------------------------------------------------
   18. Modal Delete Confirmation Helper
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
  initCustomSections();
  initContactEditor();
  initDataTools();
});
