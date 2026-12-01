# Limit Follower — Free (₹0) Shared Deployment Guide

This setup lets you and your friend share the **same live-synced 7-account ranking table** across any phone or laptop for **₹0** (no credit card required).

## 1. Create a Free Firebase Realtime Database (₹0 Spark Plan)

1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Create a project** (stays on the free **Spark** plan).
2. In the left sidebar, open **Build → Realtime Database** → click **Create Database**.
3. Choose any region and start in **Test mode** (or set the rules below).
4. In **Project Settings (gear icon) → General → Your apps**, click the **Web (`</>`)** icon, register an app, and copy the `firebaseConfig` object.
5. Paste those values into `firebase-config.js`:
   ```js
   window.FIREBASE_CONFIG = {
     apiKey: "...",
     authDomain: "...",
     databaseURL: "https://your-project-id-default-rtdb.firebaseio.com",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```

> Tip: Leave `databaseURL` as `""` if you ever want to run offline/locally using only `localStorage`.

### Recommended Realtime Database Rules
In **Realtime Database → Rules**, you can restrict writes so only your `limit_follower` path is used:
```json
{
  "rules": {
    "limit_follower": {
      ".read": true,
      ".write": true
    }
  }
}
```

## 2. Deploy Free on GitHub Pages (₹0)

1. Create a new repository on [GitHub](https://github.com/new) (e.g. `limit-follower`).
2. Upload/push all files from this folder (`index.html`, `styles.css`, `app.js`, `firebase-config.js`).
3. Go to **Repository Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.
5. After ~30 seconds, GitHub gives you your live URL (`https://<your-username>.github.io/limit-follower/`).

Share that URL with your friend—whenever either of you updates an account via the pencil icon, the status badge shows **Cloud Synced** and both screens update live.
