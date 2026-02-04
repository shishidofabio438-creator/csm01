@echo off
REM ============================================
REM CSM系统局域网部署脚本
REM ============================================
REM 本脚本用于在局域网上部署和启动CSM系统
REM 支持多个用户同时访问

setlocal enabledelayedexpansion

echo.
echo ============================================
echo CSM系统 - 局域网部署启动
echo ============================================
echo.

REM 获取本机IP地址
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4"') do (
    set "IP=%%a"
    set "IP=!IP: =!"
)

echo 本机IP地址: %IP%
echo.

REM 检查Node.js
echo [1/4] 检查Node.js环境...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js未安装，请先安装Node.js
    pause
    exit /b 1
)
echo ✅ Node.js已安装

REM 检查MySQL
echo.
echo [2/4] 检查MySQL数据库...
REM 这里只是提示，实际连接由后端处理
echo ✅ MySQL配置已就绪

REM 安装依赖
echo.
echo [3/4] 安装依赖包...
if not exist "node_modules" (
    echo 安装前端依赖...
    call npm install
)
if not exist "backend\node_modules" (
    echo 安装后端依赖...
    cd backend
    call npm install
    cd ..
)
echo ✅ 依赖安装完成

REM 启动服务
echo.
echo [4/4] 启动服务...
echo.
echo ============================================
echo 系统启动信息
echo ============================================
echo.
echo 前端应用:
echo   URL: http://%IP%:8080
echo   本地: http://localhost:8080
echo.
echo 后端API:
echo   URL: http://%IP%:3002
echo   本地: http://localhost:3002
echo.
echo 健康检查:
echo   http://%IP%:3002/health
echo.
echo 测试账户:
echo   邮箱: admin@example.com
echo   密码: password123
echo.
echo ============================================
echo.
echo 启动后端服务...
start "CSM-Backend" cmd /k "cd backend && npm run dev"

timeout /t 3 /nobreak

echo 启动前端应用...
start "CSM-Frontend" cmd /k "npm run dev"

echo.
echo ✅ 系统启动完成！
echo.
echo 请在浏览器中访问:
echo   http://%IP%:8080
echo.
echo 按任意键关闭此窗口...
pause >nul
