# 實習系統前端

基於 Vue.js 3 + Vite 的前端應用程式，部署到 Azure Static Web Apps。

## 開發環境設定

```bash
# 安裝依賴
npm install

# 啟動開發服務器 (http://localhost:5173)
npm run dev

# 建置生產版本
npm run build

# 預覽生產版本
npm run preview
```

## 環境變數

複製 `.env.example` 到 `.env` 並配置：

```bash
cp .env.example .env
```

主要環境變數：

- `VITE_API_BASE_URL`: 後端 API 基礎 URL
- `VITE_APP_ENV`: 應用環境 (development/production)

## 部署

### Azure Static Web Apps

1. 推送代碼到 GitHub
2. GitHub Actions 會自動觸發建置和部署
3. 配置檔案：`staticwebapp.config.json`

### 本地建置測試

```bash
npm run build
npm run preview
```

## 專案結構

```
src/
├── components/          # Vue 組件
│   ├── Login.vue
│   ├── StudentDashboard.vue
│   ├── PODashboard.vue
│   └── ...
├── config/             # 配置檔案
│   └── api.js          # API 配置
├── App.vue             # 根組件
├── main.js            # 應用入口
└── router.js          # 路由配置
```

## 技術堆疊

- Vue.js 3 (Composition API)
- Vue Router 4
- Vite (建置工具)
- Azure Static Web Apps

## API 整合

使用統一的 API 配置模組 (`src/config/api.js`)：

```javascript
import { createApiUrl } from "@/config/api.js";

// 在組件中使用
const response = await fetch(createApiUrl("/api/endpoint"));
```

## 開發注意事項

- 所有 API 調用都應使用 `createApiUrl()` 函數
- 開發環境會自動代理 `/api` 請求到本地後端
- 生產環境需要正確配置 `VITE_API_BASE_URL`

## 故障排除

1. **開發服務器啟動失敗**：檢查 Node.js 版本 (需要 >= 16)
2. **API 調用失敗**：檢查後端是否運行在正確的端口
3. **建置失敗**：清除 `node_modules` 並重新安裝依賴
