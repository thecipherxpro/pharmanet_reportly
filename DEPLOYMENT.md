# Pharmanet Reportly – Railway Deployment Guide

Step-by-step instructions to deploy the API to Railway and build the production Electron installer.

---

## 1. Generate a Strong JWT Secret

Run from the project root:

```bash
cd server
npm run generate:jwt
```

Copy the 64-character hex string (e.g. `a1b2c3d4e5f6...`). You will use it in step 4.

---

## 2. Prepare Your Neon Database

1. Ensure your Neon project is created and the schema is applied.
2. In the Neon dashboard, copy your **connection string** (e.g. `postgresql://user:pass@host/db?sslmode=require`).

---

## 3. Create a Railway Project

1. Go to [railway.app](https://railway.app) and sign in.
2. Click **New Project**.
3. Choose **Deploy from GitHub repo** (or **Empty Project** if you deploy manually).
4. If using GitHub, select your repository and the branch.

---

## 4. Configure the API Service

### Set Root Directory

1. Open your project on Railway.
2. Click the service (or add one with **New** > **GitHub Repo**).
3. Go to **Settings**.
4. Under **Build**, set **Root Directory** to: `server`
5. Save.

### Add Environment Variables

1. Go to the **Variables** tab.
2. Add (or use **Raw Editor** to paste):

| Variable        | Value                                                              |
|----------------|--------------------------------------------------------------------|
| `DATABASE_URL` | Your Neon connection string (from step 2)                          |
| `JWT_SECRET`   | Your JWT secret (run `npm run generate:jwt` or use your own)      |
| `PORT`         | `3001` (optional; Railway sets `PORT` by default)                 |

Railway will auto-detect Node.js and run `npm install`, `npm run build`, and `npm start`.

### Generate Public URL

1. Go to **Settings** > **Networking**.
2. Click **Generate Domain**.
3. Copy the URL (e.g. `https://pharmanet-reportly-api-production-xxxx.up.railway.app`).

---

## 5. Build the Production Electron Installer

1. Create `.env.production` in the **project root** (not in `server/`):

   ```
   VITE_API_URL=https://your-railway-domain.up.railway.app
   ```

   Replace with your actual Railway domain from step 4.3.

2. Build the installer:

   ```bash
   npm run electron:build
   ```

3. The installer will be at: `dist/Pharmanet Reportly Setup 1.0.0.exe`

---

## 6. Verify Deployment

1. Open your Railway URL in a browser: `https://your-domain.up.railway.app/health`
2. You should see: `{"status":"ok"}`
3. Install the `.exe`, open the app, and sign up. The app should connect to the deployed API and Neon database.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Build fails | Ensure **Root Directory** is `server`. |
| "Cannot connect to API" | Check `VITE_API_URL` in `.env.production` and rebuild. |
| 401 on login/signup | Verify `JWT_SECRET` is set in Railway and matches what you used. |
| DB connection errors | Verify `DATABASE_URL` in Railway matches your Neon connection string. |
