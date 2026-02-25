# COMP4117 實習系統專案

## 📁 專案結構 (前後端分離)

```
InternshipSystem_COMP4117/
├── frontend/                # 前端應用程式 (Vue.js)
│   ├── src/                # Vue 組件和源代碼
│   ├── public/             # 靜態資源
│   ├── package.json        # 前端依賴管理
│   ├── vite.config.js      # Vite 配置
│   ├── staticwebapp.config.json # Azure Static Web Apps 配置
│   └── .env.*              # 前端環境變數
├── backend/                 # 後端 API 服務器 (Express.js)
│   ├── server.js           # Express 伺服器主檔案
│   ├── package.json        # 後端依賴管理
│   ├── web.config          # Azure Web Apps 配置
│   ├── data/               # 數據檔案
│   └── uploads/            # 檔案上傳目錄
├── .github/workflows/       # 原始 GitHub Actions workflows
├── DEPLOYMENT.md           # 詳細部署指南
└── README.md               # 本檔案
```

## 🚀 快速開始

### 前端開發

```bash
cd frontend
npm install
npm run dev
# 前端應用在 http://localhost:5173 運行
```

### 後端開發

```bash
cd backend
npm install
node server.js
# 後端 API 在 http://localhost:5002 運行
```

## 🏗️ 部署架構

- **前端** → Azure Static Web Apps
  - 自動從 GitHub 部署
  - 支援 SPA 路由和環境變數
  - 配置檔: `frontend/staticwebapp.config.json`

- **後端** → Azure Web Apps
  - Node.js 運行時環境
  - 支援檔案上傳和 API 服務
  - 配置檔: `backend/web.config`

## 📋 測試帳號

### 學生帳號

- 帳號：student@example.com
- 密碼：password123

### 管理員帳號

- 帳號：admin@example.com
- 密碼：admin123
- 角色：admin

## 🔄 開發工作流程

### 1. 克隆專案

```bash
git clone <repository-url>
cd InternshipSystem_COMP4117
```

### 2. 同時開發前後端

```bash
# 開啟兩個終端

# 終端 1: 後端
cd backend
npm install
node server.js

# 終端 2: 前端
cd frontend
npm install
npm run dev
```

### 3. 提交變更

```bash
# 在根目錄
git add .
git commit -m "描述您的更改"
git push
```

## 📦 技術棧

### 前端

- **框架**: Vue.js 3 (Composition API)
- **路由**: Vue Router 4
- **建置**: Vite
- **部署**: Azure Static Web Apps

### 後端

- **運行時**: Node.js 18+
- **框架**: Express.js
- **檔案處理**: Multer
- **PDF 生成**: PDFKit
- **部署**: Azure Web Apps

## 🔧 環境配置

### 前端環境變數 (frontend/.env)

```
VITE_API_BASE_URL=http://localhost:5002  # 開發環境
VITE_APP_ENV=development
```

### 生產環境 (frontend/.env.production)

```
VITE_API_BASE_URL=https://your-backend.azurewebsites.net
VITE_APP_ENV=production
```

## 📚 詳細文檔

- [前端開發指南](frontend/README.md)
- [後端開發指南](backend/README.md)
- [部署完整說明](DEPLOYMENT.md)

## 🛠️ 常見問題

### 1. 前端無法連接後端

- 確認後端在 5002 端口運行
- 檢查 `frontend/.env` 中的 API URL
- 查看瀏覽器控制台的 CORS 錯誤

### 2. 檔案上傳失敗

- 確認 `backend/uploads/` 目錄存在
- 檢查檔案大小是否超過 10MB
- 確認檔案類型支援

### 3. 部署後 API 調用失敗

- 更新生產環境的 API URL
- 檢查 Azure 應用程式的日誌
- 確認 CORS 設定包含前端網域

## 🤝 貢獻指南

1. Fork 本專案
2. 創建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交變更 (`git commit -m 'Add some AmazingFeature'`)
4. 推送分支 (`git push origin feature/AmazingFeature`)
5. 開啟 Pull Request

## 📄 版本資訊

- **版本**: 1.0.0
- **Node.js**: >= 16.0.0
- **Vue.js**: 3.x
- **Express.js**: 4.x
