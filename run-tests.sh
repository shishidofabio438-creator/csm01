#!/bin/bash

# 运营管理系统 - 自动化测试脚本

set -e

echo "🧪 运营管理系统 - 自动化测试"
echo "=================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试计数
TESTS_PASSED=0
TESTS_FAILED=0

# 测试函数
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local expected_status=$4
    local description=$5

    echo -n "测试: $description ... "

    if [ -z "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Authorization: Bearer $ACCESS_TOKEN" \
            -H "Content-Type: application/json" \
            "http://localhost:3000/api$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X $method \
            -H "Authorization: Bearer $ACCESS_TOKEN" \
            -H "Content-Type: application/json" \
            -d "$data" \
            "http://localhost:3000/api$endpoint")
    fi

    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | head -n-1)

    if [ "$http_code" = "$expected_status" ]; then
        echo -e "${GREEN}✅ 通过${NC} (HTTP $http_code)"
        ((TESTS_PASSED++))
        return 0
    else
        echo -e "${RED}❌ 失败${NC} (期望 $expected_status, 实际 $http_code)"
        echo "响应: $body"
        ((TESTS_FAILED++))
        return 1
    fi
}

# 检查后端是否运行
echo "检查后端服务..."
if ! curl -s http://localhost:3000/health > /dev/null; then
    echo -e "${RED}❌ 后端服务未运行${NC}"
    echo "请先启动后端: cd backend && npm run dev"
    exit 1
fi
echo -e "${GREEN}✅ 后端服务正常${NC}"
echo ""

# 1. 认证测试
echo "📝 第一部分: 认证测试"
echo "========================"

# 用户注册
echo -n "测试: 用户注册 ... "
register_response=$(curl -s -X POST \
    -H "Content-Type: application/json" \
    -d '{
        "name": "测试用户",
        "email": "test@example.com",
        "password": "password123",
        "role": "csm"
    }' \
    "http://localhost:3000/api/auth/register")

if echo "$register_response" | grep -q "accessToken"; then
    echo -e "${GREEN}✅ 通过${NC}"
    ((TESTS_PASSED++))
else
    echo -e "${RED}❌ 失败${NC}"
    echo "响应: $register_response"
    ((TESTS_FAILED++))
fi

# 用户登录
echo -n "测试: 用户登录 ... "
login_response=$(curl -s -X POST \
    -H "Content-Type: application/json" \
    -d '{
        "email": "admin@example.com",
        "password": "password123"
    }' \
    "http://localhost:3000/api/auth/login")

if echo "$login_response" | grep -q "accessToken"; then
    ACCESS_TOKEN=$(echo "$login_response" | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)
    echo -e "${GREEN}✅ 通过${NC}"
    ((TESTS_PASSED++))
else
    echo -e "${RED}❌ 失败${NC}"
    echo "响应: $login_response"
    ((TESTS_FAILED++))
    exit 1
fi

# 获取当前用户
test_endpoint "GET" "/auth/me" "" "200" "获取当前用户"

echo ""

# 2. 医院管理测试
echo "🏥 第二部分: 医院管理测试"
echo "========================"

# 获取医院列表
test_endpoint "GET" "/hospitals" "" "200" "获取医院列表"

# 创建医院
echo -n "测试: 创建医院 ... "
hospital_response=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "name": "测试医院_'$(date +%s)'",
        "province": "上海",
        "region": "华东区",
        "health_level": "green"
    }' \
    "http://localhost:3000/api/hospitals")

http_code=$(echo "$hospital_response" | tail -n1)
body=$(echo "$hospital_response" | head -n-1)

if [ "$http_code" = "201" ]; then
    HOSPITAL_ID=$(echo "$body" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
    echo -e "${GREEN}✅ 通过${NC} (HTTP $http_code)"
    ((TESTS_PASSED++))
else
    echo -e "${RED}❌ 失败${NC} (HTTP $http_code)"
    ((TESTS_FAILED++))
fi

# 获取医院详情
if [ ! -z "$HOSPITAL_ID" ]; then
    test_endpoint "GET" "/hospitals/$HOSPITAL_ID" "" "200" "获取医院详情"
fi

# 获取医院统计
test_endpoint "GET" "/hospitals/stats/overview" "" "200" "获取医院统计"

echo ""

# 3. 业务模块测试
echo "📦 第三部分: 业务模块测试"
echo "========================"

if [ ! -z "$HOSPITAL_ID" ]; then
    # 创建模块
    echo -n "测试: 创建业务模块 ... "
    module_response=$(curl -s -w "\n%{http_code}" -X POST \
        -H "Authorization: Bearer $ACCESS_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "hospital_id": "'$HOSPITAL_ID'",
            "name": "慧检",
            "status": "运营中",
            "start_date": "2024-01-29"
        }' \
        "http://localhost:3000/api/modules")

    http_code=$(echo "$module_response" | tail -n1)
    body=$(echo "$module_response" | head -n-1)

    if [ "$http_code" = "201" ]; then
        MODULE_ID=$(echo "$body" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
        echo -e "${GREEN}✅ 通过${NC} (HTTP $http_code)"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}❌ 失败${NC} (HTTP $http_code)"
        ((TESTS_FAILED++))
    fi

    # 获取医院的模块
    test_endpoint "GET" "/modules/hospital/$HOSPITAL_ID" "" "200" "获取医院的模块"
fi

echo ""

# 4. 运营数据测试
echo "📊 第四部分: 运营数据测试"
echo "========================"

if [ ! -z "$HOSPITAL_ID" ] && [ ! -z "$MODULE_ID" ]; then
    # 创建运营数据
    echo -n "测试: 创建运营数据 ... "
    data_response=$(curl -s -w "\n%{http_code}" -X POST \
        -H "Authorization: Bearer $ACCESS_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "module_id": "'$MODULE_ID'",
            "hospital_id": "'$HOSPITAL_ID'",
            "date": "2024-01-29",
            "yesterday_usage": 1250,
            "last_week_usage": 8420
        }' \
        "http://localhost:3000/api/operational-data")

    http_code=$(echo "$data_response" | tail -n1)

    if [ "$http_code" = "201" ]; then
        echo -e "${GREEN}✅ 通过${NC} (HTTP $http_code)"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}❌ 失败${NC} (HTTP $http_code)"
        ((TESTS_FAILED++))
    fi

    # 获取运营数据
    test_endpoint "GET" "/operational-data" "" "200" "获取运营数据"
fi

echo ""

# 5. FAQ 测试
echo "❓ 第五部分: FAQ 测试"
echo "========================"

# 创建 FAQ
echo -n "测试: 创建 FAQ ... "
faq_response=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "title": "如何使用系统？",
        "content": "这是一个测试 FAQ",
        "category": "general"
    }' \
    "http://localhost:3000/api/faqs")

http_code=$(echo "$faq_response" | tail -n1)
body=$(echo "$faq_response" | head -n-1)

if [ "$http_code" = "201" ]; then
    FAQ_ID=$(echo "$body" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
    echo -e "${GREEN}✅ 通过${NC} (HTTP $http_code)"
    ((TESTS_PASSED++))
else
    echo -e "${RED}❌ 失败${NC} (HTTP $http_code)"
    ((TESTS_FAILED++))
fi

# 获取 FAQ 列表
test_endpoint "GET" "/faqs" "" "200" "获取 FAQ 列表"

# 获取已发布的 FAQ
echo -n "测试: 获取已发布的 FAQ ... "
curl -s -X GET \
    -H "Content-Type: application/json" \
    "http://localhost:3000/api/faqs/published" > /dev/null
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ 通过${NC}"
    ((TESTS_PASSED++))
else
    echo -e "${RED}❌ 失败${NC}"
    ((TESTS_FAILED++))
fi

echo ""

# 6. 仪表板测试
echo "📈 第六部分: 仪表板测试"
echo "========================"

# 获取仪表板统计
test_endpoint "GET" "/dashboard/stats" "" "200" "获取仪表板统计"

# 获取运营数据趋势
test_endpoint "GET" "/dashboard/trends/operational-data?days=30" "" "200" "获取运营数据趋势"

# 获取缺陷统计
test_endpoint "GET" "/dashboard/bugs" "" "200" "获取缺陷统计"

echo ""

# 7. 测试总结
echo "=================================="
echo "🧪 测试总结"
echo "=================================="
echo -e "通过: ${GREEN}$TESTS_PASSED${NC}"
echo -e "失败: ${RED}$TESTS_FAILED${NC}"
echo "总计: $((TESTS_PASSED + TESTS_FAILED))"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
    echo -e "${GREEN}✅ 所有测试通过！${NC}"
    exit 0
else
    echo -e "${RED}❌ 有 $TESTS_FAILED 个测试失败${NC}"
    exit 1
fi
