# VPhone Deployment Setup Guide

## Frontend Deployment on Vercel

### Prerequisites
- GitHub account with the vphone repository
- Vercel account (https://vercel.com)

### Step 1: Prepare Frontend for Production
1. Update `vphone/frontend/.env.production` (create if doesn't exist):
```
REACT_APP_API_URL=https://your-backend-api.onrender.com/api
```

2. Ensure `vphone/frontend/package.json` has correct build script:
```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build"
  }
}
```

### Step 2: Deploy to Vercel
1. Go to https://vercel.com/dashboard
2. Click "New Project"
3. Select your GitHub repository (leslyk29/vphone)
4. Select "vphone/frontend" as the root directory
5. Set Environment Variables:
   - Key: `REACT_APP_API_URL`
   - Value: `https://your-backend-api.onrender.com/api` (update with actual Render URL)
6. Click "Deploy"

### Step 3: Configure Vercel for React Router
1. Create `vphone/frontend/vercel.json`:
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "build",
  "routes": [
    {
      "src": "^/static/(.*)$",
      "dest": "/static/$1",
      "headers": {
        "cache-control": "public, max-age=31536000, immutable"
      }
    },
    {
      "src": "^/.*",
      "dest": "/index.html"
    }
  ]
}
```

2. Push to GitHub and redeploy

---

## Database Setup on Aiven (MySQL)

### Prerequisites
- Aiven account (https://aiven.io)

### Step 1: Create MySQL Database on Aiven

1. Go to https://console.aiven.io
2. Click "Create Service"
3. Select **MySQL** as the service type
4. Choose a cloud provider (AWS/Google Cloud/Azure)
5. Select a region
6. Choose a plan (Startup plan is sufficient for testing)
7. Name it: `vphone-db`
8. Click "Create Service"

### Step 2: Get Database Credentials

Once created, go to the service details and copy:
- **Host**: (e.g., `vphone-db-abc123.aivencloud.com`)
- **Port**: `3306` (default)
- **Username**: `avnadmin` (default)
- **Password**: (shown in credentials)
- **Database**: Create a new database named `vphone`

### Step 3: Create Database

1. In Aiven dashboard, click "Databases"
2. Click "Create database"
3. Name it: `vphone`
4. Click "Create"

---

## Backend Deployment on Render

### Prerequisites
- GitHub account
- Render account (https://render.com)
- Aiven MySQL database setup (see above)

### Step 1: Prepare Backend for Production

1. Update `vphone/backend/.env` with production values:
```
NODE_ENV=production
PORT=5000

# Database (Aiven MySQL)
DB_DIALECT=mysql
DB_HOST=vphone-db-abc123.aivencloud.com
DB_PORT=3306
DB_USER=avnadmin
DB_PASSWORD=your-aiven-password
DB_NAME=vphone

# JWT
JWT_SECRET=your-secure-secret-key-here-change-this
JWT_EXPIRES_IN=7d

# Fapshi
FAPSHI_BASE_URL=https://live.fapshi.com
FAPSHI_API_USER=your-fapshi-user
FAPSHI_API_KEY=your-fapshi-key

# Monetbil
MONETBIL_BASE_URL=https://api.monetbil.com/widget/v2.1
MONETBIL_SERVICE_KEY=your-monetbil-service-key
MONETBIL_SERVICE_SECRET=your-monetbil-service-secret

# 5Sim
FIVESIM_API_KEY=your-5sim-api-key

# App
APP_URL=https://your-backend-api.onrender.com
```

2. Create `vphone/backend/render.yaml`:
```yaml
services:
  - type: web
    name: vphone-backend
    env: node
    plan: free
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: JWT_SECRET
        generateValue: true
      - key: FAPSHI_API_USER
        sync: false
      - key: FAPSHI_API_KEY
        sync: false
      - key: MONETBIL_SERVICE_KEY
        sync: false
      - key: MONETBIL_SERVICE_SECRET
        sync: false
      - key: FIVESIM_API_KEY
        sync: false
```

3. Ensure `vphone/backend/package.json` has correct start script:
```json
{
  "scripts": {
    "start": "node src/index.js"
  }
}
```

### Step 2: Deploy to Render

1. Go to https://dashboard.render.com
2. Click "New +" > "Web Service"
3. Connect your GitHub repository (leslyk29/vphone)
4. Configure:
   - **Name**: vphone-backend
   - **Branch**: master
   - **Root Directory**: `vphone/backend` ← This is the correct path
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free (or paid for better performance)

5. Add Environment Variables in Render dashboard:
   - `NODE_ENV`: production
   - `DB_DIALECT`: mysql
   - `DB_HOST`: vphone-db-abc123.aivencloud.com (from Aiven)
   - `DB_PORT`: 3306
   - `DB_USER`: avnadmin (from Aiven)
   - `DB_PASSWORD`: (your Aiven password)
   - `DB_NAME`: vphone
   - `JWT_SECRET`: (generate a strong random key)
   - `FAPSHI_API_USER`: your-fapshi-user
   - `FAPSHI_API_KEY`: your-fapshi-key
   - `MONETBIL_SERVICE_KEY`: your-monetbil-key
   - `MONETBIL_SERVICE_SECRET`: your-monetbil-secret
   - `FIVESIM_API_KEY`: your-5sim-api-key
   - `APP_URL`: https://your-backend-api.onrender.com

6. Click "Create Web Service"

7. Wait for deployment to complete (you'll get a URL like: https://vphone-backend.onrender.com)

### Step 3: Update Frontend with Backend URL

1. Go back to Vercel project settings
2. Update Environment Variable:
   - `REACT_APP_API_URL`: https://vphone-backend.onrender.com/api
3. Redeploy by pushing a new commit or manually redeploying

---

## Post-Deployment Steps

### 1. Create Admin User
Once backend is deployed, run the admin creation script:
```bash
curl -X POST https://vphone-backend.onrender.com/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@vphone.com",
    "password": "your-secure-password"
  }'
```

Or SSH into Render and run:
```bash
node create-admin.js
```

### 2. Sync Countries and Services
1. Login to admin panel at: `https://your-vercel-url/admin`
2. Go to **Pricing** tab
3. Click **↻ Sync Countries**
4. Click **↻ Sync Services**

### 3. Test Features
- [ ] Login/Register
- [ ] Forgot Password flow
- [ ] Currency selection in Settings
- [ ] Deposit page
- [ ] Buy Number
- [ ] Orders

---

## Important Notes

### Security
- Never commit `.env` files with actual secrets
- Use strong JWT_SECRET (generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- Enable CORS in production if needed

### Database
- Using Aiven MySQL for production storage
- Connection details are in Render environment variables
- Database is automatically created on backend startup via Sequelize sync
- No manual migrations needed - Sequelize handles schema creation

### Performance
- Vercel free tier has cold starts
- Render free tier spins down after 15 minutes of inactivity
- Consider upgrading to paid plans for production

### CORS Configuration
If you get CORS errors, update `vphone/backend/src/index.js`:
```javascript
const cors = require('cors');
app.use(cors({
  origin: 'https://your-vercel-url.vercel.app',
  credentials: true
}));
```

---

## Troubleshooting

### Backend not connecting
- Check `REACT_APP_API_URL` in Vercel environment variables
- Verify backend URL is accessible: `curl https://vphone-backend.onrender.com/api/health`
- Check CORS settings in backend

### Database errors
- Check DB connection string if using PostgreSQL
- Ensure migrations run on startup
- Check logs in Render dashboard

### Services not syncing
- Verify 5Sim API key is correct
- Check Render logs: Dashboard > vphone-backend > Logs
- Manually trigger sync from Admin panel

### Cold start issues
- This is normal on free tiers
- First request may take 30+ seconds
- Consider upgrading to paid plans

---

## Environment Variables Reference

### Frontend (.env.production)
```
REACT_APP_API_URL=https://your-backend-url/api
```

### Backend (.env with Aiven MySQL)
```
NODE_ENV=production
PORT=5000

# Database (Aiven MySQL)
DB_DIALECT=mysql
DB_HOST=your-aiven-host.aivencloud.com
DB_PORT=3306
DB_USER=avnadmin
DB_PASSWORD=your-aiven-password
DB_NAME=vphone

# JWT
JWT_SECRET=your-secure-key

# Payment APIs
FAPSHI_API_USER=
FAPSHI_API_KEY=
MONETBIL_SERVICE_KEY=
MONETBIL_SERVICE_SECRET=
FIVESIM_API_KEY=

APP_URL=https://your-backend-url
```
