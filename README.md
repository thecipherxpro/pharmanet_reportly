# Pharmanet Reportly

Pharmanet Reportly is a production-ready Windows desktop application for pharmacy incident reporting in Ontario community pharmacies. Built with Electron + React, it allows pharmacy staff and managers to create medication incident reports, manage records, generate PDFs, and sync data with a Neon PostgreSQL database.

## Features

- **Secure Authentication** - Email/password signup and login with strong validation
- **Incident Reporting** - Structured forms for medication incidents and near misses
- **Draft Management** - Save drafts locally and sync to cloud when online
- **PDF Export** - Generate formal PDF reports from incidents
- **Dashboard & Analytics** - Overview of incidents, near misses, and recent activity
- **Admin Panel** - Pharmacy admins can manage reports and pharmacy profile
- **Local Storage** - Electron-safe storage for drafts, settings, and exports
- **Windows Installer** - Build a distributable .exe installer

## Tech Stack

- **Electron** - Desktop shell
- **React** - Frontend UI
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **Express** - API backend
- **Neon PostgreSQL** - Cloud database
- **Electron Builder** - Windows packaging

## Prerequisites

- Node.js 18+
- A Neon PostgreSQL database
- Windows (for building the installer)

## Setup

### 1. Clone and Install

```bash
cd pharmanet-reportly
npm install
cd server && npm install && cd ..
```

### 2. Create Neon Database

1. Create a project at [Neon](https://neon.tech)
2. Copy the connection string
3. Run the schema: In the Neon SQL Editor, execute the contents of `server/src/db/schema.sql`

### 3. Configure Environment

**Root (for the Electron app):**
```bash
cp .env.example .env
# Edit .env and set VITE_API_URL (e.g. http://localhost:3001 for dev)
```

**Server:**
```bash
cd server
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET
```

### 4. Run in Development

**Terminal 1 - API server:**
```bash
npm run server:dev
```

**Terminal 2 - Electron app:**
```bash
npm run dev
```

The app will open in an Electron window and connect to the local API.

## Building the Windows Installer

### Development build (connects to localhost API)
```bash
npm run electron:build
```
Uses `VITE_API_URL` from `.env` (default: http://localhost:3001). The installed app will only connect to the database if you run the API server locally.

### Production build (connects to cloud DB when installed app opens)

1. **Deploy the API** to Railway, Render, or Fly.io:
   - Connect your repo or deploy the `server/` folder
   - Set `DATABASE_URL` (Neon connection string) and `JWT_SECRET` in the platform environment variables
   - Note the deployed API URL (e.g. `https://pharmanet-api.railway.app`)

2. **Create `.env.production`** in the project root:
   ```bash
   cp .env.production.example .env.production
   # Edit .env.production and set:
   VITE_API_URL=https://your-deployed-api-url.com
   ```

3. **Build the installer**:
   ```bash
   npm run electron:build
   ```
   Vite uses `.env.production` during `vite build`, so the API URL is baked into the app.

4. **Output:** `dist/Pharmanet Reportly Setup X.X.X.exe`

The installed app will connect to your deployed API (and Neon database) when users open it.

## Project Structure

```
pharmanet-reportly/
├── electron/           # Electron main process
│   ├── main.ts
│   ├── preload.ts
│   └── ipc-handlers.ts
├── server/             # Express API (deploy separately for production)
│   └── src/
├── src/                # React frontend
│   ├── pages/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   └── lib/
├── build/              # App icon (add icon.ico for custom icon)
└── dist/               # Build output
```

## Production Deployment

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for a full step-by-step Railway deployment guide, including:

- Generating a strong JWT secret (`npm run generate:jwt`)
- Configuring Railway (root directory, env vars)
- Building the production installer

## Security

- Passwords are hashed with bcrypt (cost 12)
- JWT tokens for session management
- Context isolation and no Node exposure in the renderer
- All database access happens server-side
- CORS and input validation on the API

## License

MIT
