#!/bin/bash
# 配置验证脚本 - 检查前后端配置是否一致

set -e

echo "🔍 开始验证环境配置..."
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 错误计数
ERRORS=0
WARNINGS=0

# 检查文件是否存在
check_file_exists() {
    if [ ! -f "$1" ]; then
        echo -e "${RED}✗ 错误: 配置文件不存在: $1${NC}"
        ERRORS=$((ERRORS + 1))
        return 1
    else
        echo -e "${GREEN}✓ 配置文件存在: $1${NC}"
        return 0
    fi
}

# 从 .env 文件中读取配置
get_env_value() {
    local file=$1
    local key=$2
    if [ -f "$file" ]; then
        grep "^${key}=" "$file" | cut -d '=' -f2- | tr -d '"' | tr -d "'"
    else
        echo ""
    fi
}

echo "📁 检查配置文件..."
check_file_exists ".env" || echo -e "${YELLOW}  提示: 运行 'cp .env.example .env' 创建配置文件${NC}"
check_file_exists "backend/.env" || echo -e "${YELLOW}  提示: 运行 'cp backend/.env.example backend/.env' 创建配置文件${NC}"
echo ""

if [ ! -f ".env" ] || [ ! -f "backend/.env" ]; then
    echo -e "${RED}❌ 配置文件缺失，请先创建配置文件${NC}"
    exit 1
fi

echo "🔌 检查端口配置..."
FRONTEND_API_URL=$(get_env_value ".env" "VITE_API_URL")
BACKEND_PORT=$(get_env_value "backend/.env" "PORT")

echo "  前端 API URL: $FRONTEND_API_URL"
echo "  后端端口: $BACKEND_PORT"

# 检查前端 API URL 是否包含后端端口
if [[ "$FRONTEND_API_URL" == *":$BACKEND_PORT"* ]]; then
    echo -e "${GREEN}✓ 端口配置匹配${NC}"
else
    echo -e "${RED}✗ 错误: 前端 API URL 端口与后端端口不匹配${NC}"
    echo -e "${YELLOW}  前端应配置为: http://localhost:${BACKEND_PORT}/api/v1${NC}"
    ERRORS=$((ERRORS + 1))
fi
echo ""

echo "📡 检查 API 版本..."
if [[ "$FRONTEND_API_URL" == */api/v1 ]]; then
    echo -e "${GREEN}✓ API 版本路径正确 (/api/v1)${NC}"
else
    echo -e "${RED}✗ 错误: 前端 API URL 缺少版本号${NC}"
    echo -e "${YELLOW}  应该以 /api/v1 结尾，当前是: $FRONTEND_API_URL${NC}"
    ERRORS=$((ERRORS + 1))
fi
echo ""

echo "🌐 检查 CORS 配置..."
BACKEND_CORS=$(get_env_value "backend/.env" "CORS_ORIGIN")
echo "  后端 CORS: $BACKEND_CORS"

# 从 vite.config.ts 读取前端端口（假设是 8080）
FRONTEND_PORT="8080"
if [[ "$BACKEND_CORS" == *":$FRONTEND_PORT"* ]]; then
    echo -e "${GREEN}✓ CORS 包含前端端口 $FRONTEND_PORT${NC}"
else
    echo -e "${YELLOW}⚠ 警告: CORS 配置可能不包含前端端口 $FRONTEND_PORT${NC}"
    echo -e "${YELLOW}  建议添加: http://localhost:$FRONTEND_PORT${NC}"
    WARNINGS=$((WARNINGS + 1))
fi
echo ""

echo "🗄️  检查数据库配置..."
DB_HOST=$(get_env_value "backend/.env" "DB_HOST")
DB_PORT=$(get_env_value "backend/.env" "DB_PORT")
DB_USER=$(get_env_value "backend/.env" "DB_USER")
DB_PASSWORD=$(get_env_value "backend/.env" "DB_PASSWORD")
DB_NAME=$(get_env_value "backend/.env" "DB_NAME")

if [ -z "$DB_HOST" ] || [ -z "$DB_PORT" ] || [ -z "$DB_USER" ] || [ -z "$DB_NAME" ]; then
    echo -e "${RED}✗ 错误: 数据库配置不完整${NC}"
    ERRORS=$((ERRORS + 1))
else
    echo -e "${GREEN}✓ 数据库配置完整${NC}"
    echo "  主机: $DB_HOST:$DB_PORT"
    echo "  用户: $DB_USER"
    echo "  数据库: $DB_NAME"

    # 测试 MySQL 连接
    if command -v mysql &> /dev/null; then
        echo "  测试 MySQL 连接..."
        if [ -z "$DB_PASSWORD" ]; then
            mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USER" -e "SELECT 1" &> /dev/null
        else
            mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USER" -p"$DB_PASSWORD" -e "SELECT 1" &> /dev/null
        fi

        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✓ MySQL 连接成功${NC}"
        else
            echo -e "${RED}✗ 错误: MySQL 连接失败${NC}"
            echo -e "${YELLOW}  请检查数据库密码或确保 MySQL 服务已启动${NC}"
            ERRORS=$((ERRORS + 1))
        fi
    else
        echo -e "${YELLOW}⚠ 警告: 未找到 mysql 命令，跳过连接测试${NC}"
        WARNINGS=$((WARNINGS + 1))
    fi
fi
echo ""

echo "📦 检查 Redis 配置..."
REDIS_URL=$(get_env_value "backend/.env" "REDIS_URL")
echo "  Redis URL: $REDIS_URL"

if [ -z "$REDIS_URL" ]; then
    echo -e "${RED}✗ 错误: Redis 配置缺失${NC}"
    ERRORS=$((ERRORS + 1))
else
    echo -e "${GREEN}✓ Redis 配置存在${NC}"

    # 测试 Redis 连接
    if command -v redis-cli &> /dev/null; then
        echo "  测试 Redis 连接..."
        redis-cli ping &> /dev/null
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✓ Redis 连接成功${NC}"
        else
            echo -e "${RED}✗ 错误: Redis 连接失败${NC}"
            echo -e "${YELLOW}  请确保 Redis 服务已启动: brew services start redis${NC}"
            ERRORS=$((ERRORS + 1))
        fi
    else
        echo -e "${YELLOW}⚠ 警告: 未找到 redis-cli 命令，跳过连接测试${NC}"
        WARNINGS=$((WARNINGS + 1))
    fi
fi
echo ""

echo "🔐 检查 JWT 配置..."
JWT_SECRET=$(get_env_value "backend/.env" "JWT_SECRET")
if [ -z "$JWT_SECRET" ] || [ "$JWT_SECRET" == "your-super-secret-jwt-key-change-in-production" ]; then
    echo -e "${YELLOW}⚠ 警告: JWT_SECRET 使用默认值，生产环境请更改${NC}"
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✓ JWT 配置已自定义${NC}"
fi
echo ""

# 总结
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✅ 配置验证通过！所有配置正确。${NC}"
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠️  配置验证完成，有 $WARNINGS 个警告（可忽略）${NC}"
    exit 0
else
    echo -e "${RED}❌ 配置验证失败！发现 $ERRORS 个错误，$WARNINGS 个警告${NC}"
    echo -e "${YELLOW}请根据上述提示修复配置问题后再启动项目${NC}"
    exit 1
fi
