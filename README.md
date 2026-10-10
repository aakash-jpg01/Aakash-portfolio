# 🚀 Aakash Patil — Developer Portfolio & Admin System

A clean, modern, single-page portfolio website with a **public visitor view** and a **private owner admin panel** powered by Firebase Authentication (Google sign-in) and Cloud Firestore.

Built with clean **HTML, CSS, and vanilla JavaScript (ES modules)**.

---

## ✨ Features

1. **Light / Dark / System theme engine**:
   - Follows your device theme automatically.
   - Live updates if your device theme changes while the site is open.
   - No white flash when opening the site.
   - Built with CSS variables.
2. **Hero section**:
   - Typing effect for your roles.
   - Clean profile circle showing your initials "AP" when no photo is uploaded, or your uploaded photo.
   - Social links for GitHub, LinkedIn, and Email using inline SVG icons that always show clearly.
   - Direct download button for your resume (`assets/Aakash_Patil_Resume.pdf`).
3. **Projects with multi-category filters**:
   - Filter by real categories: `All`, `Web`, `AI`, `IoT`, and any custom category.
   - Projects can belong to more than one group (for example, Meridian is in both Web and AI).
   - Filter buttons are built dynamically and only show categories that are in use.
4. **Certificate viewer**:
   - Small cards in the education section.
   - Clicking a card smoothly opens a details panel below the cards.
   - Shows the certificate picture, who gave it, the date, and a "Verify certificate" button.
   - Keyboard friendly: press Enter or Space to open, Esc to close.
5. **Private owner admin panel (`admin.html`)**:
   - Protected with Google sign-in. Only `patilaakash0081@gmail.com` can log in.
   - Non-owner visitors receive an "Access denied" notice and are signed out.
   - **Profile photo tool**: Choose JPG or PNG. The browser resizes it to max 400x400 (under 150 KB) so you do not need paid Firebase Storage!
   - **Certificates editor**: Add certificates with images (resized up to 1200px, under 500 KB) and verify links. Saved in their own Firestore documents under `certificates`.
   - **Custom sections builder**: Click "Add new section" in the sidebar to create sections like "Hobbies" or "Volunteering" with multiple layouts (paragraph, cards, list, timeline, gallery).
   - **Show / Hide switches**: Turn any section on or off with a single click.
   - **Add new item**: Easily add new skills, projects, experience, achievements, and education.
   - **Backup & Reset**: Export everything as a JSON file or reset to default text anytime.
6. **Simple English and sentence case**:
   - Plain words without confusing jargon.

---

## 📁 File Structure

```
portfolio/
├── index.html              # Public portfolio page
├── admin.html              # Private owner admin panel
├── firestore.rules         # Security rules for Cloud Firestore
├── README.md               # Instructions and documentation
├── css/
│   └── style.css           # Styling, colors, and responsive layout
├── js/
│   ├── firebase-config.js  # Firebase setup and your owner email
│   ├── data.js             # Default portfolio information
│   ├── main.js             # Public page logic and theme switcher
│   └── admin.js            # Admin panel logic, photo compression, and forms
└── assets/
    ├── Aakash_Patil_Resume.pdf # Resume PDF
    └── profile.svg         # Fallback graphic
```

---

## 🛠️ Step-by-Step Setup Guide

### 1. Create a free Firebase project
1. Visit the [Firebase Console](https://console.firebase.google.com/) and log in with your Google account.
2. Click **Add project** and choose a name (for example, `aakash-portfolio`).
3. Click **Continue** and create the project (Google Analytics is not required).
4. On your project home page, click the **Web icon (`</>`)** to add a web app.
5. Give it a nickname and click **Register app**.
6. Copy the values from `firebaseConfig`.

---

### 2. Add your keys to the project
Open `js/firebase-config.js` and paste your project values:
```javascript
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "your-portfolio.firebaseapp.com",
  projectId: "your-portfolio",
  storageBucket: "your-portfolio.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};

export const OWNER_EMAIL = "patilaakash0081@gmail.com";
```

---

### 3. Turn on Google sign-in
1. In the Firebase Console, go to **Build** → **Authentication**.
2. Click **Get started**.
3. Under **Sign-in method**, choose **Google**.
4. Turn on the **Enable** toggle, choose your email as the support email, and click **Save**.
5. Under **Settings** → **Authorized domains**, make sure `localhost` and your GitHub Pages domain (for example `aakash-jpg01.github.io`) are listed.

---

### 4. Create Firestore and deploy security rules
1. In the Firebase Console, go to **Build** → **Firestore Database**.
2. Click **Create database**.
3. Choose a region near you (for example, `asia-south1` Mumbai) and select **Start in production mode**.
4. Once the database is ready, click the **Rules** tab at the top.
5. Replace everything in the editor with this code:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is the authenticated owner
    function isOwner() {
      return request.auth != null && 
             request.auth.token.email == "patilaakash0081@gmail.com";
    }

    // Main portfolio document
    match /portfolio/{docId} {
      allow read: if true;
      allow write: if isOwner();
    }

    // Certificates collection
    match /certificates/{certId} {
      allow read: if true;
      allow write: if isOwner();
    }

    // Custom sections collection
    match /customSections/{sectionId} {
      allow read: if true;
      allow write: if isOwner();
    }

    // All other collections and documents
    match /{document=**} {
      allow read: if true;
      allow write: if isOwner();
    }
  }
}
```
6. Click **Publish**.

---

### 5. How to add a new certificate
1. Open `admin.html` in your browser.
2. Sign in with `patilaakash0081@gmail.com`.
3. In the sidebar, click **Certifications**.
4. Click **+ Add new certificate**.
5. Type the certificate name, who gave it (e.g. Microsoft), and optional date.
6. Click **Choose photo** to pick a JPG or PNG from your computer. The photo is automatically resized in your browser to under 500 KB.
7. Paste an optional verify link (or Google Drive link).
8. Click **Save certificate**.
9. On your public site, clicking the card will now open the viewer panel below the cards!

---

### 6. How to add a custom section (like Hobbies or Volunteering)
1. Open `admin.html` and sign in.
2. In the sidebar, click **+ Add new section**.
3. Type the section name (e.g. "Hobbies") and choose a layout:
   - Text paragraph
   - Cards
   - Simple list
   - Timeline
   - Image gallery
4. Choose whether to show it in the top navbar.
5. Click **Create section**.
6. Click **Add new item** to add content with title, description, and optional photo.

---

### 7. Deploy to GitHub Pages
1. Commit all files to git:
   ```bash
   git add .
   git commit -m "Update portfolio with certificate viewer and custom sections"
   ```
2. Push to your GitHub repository:
   ```bash
   git remote add origin https://github.com/aakash-jpg01/portfolio.git
   git branch -M main
   git push -u origin main
   ```
3. In GitHub, go to your repository **Settings** → **Pages**.
4. Under **Branch**, select `main` and `/ (root)` folder.
5. Click **Save**. Your site will be online in about 1 minute!
