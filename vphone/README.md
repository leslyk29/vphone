# VPhone – Virtual Phone Number SaaS

A full-stack platform to buy virtual phone numbers and receive SMS codes, powered by **5sim**, with deposits via **Fapshi** and **Monétbil** (MTN / Orange Mobile Money).

---

## 🗂 Project Structure

```
vphone/
├── backend/                  # Node.js + Express API
│   ├── src/
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # JWT auth
│   │   ├── models/           # Sequelize ORM models
│   │   ├── routes/           # API routes
│   │   ├── services/         # 5sim, Fapshi, Monetbil API clients
│   │   ├── utils/            # Cron scheduler
│   │   └── index.js          # Server entry point
│   ├── .env.example
│   └── package.json
│
└── frontend/                 # React.js SPA
    ├── src/
    │   ├── components/       # Layout, Sidebar
    │   ├── contexts/         # Auth & Theme context
    │   ├── pages/            # All UI pages
    │   ├── services/         # Axios API layer
    │   ├── App.js
    │   └── index.css
    ├── public/
    ├── .env.example
    └── package.json
```

---

## ⚙️ Backend Setup

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Required .env values
| Key | Description |
|-----|-------------|
| `DB_HOST` | MySQL/Postgres host |
| `DB_NAME` | Database name |
| `DB_USER` | Database user |
| `DB_PASSWORD` | Database password |
| `DB_DIALECT` | `mysql` or `postgres` |
| `JWT_SECRET` | Random secret string (min 32 chars) |
| `FIVESIM_API_KEY` | From https://5sim.net/settings/profile |
| `FAPSHI_API_USER` | Fapshi API username |
| `FAPSHI_API_KEY` | Fapshi API key |
| `MONETBIL_SERVICE_KEY` | Monétbil service key |
| `MONETBIL_SERVICE_SECRET` | Monétbil service secret |
| `APP_URL` | Your backend URL (for webhooks) |
| `FRONTEND_URL` | Your frontend URL (for redirects) |

### 4. Create database
```sql
CREATE DATABASE vphone_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. Run
```bash
npm run dev      # Development
npm start        # Production
```

The server auto-syncs the database schema on startup, fetches 5sim countries/prices, and starts background jobs.

---

## 🎨 Frontend Setup

### 1. Install dependencies
```bash
cd frontend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Set REACT_APP_API_URL to your backend URL
```

### 3. Run
```bash
npm start        # Development (http://localhost:3000)
npm run build    # Production build
```

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Register user |
| POST | `/api/auth/login` | — | Login, returns JWT |
| GET | `/api/auth/me` | ✓ | Get current user |

### Payments
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/payments/fapshi/initiate` | ✓ | Start Fapshi payment |
| POST | `/api/payments/fapshi/webhook` | — | Fapshi payment webhook |
| POST | `/api/payments/monetbil/initiate` | ✓ | Start Monetbil payment |
| POST | `/api/payments/monetbil/webhook` | — | Monetbil payment webhook |
| GET | `/api/payments/transactions` | ✓ | Transaction history |

### Numbers
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/numbers/countries` | ✓ | Available countries |
| GET | `/api/numbers/services/:iso` | ✓ | Services for country |
| POST | `/api/numbers/buy` | ✓ | Buy number |
| GET | `/api/numbers/orders` | ✓ | List orders |
| GET | `/api/numbers/orders/:id` | ✓ | Order detail + SMS |
| GET | `/api/numbers/orders/:id/sms` | ✓ | Refresh SMS |
| POST | `/api/numbers/orders/:id/cancel` | ✓ | Cancel + refund |

### Admin
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/admin/stats` | admin | Platform stats |
| GET | `/api/admin/users` | admin | All users |
| PUT | `/api/admin/users/:id/balance` | admin | Adjust balance |
| PUT | `/api/admin/users/:id/toggle` | admin | Enable/disable user |
| GET | `/api/admin/settings` | admin | Get settings |
| PUT | `/api/admin/settings` | admin | Update settings (markup %) |
| GET | `/api/admin/deposits` | admin | All deposits |
| PUT | `/api/admin/countries/:iso/toggle` | admin | Enable/disable country |
| PUT | `/api/admin/services/:code/toggle` | admin | Enable/disable service |

---

## 🗄 Database Schema

```
users           — id, email, password, balance, role, isActive
transactions    — id, userId, amount, method, status, reference, externalRef, metadata
orders          — id, userId, fivesimOrderId, country, service, number, price, costPrice, status, expiresAt
sms_messages    — id, orderId, sender, message, code, receivedAt
countries       — id, name, iso, prefix, isEnabled
services        — id, name, code, isEnabled
prices          — id, countryIso, serviceCode, cost, costUsd, count
settings        — key, value
```

---

## 🔄 Background Jobs

| Job | Interval | Description |
|-----|----------|-------------|
| 5sim sync | Every 10 min | Sync countries & prices |
| SMS polling | Every 15 sec | Poll pending orders for new SMS |
| Expiry check | Every 1 min | Auto-expire timed-out orders |

---

## 💰 Payment Webhooks

### Fapshi
- Configure webhook URL in Fapshi dashboard: `https://yourbackend.com/api/payments/fapshi/webhook`
- Payload: `{ transId, status: "SUCCESSFUL"|"FAILED", externalId }`

### Monetbil
- Configure notify URL: `https://yourbackend.com/api/payments/monetbil/webhook`
- Payload: `{ payment_status: "1"|"0", payment_ref, item_ref, amount }`

Both webhooks automatically credit user balance upon success — no manual approval needed.

---

## 🚀 Production Deployment

### Backend (e.g. Railway, Render, VPS)
```bash
# Build and start
NODE_ENV=production npm start
```

### Frontend (e.g. Vercel, Netlify)
```bash
npm run build
# Deploy the /build directory
```

### NGINX reverse proxy (VPS)
```nginx
server {
    server_name api.yourdomain.com;
    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Create first admin user
```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@yourdomain.com';
```

---

## 🔐 Security Checklist
- [x] JWT authentication on all protected routes
- [x] Rate limiting (200/15min global, 30/15min for auth)
- [x] Helmet.js security headers
- [x] Input validation with express-validator
- [x] Passwords hashed with bcrypt (12 rounds)
- [x] API keys stored in .env (never hardcoded)
- [x] SQL injection prevented via Sequelize ORM
- [x] Webhook idempotency (duplicate webhook calls ignored)
- [x] Balance deduction in database transactions (prevents double-spend)

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6 |
| Styling | Pure CSS with CSS variables (no framework) |
| Backend | Node.js, Express.js |
| Database | MySQL / PostgreSQL (via Sequelize ORM) |
| Auth | JWT (jsonwebtoken) |
| Jobs | node-cron |
| HTTP | Axios |
| Security | Helmet, express-rate-limit, bcryptjs |

---

## 📝 Notes

- **No withdrawal system** — users can only deposit and spend. Designed by specification.
- The system uses **XAF (CFA Franc)** as the currency unit for balances and display.
- 5sim prices are in RUB internally; you may want to add a currency conversion layer for accurate USD/XAF pricing.
- For production, consider adding Redis for caching 5sim prices and a proper job queue (Bull/BullMQ) instead of node-cron.
