@echo off
REM 运营管理系统 - 本地开发部署脚本 (Windows)

setlocal enabledelayedexpansion

echo.
echo 🚀 运营管理系统 - 本地开发部署
echo ==================================
echo.

REM 第 1 步: 检查系统要求
echo 📋 第 1 步: 检查系统要求
echo ========================

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 未找到 Node.js
    echo 请先安装 Node.js: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo ✅ Node.js 版本: %NODE_VERSION%

where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 未找到 npm
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo ✅ npm 版本: %NPM_VERSION%

where mysql >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 未找到 MySQL
    echo 请先安装 MySQL: https://www.mysql.com/
    pause
    exit /b 1
)

echo ✅ MySQL 已安装
echo.

REM 第 2 步: 创建数据库
echo 📋 第 2 步: 创建 MySQL 数据库
echo ==============================

set /p mysql_password="请输入 MySQL root 密码: "

mysql -u root -p%mysql_password% -e "CREATE DATABASE IF NOT EXISTS hospital_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 数据库创建失败
    pause
    exit /b 1
)

echo ✅ 数据库已创建
echo.

REM 第 3 步: 配置环境变量
echo 📋 第 3 步: 配置环境变量
echo ========================

cd backend

if not exist ".env" (
    copy .env.example .env
    echo ✅ 环境变量文件已创建
) else (
    echo ✅ 环境变量文件已存在
)

echo ✅ 环境变量已配置
echo.

REM 第 4 步: 运行数据库迁移
echo 📋 第 4 步: 运行数据库迁移
echo ==========================

call npm run db:migrate
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 数据库迁移失败
    pause
    exit /b 1
)

echo ✅ 数据库迁移完成
echo.

REM 第 5 步: 验证数据库
echo 📋 第 5 步: 验证数据库
echo =====================

mysql -u root -p%mysql_password% hospital_db -e "SHOW TABLES;" >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo ✅ 数据库验证成功
) else (
    echo ⚠️  警告: 数据库验证失败
)

echo.

REM 第 6 步: 启动后端服务
echo 📋 第 6 步: 启动后端服务
echo ========================

echo ⚠️  后端服务将在新窗口中启动
echo 按 Ctrl+C 停止后端服务
echo.

start cmd /k npm run dev

timeout /t 3 /nobreak

REM 检查后端是否运行
curl -s http://localhost:3000/health >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo ✅ 后端服务已启动
) else (
    echo ❌ 后端服务启动失败
    pause
    exit /b 1
)

echo.

REM 第 7 步: 启动前端应用
echo 📋 第 7 步: 启动前端应用
echo ========================

cd ..

echo ⚠️  前端应用将在新窗口中启动
echo 按 Ctrl+C 停止前端应用
echo.

start cmd /k npm run dev

timeout /t 3 /nobreak

echo.

REM 第 8 步: 显示部署完成信息
echo ==================================
echo ✅ 部署完成！
echo ==================================
echo.

echo 📍 访问地址:
echo    前端: http://localhost:5173
echo    后端: http://localhost:3000
echo.

echo 🔐 测试账户:
echo    邮箱: admin@example.com
echo    密码: password123
echo.

echo 📊 服务状态:
echo    后端: http://localhost:3000/health
echo    前端: http://localhost:5173
echo.

echo ⏹️  停止服务:
echo    关闭对应的命令窗口
echo.

pause
