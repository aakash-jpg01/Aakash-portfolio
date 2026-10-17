# 🚀 Aakash Patil — Developer Portfolio & Admin System

A clean, modern, single-page portfolio website with a **public visitor view** and a **private owner admin panel** protected with **Email and Password login** and Cloud Firestore.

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
   - **Email and Password login**: Only your 2 admin accounts can log in.
   - **Show / Hide password toggle**: Eye icon to quickly reveal or hide password while typing.
   - **Forgot password / Change password**: Sends a password reset link to the email.
   - **Session persistence**: Session ends when the browser tab closes.
   - **Auto log out after 30 minutes of inactivity**: Warns 1 minute before logging out.
   - **Profile photo tool**: Choose JPG or PNG. The browser resizes it to max 400x400 (under 150 KB) so you do not need paid Firebase Storage!
   - **Certificates editor**: Add certificates with images (resized up to 1200px, under 500 KB) and verify links.
   - **Custom sections builder**: Add custom sections like "Hobbies" or "Volunteering" with multiple layouts.
   - **Show / Hide switches**: Turn any section on or off with a single click.
   - **Backup & Reset**: Export everything as a JSON file or reset to default text anytime.

---

## 🔒 Security Summary

- **Visitors**: Can only read public content. They cannot make any changes.
- **Admin accounts**: Exactly TWO authorized user UIDs can write or edit data.
- **Real security in Firestore rules**: Database access is checked directly by Google servers using Firestore Security Rules.
- **No secrets in client code**: Passwords and secrets are never stored in JavaScript, HTML, localStorage, or Git.

---

## 🛠️ Step-by-Step Setup Guide

Follow these simple steps in your Firebase console:

### 1. Turn on Email/Password and turn off Google
1. Go to the [Firebase Console](https://console.firebase.google.com/) and open your project.
2. In the left menu, click **Build** → **Authentication**.
3. Click the **Sign-in method** tab.
4. Click **Email/Password**:
   - Turn **ON** the first toggle ("Email/Password").
   - Leave "Email link (passwordless sign-in)" **OFF**.
   - Click **Save**.
5. If Google sign-in is listed, click it, turn it **OFF**, and click **Save**.

### 2. Turn off public sign-up
1. In **Authentication**, click the **Settings** tab at the top.
2. Click **User actions**.
3. Uncheck / turn **OFF** the toggle for **Enable create (sign-up)**.
4. Click **Save**.
   > This makes sure only YOU can create accounts from the Firebase console. Nobody on the internet can register an account.

### 3. Create your 2 admin accounts
1. In **Authentication**, click the **Users** tab at the top.
2. Click the **Add user** button.
3. Type the email and password for **Admin 1** and click **Add user**.
4. Click **Add user** again.
5. Type the email and password for **Admin 2** and click **Add user**.

### 4. Copy the two UIDs and paste them in your project
Each user in the table has a column called **User UID** (a unique string of letters and numbers).
1. Copy the UID of **Admin 1**.
2. Copy the UID of **Admin 2**.
3. Open `js/firebase-config.js` and paste them into `ADMIN_UIDS`:
   ```javascript
   export const ADMIN_UIDS = [
     "PASTE_ADMIN_1_UID_HERE",
     "PASTE_ADMIN_2_UID_HERE"
   ];
   ```
4. Also open `firestore.rules` and paste the same two UIDs into the `isAdmin()` function:
   ```javascript
   function isAdmin() {
     return request.auth != null && 
            request.auth.uid in ["PASTE_ADMIN_1_UID_HERE", "PASTE_ADMIN_2_UID_HERE"];
   }
   ```

### 5. Publish the Firestore security rules
1. In the Firebase console, go to **Build** → **Firestore Database**.
2. Click the **Rules** tab at the top.
3. Paste the entire content of `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Check if user is one of the two authorized admins
    function isAdmin() {
      return request.auth != null && 
             request.auth.uid in ["PASTE_ADMIN_1_UID_HERE", "PASTE_ADMIN_2_UID_HERE"];
    }

    // Everyone can view portfolio content, only the two admins can write
    match /{document=**} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```
4. Click **Publish**.

---

### 6. Tips for strong passwords
- Use at least **12 characters**.
- Combine lowercase letters, uppercase letters, numbers, and symbols.
- Use a **different password** for each of the two accounts.
- Do not reuse passwords that you use on other sites.
- Never write down passwords in code, comments, or public repositories.

---

### 7. How to test with a non-admin account
1. In the Firebase console under **Authentication** → **Users**, you can temporarily create a third user (e.g. `testuser@example.com`).
2. Do **not** add this third user's UID to `ADMIN_UIDS` or `firestore.rules`.
3. Go to `admin.html` and log in with this third user.
4. You will see:
   - The site immediately blocks access and shows: **"Access denied. This account does not have admin permissions."**
   - The user is signed out right away.
   - If they try to write to Firestore directly, Google servers reject the request because their UID is not in the security rules.
5. Delete the test user in the Firebase console when you are done.

---

### 8. Deploy to GitHub Pages
1. Make sure your changes are committed:
   ```bash
   git add .
   git commit -m "Switch admin login to email and password with two admin UIDs"
   ```
2. Push to GitHub:
   ```bash
   git push origin main
   ```
3. In GitHub, go to your repository **Settings** → **Pages**.
4. Under **Branch**, select `main` and `/ (root)` folder.
5. Click **Save**. Your site will be online in about 1 minute!
