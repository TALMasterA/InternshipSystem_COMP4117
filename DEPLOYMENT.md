# Deployment Guide

This project uses a two-tier architecture deployed to separate Azure services.

---

## Architecture Overview

| Tier | Technology | Azure Service |
|------|-----------|---------------|
| Frontend | Vue.js 3 + Vite | Azure Static Web Apps |
| Backend | Express.js + Node.js 18 | Azure Web Apps |
| Database | MongoDB (Mongoose) | Azure Cosmos DB (MongoDB API) |

---

## Frontend Deployment — Azure Static Web Apps

### 1. Create the Azure resource

1. In the Azure Portal, create a **Static Web App** resource.
2. Connect it to the GitHub repository.
3. Set the build configuration:
   - **App location**: `frontend`
   - **Api location**: *(leave blank)*
   - **Output location**: `dist`

> ⚠️ `app_location` must be `frontend`, **not** `/`. The source code lives in the `frontend/` subfolder.

### 2. GitHub Actions workflow

The active workflow file is `.github/workflows/azure-static-web-apps-purple-flower-01be3eb00.yml`.  
It runs automatically on every push to `main`.

> Note: `.github/workflows/azure-static-web-apps.yml` is kept as a disabled/superseded workflow to avoid duplicate deployments.

Key settings in the workflow:
```yaml
app_location: "frontend/dist"
skip_app_build: true
```

### 3. Environment variables (production)

In the Azure Static Web Apps portal under **Configuration**, add:
```
VITE_API_BASE_URL=https://your-backend-app.azurewebsites.net
```

---

## Backend Deployment — Azure Web Apps

### 1. Create the Azure resource

1. In the Azure Portal, create a **Web App** resource.
2. Runtime stack: **Node.js 18 LTS**
3. Choose an appropriate App Service Plan.

### 2. GitHub Actions workflow

The workflow file is at `.github/workflows/azure-webapps-node.yml`.  
It deploys the contents of `backend/` to the Azure Web App.

Required GitHub secret:
- `AZUREAPPSERVICE_PUBLISHPROFILE` — download from Azure Web Apps → **Get publish profile**

### 3. Application settings (Azure Web Apps → Configuration)

Add these environment variables in the Azure Portal:

```
NODE_ENV=production
WEBSITE_NODE_DEFAULT_VERSION=~18
PORT=8080
MONGODB_URI=<your Cosmos DB connection string>
AZURE_STORAGE_CONNECTION_STRING=<your storage connection string>
```

If you add storage as an App Service **Connection string** instead of an App Setting,
Azure may expose it with a prefix such as:
- `CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `SQLCONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `MYSQLCONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `POSTGRESQLCONNSTR_AZURE_STORAGE_CONNECTION_STRING`

The backend automatically detects these prefixed variants.

> The `MONGODB_URI` must match the format used locally in `backend/.env`.  
> Get the connection string from the Azure Cosmos DB resource → **Connection String**.
> The database segment in `MONGODB_URI` must be `Phase1FormDB`.

On startup, the backend validates user records and auto-assigns a unique 8-digit `userId` to any account missing one (or with invalid legacy values).

### 4. Cosmos DB connection (production)

The backend uses Mongoose with the following options for Cosmos DB compatibility:

```javascript
// backend/config/database.js
const options = { tlsAllowInvalidCertificates: true };
await mongoose.connect(uri, options);
```

No additional configuration is needed beyond setting `MONGODB_URI` in Application Settings.

---

## Local Development

### Prerequisites

- Node.js 18+
- `backend/.env` file with `MONGODB_URI` (see [README.md](README.md))

### Run backend

```bash
cd backend
npm install
node server.js
# Backend API: http://localhost:5002
```

### Run frontend

```bash
cd frontend
npm install
npm run dev
# Frontend: http://localhost:5173
```

The Vite dev server proxies all `/api/*` requests to `http://localhost:5002`, so no CORS setup is needed locally.

---

## Pre-Deployment Checklist

### Frontend
- [ ] `app_location: "frontend/dist"` is set in the active GitHub Actions workflow
- [ ] `VITE_API_BASE_URL` is set to the production backend URL in Azure Static Web Apps configuration
- [ ] `npm run build` completes without errors locally: `cd frontend && npm run build`

### Backend
- [ ] `MONGODB_URI` is set in Azure Web Apps Application Settings
- [ ] `NODE_ENV=production` is set
- [ ] `backend/web.config` is present (configures IIS for Node.js)
- [ ] `backend/uploads/` folder exists (or is created at startup)

### Post-deployment verification
- [ ] Frontend loads at the Static Web Apps URL
- [ ] Login works with test credentials
- [ ] API calls succeed (check browser Network tab)
- [ ] File upload works (contract submission)
- [ ] Phase 1 and Phase 2 uploaded files can be opened from PO/Admin review pages
- [ ] SPA routing works (refresh any page — no 404)

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---------|-------------|-----|
| Frontend deploys but shows blank/404 | Wrong `app_location` | Set `app_location: "frontend/dist"` in the active SWA workflow |
| API calls fail in production | Wrong API URL | Set `VITE_API_BASE_URL` in SWA configuration |
| Backend fails to start | Missing `MONGODB_URI` | Add `MONGODB_URI` to App Service Application Settings |
| `MongoServerError: SSL` | TLS cert issue | `tlsAllowInvalidCertificates: true` is already set in `config/database.js` |
| File upload fails | Missing `uploads/` folder | Add startup script to create the folder, or handle in code |
| File upload fails with "Azure Blob storage is required for document uploads." | Storage connection string key not set in Web App configuration | Set `AZURE_STORAGE_CONNECTION_STRING` as an App Setting, or set App Service Connection string name to `AZURE_STORAGE_CONNECTION_STRING` so runtime provides prefixed variants like `CUSTOMCONNSTR_*` or `SQLAZURECONNSTR_*` |
| SPA route returns 404 on refresh | Missing rewrite rule | Check `frontend/staticwebapp.config.json` has the `/*` → `/index.html` fallback |

### Viewing logs

- **Frontend**: Azure Static Web Apps → Functions → Monitor (for any SSR/function logs)
- **Backend**: Azure Web Apps → Log stream *(enable Application Logging first)*

---

## File Reference

| File | Purpose |
|------|---------|
| `frontend/staticwebapp.config.json` | SPA routing rules for Azure Static Web Apps |
| `backend/web.config` | IIS/Node.js config for Azure Web Apps |
| `.github/workflows/azure-static-web-apps-purple-flower-01be3eb00.yml` | Active frontend CI/CD pipeline |
| `.github/workflows/azure-static-web-apps.yml` | Disabled legacy frontend CI/CD workflow |
| `.github/workflows/azure-webapps-node.yml` | Backend CI/CD pipeline |
| `backend/.env.example` | Template for local environment variables |
| `backend/config/database.js` | Mongoose connection with Cosmos DB options |
