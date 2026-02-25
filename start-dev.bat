@echo off
echo ==================================
echo  COMP4117 實習系統開發環境
echo ==================================
echo.
echo 正在啟動後端服務器...
cd backend
start "Backend Server" cmd /k "npm install && node server.js"
cd ..

echo 正在啟動前端開發服務器...
cd frontend
start "Frontend Dev Server" cmd /k "npm install && npm run dev"
cd ..

echo.
echo 兩個服務器已啟動：
echo - 後端 API: http://localhost:5002
echo - 前端應用: http://localhost:5173
echo.
pause