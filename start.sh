#!/bin/bash

# 运营管理系统 - 快速启动脚本

echo "🚀 运营管理系统 - 快速启动"
echo "================================"
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到 Node.js"
    echo "请先安装 Node.js: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js 版本: $(node --version)"

# 检查 MySQL
if ! command -v mysql &> /dev/null; then
    echo "❌ 错误: 未找到 MySQL"
    echo "请先安装 MySQL: https://dev.mysql.com/downloads/"
    exit 1
fi

echo "✅ MySQL 已安装"
echo ""

# 启动后端
echo "📦 启动后端服务..."
cd backend

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "📥 安装后端依赖..."
    npm install
fi

# 检查环境变量
if [ ! -f ".env" ]; then
    echo "⚙️  配置环境变量..."
    cp .env.example .env
fi

# 检查数据库是否存在，不存在则创建并迁移
echo "🗄️  检查数据库..."
if ! mysql -u root -e "USE hospital_db" 2>/dev/null; then
    echo "📝 创建数据库..."
    mysql -u root -e "CREATE DATABASE IF NOT EXISTS hospital_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
    echo "🔄 运行数据库迁移..."
    npm run db:migrate
else
    echo "✅ 数据库已存在，跳过迁移"
fi

# 启动后端服务
echo ""
echo "🚀 启动后端服务 (http://localhost:3004)..."
npm run dev &
BACKEND_PID=$!

# 等待后端启动
sleep 3

# 启动前端
echo ""
echo "📦 启动前端应用..."
cd ..

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "📥 安装前端依赖..."
    npm install
fi

# 检查环境变量
if [ ! -f ".env" ]; then
    echo "⚙️  配置环境变量..."
    cp .env.example .env
fi

# 启动前端
echo "🚀 启动前端应用 (http://localhost:5173)..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "================================"
echo "✅ 系统启动完成！"
echo ""
echo "📍 访问地址:"
echo "   前端: http://localhost:5173"
echo "   后端: http://localhost:3004"
echo ""
echo "🔐 测试账户:"
echo "   邮箱: admin@example.com"
echo "   密码: password123"
echo ""
echo "⏹️  按 Ctrl+C 停止服务"
echo "================================"

# 等待进程
wait $BACKEND_PID $FRONTEND_PID
