#!/bin/bash

echo "🧪 系统功能测试"
echo "================="
echo ""

# 测试后端健康检查
echo "1️⃣  测试后端健康检查..."
HEALTH=$(curl -s http://localhost:3002/health)
if echo "$HEALTH" | grep -q "ok"; then
  echo "✅ 后端健康检查: 通过"
else
  echo "❌ 后端健康检查: 失败"
fi
echo ""

# 测试登录端点
echo "2️⃣  测试登录端点..."
LOGIN=$(curl -s -X POST http://localhost:3002/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password123"}')

if echo "$LOGIN" | grep -q "token"; then
  echo "✅ 登录端点: 通过"
  echo "   响应: $(echo $LOGIN | head -c 100)..."
else
  echo "❌ 登录端点: 失败"
  echo "   响应: $LOGIN"
fi
echo ""

# 测试前端可访问性
echo "3️⃣  测试前端可访问性..."
FRONTEND=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8089)
if [ "$FRONTEND" = "200" ]; then
  echo "✅ 前端应用: 可访问"
else
  echo "❌ 前端应用: 不可访问 (HTTP $FRONTEND)"
fi
echo ""

echo "================="
echo "✅ 测试完成"
