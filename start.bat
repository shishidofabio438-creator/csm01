@echo off
REM 运营管理系统 - 快速启动脚本 (Windows)

echo.
echo 🚀 运营管理系统 - 快速启动
echo ================================
echo.

REM 检查 Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 未找到 Node.js
    echo 请先安装 Node.js: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo ✅ Node.js 版本: %NODE_VERSION%

REM 检查 PostgreSQL
where psql >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 未找到 PostgreSQL
    echo 请先安装 PostgreSQL: https://www.postgresql.org/
    pause
    exit /b 1
)

echo ✅ PostgreSQL 已安装
echo.

REM 启动后端
echo 📦 启动后端服务...
cd backend

REM 检查依赖
if not exist "node_modules" (
    echo 📥 安装后端依赖...
    call npm install
)

REM 检查环境变量
if not exist ".env" (
    echo ⚙️  配置环境变量...
    copy .env.example .env
)

REM 检查数据库
echo 🗄️  检查数据库...
psql -U postgres -lqt | findstr /R "hospital_db" >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo 📝 创建数据库...
    createdb hospital_db
)

REM 运行迁移
echo 🔄 运行数据库迁移...
call npm run db:migrate

REM 启动后端服务
echo.
echo 🚀 启动后端服务 (http://localhost:3000)...
start cmd /k npm run dev

REM 等待后端启动
timeout /t 3 /nobreak

REM 启动前端
echo.
echo 📦 启动前端应用...
cd ..

REM 检查依赖
if not exist "node_modules" (
    echo 📥 安装前端依赖...
    call npm install
)

REM 检查环境变量
if not exist ".env" (
    echo ⚙️  配置环境变量...
    copy .env.example .env
)

REM 启动前端
echo 🚀 启动前端应用 (http://localhost:5173)...
start cmd /k npm run dev

echo.
echo ================================
echo ✅ 系统启动完成！
echo.
echo 📍 访问地址:
echo    前端: http://localhost:5173
echo    后端: http://localhost:3000
echo.
echo 🔐 测试账户:
echo    邮箱: admin@example.com
echo    密码: password123
echo.
echo ⏹️  关闭命令窗口以停止服务
echo ================================
echo.
pause
