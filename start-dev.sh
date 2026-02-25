#!/bin/bash

echo "=================================="
echo " COMP4117 實習系統開發環境"
echo "=================================="
echo 

echo "正在啟動後端服務器..."
gnome-terminal --tab --title="Backend Server" -- bash -c "cd backend && npm install && node server.js; exec bash" &

echo "正在啟動前端開發服務器..."
gnome-terminal --tab --title="Frontend Dev Server" -- bash -c "cd frontend && npm install && npm run dev; exec bash" &

echo 
echo "兩個服務器已啟動："
echo "- 後端 API: http://localhost:5002"
echo "- 前端應用: http://localhost:5173"
echo 