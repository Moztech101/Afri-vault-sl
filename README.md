<!-- trigger -->
# 🌾 AgriVault SL

**Agricultural Warehouse Management & Collateralized Marketplace Platform**

Target Region: **Sierra Leone** | Status: **In Development**

---

## What This Is

AgriVault SL is a full-stack platform that:
- **Buys produce outright** from smallholder farmers at harvest (60–70% cash advances)
- **Grades quality automatically** (Grade A/B/C/Rejected per SLSB/PMB specs)
- **Issues digital warehouse receipts** usable as collateral for loans
- **Disburses payments** via Mobile Money (Orange Money / Afrimoney)
- **Connects buyers & investors** to real-time inventory via web portal

---

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Mobile App     │────▶│   NestJS API    │◄────│  Next.js Portal │
│ (React Native   │     │   (Node.js)     │     │  (Investors/    │
│  + WatermelonDB)│◄────│                 │────▶│   Buyers)       │
└─────────────────┘     └────────┬────────┘     └─────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
               ┌────────┐  ┌────────┐  ┌──────────┐
               │  Neon  │  │ Redis  │  │ Cloudflare│
               │   PG   │  │ Queue  │  │  Portal   │
               └────────┘  └────────┘  └──────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | NestJS 10 + TypeScript + TypeORM |
| **Database** | PostgreSQL 15 (Neon Serverless) + PostGIS |
| **Cache/Queue** | Redis (BullMQ) |
| **Web Portal** | Next.js 14 + Tailwind + shadcn/ui |
| **Mobile App** | React Native + WatermelonDB (Offline-First) |
| **Auth** | JWT + NextAuth.js |
| **Real-Time** | Socket.io |
| **File Storage** | AWS S3 / MinIO / Supabase Storage |
| **MoMo Payments** | Orange Money API + Afrimoney API |

---

## Project Structure

```
agrivault/
├── apps/
│   ├── api/              # NestJS REST API + WebSocket
│   ├── portal/           # Next.js investor/buyer dashboard
│   └── mobile/           # React Native field agent app
├── packages/
│   └── shared/           # Shared types & utilities
├── docker-compose.yml    # Local dev: Postgres + Redis + MinIO
└── .github/workflows/    # CI/CD pipelines
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- Git

### 1. Clone & Install
```bash
git clone https://github.com/YOUR_USERNAME/agrivault-sl.git
cd agrivault-sl
npm install
```

### 2. Start Infrastructure
```bash
docker-compose up -d
# Starts: PostgreSQL 15 + PostGIS, Redis, MinIO
```

### 3. Configure Environment
```bash
cp apps/api/.env.example apps/api/.env
# Edit .env with your values
```

### 4. Run Database Migrations
```bash
cd apps/api
npm run db:migrate
npm run db:seed
```

### 5. Start the API
```bash
npm run start:dev
# API: http://localhost:3001
# Swagger Docs: http://localhost:3001/api/docs
```

### 6. Start the Portal (new terminal)
```bash
cd apps/portal
npm install
npm run dev
# Portal: http://localhost:3000
```

---

## Deployment

### Database → Neon
```bash
# 1. Create project at neon.tech
# 2. Copy connection string to DATABASE_URL in .env
# 3. Run migrations
npm run db:migrate
```

### API → Railway / Render / Fly.io
```bash
# Push to GitHub → Connect repo to platform → Auto-deploy
# Or use Docker:
docker build -t agrivault-api ./apps/api
docker push ghcr.io/YOUR_USERNAME/agrivault-api
```

### Portal → Cloudflare Pages
```bash
cd apps/portal
npm install
npx wrangler login
npm run deploy
```

### Mobile → EAS Build (Expo)
```bash
cd apps/mobile
npx eas build --platform android
```

---

## Environment Variables

Create `apps/api/.env`:

```env
# App
NODE_ENV=development
PORT=3001

# Database (Local)
DATABASE_URL=postgresql://agrivault:agrivault_dev@localhost:5432/agrivault_sl

# Database (Production - Neon)
# DATABASE_URL=postgresql://user:pass@ep-xxx.neon.tech/agrivault_sl?sslmode=require

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=8h

# Mobile Money
ORANGE_MONEY_BASE_URL=https://api.orange.com
ORANGE_MONEY_CLIENT_ID=xxx
ORANGE_MONEY_CLIENT_SECRET=xxx

AFRIMONEY_BASE_URL=https://api.africell.sl
AFRIMONEY_API_KEY=xxx

# File Storage
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=agrivault-intake-photos
S3_ACCESS_KEY=agrivault
S3_SECRET_KEY=agrivault_dev

# Collateral Registry
COLLATERAL_REGISTRY_URL=https://registry.bankofsierraleone.gov.sl/api
COLLATERAL_REGISTRY_API_KEY=xxx
```

---

## API Documentation

Once the API is running, full OpenAPI 3.0 docs are available at:
- **Local:** http://localhost:3001/api/docs
- **Production:** https://api.yourdomain.com/api/docs

### Key Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /api/v1/auth/login` | Agent authentication |
| `POST /api/v1/intake` | Create warehouse intake receipt |
| `POST /api/v1/intake/grading/calculate` | Calculate produce grade |
| `POST /api/v1/intake/payout/preview` | Preview financial payout |
| `GET /api/v1/inventory` | List inventory (investor/buyer) |
| `POST /api/v1/momo/disburse` | Mobile Money disbursement |
| `POST /api/v1/collateral/register` | Register receipt as collateral |
| `POST /api/v1/sync/batch` | Offline sync from mobile devices |

---

## Business Logic: Payout Formula

```
Total Weight = Number of Bags × Weight per Bag
Gross Value = Total Weight × Market Price × Grade Multiplier
Net Value = Gross Value − Input Costs − Outstanding Fees
Cash Advance = Net Value × Advance Rate% (default 65%)
Balance = Net Value − Cash Advance
```

**Grade Multipliers:**
- Grade A (Premium): 1.00
- Grade B (Standard): 0.85
- Grade C (Discounted): 0.65
- Rejected: 0.00

---

## Contributing

This is a private project. For access, contact the project maintainers.

---

## License

Proprietary — All rights reserved.

---

*Built for Sierra Leone's agricultural future.* 🌱
