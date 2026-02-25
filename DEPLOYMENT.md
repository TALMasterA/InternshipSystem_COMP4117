# Azure 部署指南

本專案採用二層架構，分別部署前端和後端到不同的 Azure 服務。

## 架構概覽

- **前端**: Vue.js + Vite → Azure Static Web Apps
- **後端**: Express.js → Azure Web Apps

## 前端部署 (Azure Static Web Apps)

### 1. 建立 Azure Static Web Apps 資源

1. 在 Azure Portal 建立 Static Web Apps 資源
2. 連接到您的 GitHub 儲存庫
3. 設定建置配置：
   - **App location**: `/`
   - **Api location**: `` (留空)
   - **Output location**: `dist`

### 2. 環境變量設定

在 Azure Static Web Apps 的 Configuration 中設定：

```
VITE_API_BASE_URL=https://your-backend-app.azurewebsites.net
VITE_APP_ENV=production
```

### 3. GitHub Actions

系統會自動建立 GitHub Actions workflow，或使用提供的 `.github/workflows/azure-static-web-apps.yml`。

## 後端部署 (Azure Web Apps)

### 1. 建立 Azure Web Apps 資源

1. 在 Azure Portal 建立 Web App 資源
2. 選擇 Runtime stack: Node.js 18 LTS
3. 選擇適當的 App Service Plan

### 2. 部署設定

#### 方式一：GitHub Actions (推薦)

1. 在 Azure Web Apps 的 Deployment Center 設定 GitHub Actions
2. 使用提供的 `.github/workflows/azure-webapps-node.yml`
3. 設定必要的 Secrets：
   - `AZUREAPPSERVICE_PUBLISHPROFILE`: 從 Azure Web Apps 下載的發佈配置檔

#### 方式二：手動部署

```bash
# 準備後端檔案
cp package-backend.json package.json
npm install --production

# 壓縮檔案
zip -r backend-deploy.zip server.js package.json web.config data/ uploads/

# 上傳到 Azure Web Apps
```

### 3. 應用程式設定

在 Azure Web Apps 的 Configuration > Application settings 中設定：

```
NODE_ENV=production
WEBSITE_NODE_DEFAULT_VERSION=~18
PORT=8080
```

## 本機開發

### 前端開發

```bash
npm install
npm run dev
```

前端會在 `http://localhost:5173` 運行，API 請求會代理到後端。

### 後端開發

```bash
# 複製後端 package.json
cp package-backend.json package.json
npm install
node server.js
```

後端會在 `http://localhost:5002` 運行。

## 環境變量

### 前端環境變量

- `.env`: 開發環境配置
- `.env.production`: 生產環境配置
- `.env.example`: 範例檔案

### 後端環境變量

後端可以通過 Azure Web Apps 的 Application Settings 或環境變量檔案設定。

## 檔案結構

```
├── src/                     # 前端原始碼
├── dist/                    # 前端建置輸出
├── server.js                # 後端伺服器
├── package.json             # 前端依賴
├── package-backend.json     # 後端依賴
├── staticwebapp.config.json # Azure Static Web Apps 配置
├── web.config               # Azure Web Apps 配置
└── .github/workflows/       # GitHub Actions workflows
```

## 部署檢查清單

### 前端部署前
- [ ] 更新 `.env.production` 中的 API URL
- [ ] 確認 `staticwebapp.config.json` 配置正確
- [ ] 執行 `npm run build` 測試建置

### 後端部署前
- [ ] 確認 `package-backend.json` 包含所有必要依賴
- [ ] 測試 `server.js` 在生產環境設定下運行
- [ ] 確認 `web.config` 配置正確
- [ ] 檢查檔案上傳路徑和權限

### 部署後測試
- [ ] 前端頁面正常載入
- [ ] API 端點可以正常調用
- [ ] 檔案上傳功能正常
- [ ] 路由和導航正常運作

## 故障排除

### 常見問題

1. **CORS 錯誤**: 檢查後端 CORS 配置是否包含前端域名
2. **API 調用失敗**: 確認前端的 API URL 設定正確
3. **檔案上傳失敗**: 檢查 Azure Web Apps 的檔案系統權限
4. **路由 404 錯誤**: 確認 `staticwebapp.config.json` 的路由配置

### 日誌查看

- **前端**: Azure Static Web Apps > Functions > Monitor
- **後端**: Azure Web Apps > Log stream 或 Application Insights

## 成本優化建議

1. 使用 Azure Static Web Apps 的免費層用於前端
2. 後端選擇適當大小的 App Service Plan
3. 設定自動縮放以應對流量變化
4. 定期檢查和清理不必要的資源
