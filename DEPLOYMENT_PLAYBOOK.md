# 🚀 AgriVault Deployment Playbook
## From Zero to Live System

---

## Phase 1: GitHub Repository (5 minutes)

### 1.1 Create the Repo
1. Go to https://github.com/new
2. Name: `agrivault-sl`
3. Description: `Agricultural Warehouse Management Platform — Sierra Leone`
4. Visibility: **Private**
5. **UNCHECK** all boxes (no README, no .gitignore, no license)
6. Click **Create repository**

### 1.2 Push Your Code
```bash
# Open terminal in the agrivault-system folder
cd /path/to/agrivault-system

git init
git add .
git commit -m "Initial commit: AgriVault SL system"

# Replace YOUR_USERNAME with your actual GitHub username
git remote add origin https://github.com/YOUR_USERNAME/agrivault-sl.git
git branch -M main
git push -u origin main
```

### 1.3 Verify
- Refresh your GitHub repo page
- You should see all files: `apps/`, `docker-compose.yml`, `README.md`, etc.

---

## Phase 2: Neon Database (10 minutes)

### 2.1 Create Account
1. Go to https://neon.tech
2. Sign up with GitHub (fastest)
3. Verify email

### 2.2 Create Project
1. Click **New Project**
2. Name: `agrivault-sl`
3. Region: Choose closest to Sierra Leone (e.g., `US East`)
4. Click **Create Project**

### 2.3 Get Connection String
1. In your Neon dashboard, click **Connection Details**
2. Copy the **Connection string** (starts with `postgresql://`)
3. It looks like:
   ```
   postgresql://agrivault:password@ep-xxx.us-east-1.aws.neon.tech/agrivault_sl?sslmode=require
   ```

### 2.4 Add to GitHub Secrets
1. Go to your GitHub repo → **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**
3. Name: `DATABASE_URL`
4. Value: Paste your Neon connection string
5. Click **Add secret**

Also add:
- `NEON_PROJECT_ID` (from Neon dashboard URL)
- `NEON_API_KEY` (from Neon → Settings → API Keys)

---

## Phase 3: Run Database Migrations (5 minutes)

### 3.1 Local (First Time)
```bash
cd agrivault-system/apps/api

# Create .env from example
cp .env.example .env

# Edit .env - replace DATABASE_URL with your Neon string
# Use nano, vim, or any text editor
nano .env
```

### 3.2 Install & Run
```bash
# From agrivault-system root
npm install

# Run migrations
cd apps/api
npm install
npm run db:migrate

# Seed reference data (districts, crops, grade tiers)
npm run db:seed
```

### 3.3 Verify Tables
In Neon dashboard → **SQL Editor**, run:
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' ORDER BY table_name;
```
You should see: `agents`, `crop_types`, `districts`, `farmers`, `financial_ledger`, `grade_tiers`, `intake_receipts`, `ledger_accounts`, `momo_transactions`, `warehouses`

---

## Phase 4: Deploy API (Choose One)

### Option A: Railway (Easiest)
1. Go to https://railway.app
2. Sign up with GitHub
3. Click **New Project** → **Deploy from GitHub repo**
4. Select `agrivault-sl`
5. Railway auto-detects the Dockerfile
6. Add environment variables from your `.env`
7. Click **Deploy**

### Option B: Render
1. Go to https://render.com
2. **New Web Service** → **Build and deploy from a Git repository**
3. Select `agrivault-sl`
4. Set:
   - **Root Directory:** `apps/api`
   - **Runtime:** Docker
   - **Plan:** Starter ($7/month)
5. Add environment variables
6. Click **Create Web Service**

### Option C: Fly.io
```bash
# Install flyctl
curl -L https://fly.io/install.sh | sh

# Login
fly auth login

# Launch
cd apps/api
fly launch --name agrivault-api

# Set secrets
fly secrets set DATABASE_URL="your-neon-url"
fly secrets set JWT_SECRET="your-secret"
# ... etc

# Deploy
fly deploy
```

---

## Phase 5: Deploy Portal to Cloudflare (10 minutes)

### 5.1 Setup
```bash
cd apps/portal

# Install dependencies
npm install

# Install Wrangler globally
npm install -g wrangler

# Login to Cloudflare
npx wrangler login
# This opens a browser tab — click "Allow"
```

### 5.2 Configure
Create `apps/portal/wrangler.toml`:
```toml
name = "agrivault-portal"
main = ".open-next/worker.js"
compatibility_date = "2026-08-01"
compatibility_flags = ["nodejs_compat"]

[vars]
NEXT_PUBLIC_API_URL = "https://your-api-url.com/api/v1"
NEXT_PUBLIC_SOCKET_URL = "wss://your-api-url.com"

[[kv_namespaces]]
binding = "NEXT_INC_CACHE_KV"
id = "your-kv-namespace-id"
```

### 5.3 Deploy
```bash
npm run deploy
# Or: npx opennextjs-cloudflare && wrangler deploy
```

Your portal will be live at: `https://agrivault-portal.YOUR_SUBDOMAIN.workers.dev`

---

## Phase 6: Mobile App Build (15 minutes)

### 6.1 Setup EAS (Expo Application Services)
```bash
cd apps/mobile

# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Configure project
eas init

# Build for Android
eas build --platform android --profile preview
```

### 6.2 Download APK
- EAS will send you a download link
- Install on Android devices for field testing

---

## Phase 7: Configure GitHub Actions Secrets

Go to your repo → **Settings** → **Secrets and variables** → **Actions**

Add these secrets:

| Secret Name | Value |
|-------------|-------|
| `DATABASE_URL` | Your Neon connection string |
| `NEON_PROJECT_ID` | From Neon dashboard |
| `NEON_API_KEY` | From Neon → API Keys |
| `JWT_SECRET` | Generate: `openssl rand -hex 32` |
| `CLOUDFLARE_API_TOKEN` | From Cloudflare → My Profile → API Tokens |
| `RAILWAY_TOKEN` | From Railway → Tokens (if using Railway) |
| `GITHUB_TOKEN` | Auto-provided by GitHub |

---

## Phase 8: Test the Live System

### 8.1 API Health Check
```bash
curl https://your-api-url.com/api/v1/health
# Should return: { "status": "ok" }
```

### 8.2 Create First Intake (via Swagger)
1. Go to `https://your-api-url.com/api/docs`
2. Click **Auth** → `POST /auth/login`
3. Login with seeded agent credentials
4. Try **Intake** → `POST /intake`
5. Fill in test data and execute

### 8.3 View in Portal
1. Go to your Cloudflare portal URL
2. Login with investor/buyer credentials
3. You should see the intake appear in real-time

---

## 🎯 Success Checklist

- [ ] GitHub repo created and code pushed
- [ ] Neon database created and migrated
- [ ] API deployed and responding to health checks
- [ ] Portal deployed and loading
- [ ] Mobile app built and installable
- [ ] GitHub Actions running (green checkmarks)
- [ ] First test intake created successfully
- [ ] Real-time updates working (portal shows new intake)

---

## 🆘 Troubleshooting

### "Cannot connect to database"
- Check `DATABASE_URL` is correct
- Ensure `sslmode=require` is in the URL for Neon
- Verify IP allowlist in Neon dashboard

### "Build fails on GitHub Actions"
- Check all secrets are added correctly
- Ensure `package-lock.json` is committed
- Check Node.js version matches (20+)

### "Portal shows CORS errors"
- Add your portal domain to `CORS_ORIGINS` in API env
- Format: `https://agrivault-portal.your-subdomain.workers.dev`

---

*Questions? Check the README.md in your repo for detailed docs.*
