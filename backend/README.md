# 實習系統後端

基於 Express.js 的 API 服務器，部署到 Azure Web Apps。

## 開發環境設定

```bash
# 安裝依賴
npm install

# 啟動開發服務器 (http://localhost:5002)
node server.js

# 或使用 nodemon 進行開發（需要安裝）
npm install -g nodemon
nodemon server.js
```

## 環境變數

支援通過環境變數或 Azure Web Apps 應用設定配置：

- `NODE_ENV`: 運行環境 (development/production)
- `PORT`: 服務器端口 (預設 5002，Azure 會自動設定)

## API 端點

### 驗證相關

- `POST /api/login` - 用戶登入

### 表單提交

- `POST /api/submit-internship-form` - 實習表單提交
- `POST /api/submit-contract` - 合約文件上傳

### 數據查詢

- `GET /api/submissions` - 獲取提交列表
- `GET /api/submission/:id` - 獲取特定提交詳情
- `POST /api/submission/:id/approval` - 審核提交

## 檔案上傳

系統支援檔案上傳功能：

- **上傳位置**: `uploads/` 目錄
- **支援格式**: PDF, DOC, DOCX, 圖片檔案
- **檔案大小限制**: 10MB
- **存儲結構**:
  - `uploads/contracts/` - 合約文件
  - `uploads/documents/` - 一般文件

## 部署

### Azure Web Apps

1. 推送代碼到 GitHub
2. GitHub Actions 會自動觸發部署
3. 配置檔案：`web.config` (IIS 配置)

### 手動部署

```bash
# 準備部署包
zip -r backend-deploy.zip server.js package.json web.config data/ uploads/

# 上傳到 Azure Web Apps
```

## 專案結構

```
├── server.js           # Express 服務器主檔案
├── package.json        # 依賴管理
├── web.config         # Azure Web Apps 配置
├── data/              # 數據檔案
├── uploads/           # 檔案上傳目錄
│   ├── contracts/     # 合約文件
│   └── documents/     # 一般文件
└── .github/workflows/ # 部署自動化
```

## 技術堆疊

- Node.js 18+
- Express.js (Web 框架)
- Multer (檔案上傳處理)
- PDFKit (PDF 生成)
- CORS (跨域處理)
- Azure Web Apps (雲端部署)

## 中間件配置

- **CORS**: 配置跨域資源共享
- **JSON Parser**: 處理 JSON 請求體
- **Static Files**: 服務靜態檔案
- **File Upload**: 處理 multipart/form-data

## 開發注意事項

- 確保 `uploads/` 目錄存在且有寫入權限
- 開發環境端口為 5002，避免與前端衝突
- 所有 API 路由都有 `/api` 前綴
- 檔案上傳有大小和類型限制

## 故障排除

1. **服務器啟動失敗**：
   - 檢查端口是否被占用
   - 確認 Node.js 版本 >= 16

2. **檔案上傳失敗**：
   - 檢查 `uploads/` 目錄權限
   - 確認檔案大小不超過 10MB

3. **CORS 錯誤**：
   - 檢查 CORS 中間件配置
   - 確認前端域名在允許列表中

4. **Azure 部署問題**：
   - 檢查 `web.config` 配置
   - 查看 Azure 應用日誌

## 本地開發與前端聯調

```bash
# 確保後端在 5002 端口運行
node server.js

# 前端開發服務器會自動代理 /api 請求到後端
# Vite 配置在 frontend/vite.config.js 中
```
