# 🚀 Aakash Patil — Professional Developer Portfolio & Admin System

A modern, high-performance, single-page portfolio website with a **public visitor view** and a **private owner-only admin dashboard** powered by Firebase Authentication and Cloud Firestore.

Built with clean **HTML5, CSS3, and Vanilla JavaScript (ES Modules)** — no heavy frameworks or bloated bundles.

---

## ✨ Key Features

1. **Light / Dark / System Theme Engine**:
   - Automatic sync with user device preference via `matchMedia`.
   - Live theme switching when the OS theme changes.
   - Zero "white flash" on load via an ultra-fast inline anti-flash script.
   - Built entirely on semantic CSS custom properties (`--bg-page`, `--primary`, etc.).
2. **Owner-Only Admin Portal (`admin.html`)**:
   - Real-world database security via Cloud Firestore Rules (`firestore.rules`).
   - Secure Google Sign-In with automated authorization check (`patilaakash0081@gmail.com`).
   - Smooth CRUD editor for **Achievements** with **Live Card Preview** before saving.
   - Full management of Profile, Bio, Skills, Projects, Experience, Education, and Contact info.
   - Single-click **JSON Backup Export** and **Reset to Defaults**.
3. **Resilient Data Architecture**:
   - `js/data.js` contains complete fallback data strictly tailored to Aakash Patil's resume.
   - Offline & speed caching via `localStorage`. The site will never appear broken if Firestore is initializing or offline.
4. **Clean Design & Accessibility**:
   - Mobile-responsive navigation with hamburger menu.
   - Typing effect in hero, active navbar link highlighting, and scroll progress indicator.
   - Smooth animations with `IntersectionObserver`, fully respecting `prefers-reduced-motion`.

---

## 📁 Project Structure

```
portfolio/
├── index.html              # Public-facing portfolio
├── admin.html              # Private owner admin dashboard
├── firestore.rules         # Cloud Firestore security rules
├── README.md               # Setup & deployment guide
├── css/
│   └── style.css           # Design tokens, variables & responsive layout
├── js/
│   ├── firebase-config.js  # Firebase modular SDK config & credentials
│   ├── data.js             # Resume-based default fallback dataset
│   ├── main.js             # Public UI rendering, theme & interactions
│   └── admin.js            # Admin authentication, CRUD & live preview
└── assets/
    ├── Aakash_Patil_Resume.pdf # Downloadable resume PDF
    └── profile.jpg         # Profile photo (with automatic fallback to "AP")
```

---

## 🛠️ Step-by-Step Setup Guide

### 1. Create a Free Firebase Project (Spark Plan)
1. Go to the [Firebase Console](https://console.firebase.google.com/) and sign in with your Google account.
2. Click **Add Project** and name it (e.g. `aakash-portfolio`).
3. Disable Google Analytics (optional, not required) and click **Create Project**.
4. Once created, click the **Web icon (`</>`)** on the dashboard to register a web app.
5. Enter an app nickname (e.g., `Portfolio Web`) and click **Register App**.
6. Copy the `firebaseConfig` object values.

### 2. Configure Firebase in Your Code
Open `js/firebase-config.js` and paste your project values:
```javascript
export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```
> **Security Note:** It is completely safe and standard practice for these keys to exist in client-side code. Firebase security is strictly handled on Google's servers through Authentication and Firestore Security Rules.

---

### 3. Turn on Google Sign-In
1. In the Firebase Console, go to **Build** → **Authentication** in the left sidebar.
2. Click **Get Started**.
3. Under the **Sign-in method** tab, click **Google**.
4. Toggle **Enable**, choose your support email, and click **Save**.
5. Under **Settings** → **Authorized domains**, ensure `localhost` and your GitHub Pages domain (e.g. `aakash-jpg01.github.io`) are listed.

---

### 4. Create Cloud Firestore Database & Deploy Security Rules
1. In the Firebase Console, go to **Build** → **Firestore Database**.
2. Click **Create Database**.
3. Choose a location closest to your target audience (e.g., `asia-south1` Mumbai) and select **Start in production mode**.
4. Click **Create**.
5. Once created, click the **Rules** tab at the top.
6. Replace all existing text with the exact content from `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    function isOwner() {
      return request.auth != null && 
             request.auth.token.email == "patilaakash0081@gmail.com";
    }

    match /{document=**} {
      // Anyone can view the portfolio
      allow read: if true;
      
      // ONLY Aakash Patil can write, edit, or delete
      allow write: if isOwner();
    }
  }
}
```
7. Click **Publish**.

---

### 5. Verify Your Owner Email
Your email is configured as:
```text
patilaakash0081@gmail.com
```
- It is set in `firestore.rules` (database protection).
- It is set in `js/firebase-config.js` as `OWNER_EMAIL` (UI portal guard).
- If you ever change your email address, update it in both places.

---

### 6. Adding a New Achievement from the Admin Page
1. Open `admin.html` in your browser (or visit `https://<username>.github.io/<repo>/admin.html`).
2. Click **Sign In with Google** and choose `patilaakash0081@gmail.com`.
3. You will immediately be granted access to the dashboard.
4. On the sidebar, click **Achievements** (selected by default).
5. Click **+ Add New Achievement**.
6. Fill in:
   - **Title**: (e.g., `Google Cloud Skill Boost Badges`)
   - **Category**: (Certification, Award, Hackathon, Project, Course, Other)
   - **Date / Year**: (e.g., `2024`)
   - **Description**: Details about your milestone.
   - *(Optional)* Link & Image URL.
7. Notice the **Live Preview** updating in real time.
8. Click **Save Achievement**. The change is instantly synced to Cloud Firestore and your public portfolio!

---

### 7. Deploying to GitHub Pages
1. Initialize git (if not already done) and commit all files:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of Aakash Patil portfolio"
   ```
2. Create a repository on GitHub (e.g., `portfolio`).
3. Connect and push your code:
   ```bash
   git branch -M main
   git remote add origin https://github.com/aakash-jpg01/portfolio.git
   git push -u origin main
   ```
4. On GitHub, go to your repository **Settings** → **Pages**.
5. Under **Build and deployment** > **Branch**, select `main` branch and `/ (root)` folder.
6. Click **Save**.
7. In 1–2 minutes, your site will be live at:
   `https://aakash-jpg01.github.io/portfolio/`

---

### 8. Contact Form Integration (Optional)
To receive messages directly to your inbox:
1. Sign up for a free account at [Formspree](https://formspree.io).
2. Create a form and copy your endpoint URL (e.g. `https://formspree.io/f/xbjnqwe`).
3. In `js/main.js`, uncomment and insert your Formspree URL under `contactForm.addEventListener('submit', ...)`.

---

## 🔒 Security Summary
- **Public visitors**: Can only send `GET` requests (read-only).
- **Admin portal**: Protected by Firebase Google OAuth and Cloud Firestore security rules.
- Non-owner users who attempt to log in are instantly flagged with an "Access Denied" shield and signed out.
