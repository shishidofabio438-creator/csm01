# 运营管理系统 - API 文档

## 基础信息

- **基础 URL**: `http://localhost:3004/api/v1`
- **认证**: JWT Bearer Token
- **内容类型**: `application/json`

## 认证

所有 API 端点（除了公开端点）都需要在请求头中包含 JWT token：

```
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### 认证端点

#### 用户注册
```
POST /auth/register
```

**请求体**:
```json
{
  "name": "Admin User",
  "email": "admin@example.com",
  "password": "password123",
  "role": "admin",
  "region": "上海地区"
}
```

**响应** (201):
```json
{
  "user": {
    "id": "uuid",
    "name": "Admin User",
    "email": "admin@example.com",
    "role": "admin",
    "region": "上海地区"
  },
  "tokens": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

#### 用户登录
```
POST /auth/login
```

**请求体**:
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

#### 刷新 Token
```
POST /auth/refresh
```

**请求体**:
```json
{
  "refreshToken": "eyJhbGc..."
}
```

#### 获取当前用户
```
GET /auth/me
```

---

## 医院管理

### 获取医院列表
```
GET /hospitals?region=上海地区&province=上海&health_level=green&search=医院&limit=50&offset=0
```

**查询参数**:
- `region` (可选) - 区域
- `province` (可选) - 省份
- `health_level` (可选) - 健康度 (green/yellow/red)
- `search` (可选) - 搜索关键词
- `limit` (可选) - 分页大小，默认 50
- `offset` (可选) - 分页偏移，默认 0

**响应** (200):
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "上海长海医院",
      "province": "上海",
      "region": "上海地区",
      "manager_id": "uuid",
      "health_level": "green",
      "created_at": "2024-01-29T10:00:00Z",
      "updated_at": "2024-01-29T10:00:00Z"
    }
  ],
  "total": 100,
  "limit": 50,
  "offset": 0
}
```

### 获取医院详情
```
GET /hospitals/:id
```

### 创建医院
```
POST /hospitals
```

**权限**: admin

**请求体**:
```json
{
  "name": "上海长海医院",
  "province": "上海",
  "region": "上海地区",
  "manager_id": "uuid",
  "health_level": "green"
}
```

### 更新医院
```
PUT /hospitals/:id
```

**权限**: admin, manager

### 删除医院
```
DELETE /hospitals/:id
```

**权限**: admin

### 获取医院统计
```
GET /hospitals/stats/overview
```

---

## 业务模块

### 获取医院的模块
```
GET /modules/hospital/:hospitalId?status=运营中&acceptance_status=accepted&limit=50&offset=0
```

### 获取模块详情
```
GET /modules/:id
```

### 创建模块
```
POST /modules
```

**权限**: admin, manager, csm

**请求体**:
```json
{
  "hospital_id": "uuid",
  "name": "慧检",
  "status": "运营中",
  "start_date": "2024-01-29",
  "acceptance_status": "pending"
}
```

### 更新模块
```
PUT /modules/:id
```

**权限**: admin, manager, csm

### 删除模块
```
DELETE /modules/:id
```

**权限**: admin, manager

### 获取模块验收统计
```
GET /modules/hospital/:hospitalId/stats
```

---

## 运营数据

### 获取运营数据
```
GET /operational-data?module_id=uuid&hospital_id=uuid&start_date=2024-01-01&end_date=2024-01-31&limit=100&offset=0
```

### 获取模块的运营数据
```
GET /operational-data/module/:moduleId?start_date=2024-01-01&end_date=2024-01-31
```

### 创建或更新运营数据
```
POST /operational-data
```

**权限**: admin, manager, csm

**请求体**:
```json
{
  "module_id": "uuid",
  "hospital_id": "uuid",
  "date": "2024-01-29",
  "yesterday_usage": 1250,
  "last_week_usage": 8420
}
```

### 批量导入运营数据
```
POST /operational-data/batch
```

**权限**: admin, manager, csm

**请求体**:
```json
[
  {
    "module_id": "uuid",
    "hospital_id": "uuid",
    "date": "2024-01-29",
    "yesterday_usage": 1250,
    "last_week_usage": 8420
  }
]
```

**响应** (201):
```json
{
  "imported": 100,
  "failed": 0,
  "errors": []
}
```

### 删除运营数据
```
DELETE /operational-data/:id
```

**权限**: admin, manager

### 获取模块统计
```
GET /operational-data/module/:moduleId/stats
```

---

## 运营日志

### 获取医院的运营日志
```
GET /operation-logs/hospital/:hospitalId?start_date=2024-01-01&end_date=2024-01-31&limit=50&offset=0
```

### 获取最近的运营日志
```
GET /operation-logs/hospital/:hospitalId/recent?days=7
```

### 创建运营日志
```
POST /operation-logs/hospital/:hospitalId
```

**权限**: 需要医院访问权限

**请求体**:
```json
{
  "date": "2024-01-29",
  "content": "今日运营正常，无异常情况"
}
```

### 删除运营日志
```
DELETE /operation-logs/:id
```

**权限**: admin, manager

---

## 时间统计

### 获取时间统计
```
GET /time-statistics?hospital_id=uuid&module_id=uuid&year=2024&week_number=5&limit=100&offset=0
```

### 获取医院的时间统计
```
GET /time-statistics/hospital/:hospitalId?year=2024&week_number=5
```

### 创建或更新时间统计
```
POST /time-statistics
```

**权限**: admin, manager, csm

**请求体**:
```json
{
  "hospital_id": "uuid",
  "module_id": "uuid",
  "year": 2024,
  "week_number": 5,
  "time_spent_hours": 40.5,
  "description": "本周工作总结"
}
```

### 批量导入时间统计
```
POST /time-statistics/batch
```

**权限**: admin, manager, csm

### 删除时间统计
```
DELETE /time-statistics/:id
```

**权限**: admin, manager

### 获取周统计汇总
```
GET /time-statistics/hospital/:hospitalId/summary/weekly?year=2024&week=5
```

### 获取年度统计
```
GET /time-statistics/hospital/:hospitalId/summary/yearly?year=2024
```

---

## FAQ 管理

### 获取 FAQ 列表
```
GET /faqs?status=published&category=excel_import&search=关键词&limit=50&offset=0
```

### 获取已发布的 FAQ
```
GET /faqs/published?category=excel_import&search=关键词
```

### 获取 FAQ 详情
```
GET /faqs/:id
```

### 创建 FAQ
```
POST /faqs
```

**权限**: admin

**请求体**:
```json
{
  "title": "如何导入 Excel 数据？",
  "content": "详细的导入步骤...",
  "category": "excel_import"
}
```

### 更新 FAQ
```
PUT /faqs/:id
```

**权限**: admin

### 删除 FAQ
```
DELETE /faqs/:id
```

**权限**: admin

### 发布 FAQ
```
PUT /faqs/:id/publish
```

**权限**: admin, faq_reviewer

### 存档 FAQ
```
PUT /faqs/:id/archive
```

**权限**: admin

---

## 缺陷管理

### 获取缺陷列表
```
GET /bugs?hospital_id=uuid&module_id=uuid&status=open&priority=high&assigned_to=uuid&limit=50&offset=0
```

### 获取医院的缺陷
```
GET /bugs/hospital/:hospitalId?status=open&priority=high
```

### 获取缺陷详情
```
GET /bugs/:id
```

### 创建缺陷
```
POST /bugs
```

**权限**: admin, manager, csm

**请求体**:
```json
{
  "hospital_id": "uuid",
  "module_id": "uuid",
  "title": "登录页面显示异常",
  "description": "在 Safari 浏览器中显示不正常",
  "priority": "high",
  "status": "open"
}
```

### 更新缺陷
```
PUT /bugs/:id
```

**权限**: admin, manager, csm

### 删除缺陷
```
DELETE /bugs/:id
```

**权限**: admin, manager

### 获取缺陷统计
```
GET /bugs/hospital/:hospitalId/stats
```

### 分配缺陷
```
PUT /bugs/:id/assign
```

**权限**: admin, manager

**请求体**:
```json
{
  "assigned_to": "uuid"
}
```

### 更新缺陷状态
```
PUT /bugs/:id/status
```

**权限**: admin, manager, csm

**请求体**:
```json
{
  "status": "in_progress"
}
```

---

## 错误响应

所有错误响应都遵循以下格式：

```json
{
  "error": "错误消息",
  "details": []
}
```

### 常见错误码

| 状态码 | 说明 |
|--------|------|
| 400 | 请求参数错误或验证失败 |
| 401 | 未认证或 token 无效 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 权限说明

### 用户角色

- **admin** - 管理员，拥有所有权限
- **manager** - 区域负责人，可以管理所属区域的医院
- **csm** - 客户成功经理，只能管理自己负责的医院
- **faq_reviewer** - FAQ 审核员，只能审核和发布 FAQ

### 权限规则

- 所有 API 都需要认证（除了公开的 FAQ 列表）
- 医院数据访问受权限控制
- 管理员可以访问所有数据
- 区域负责人只能访问所属区域的数据
- CSM 只能访问自己负责的医院

---

## 分页

支持分页的 API 使用以下参数：

- `limit` - 每页数量（默认 50）
- `offset` - 偏移量（默认 0）

响应包含：
- `data` - 数据数组
- `total` - 总数
- `limit` - 每页数量
- `offset` - 偏移量

---

## 日期格式

- 日期格式: `YYYY-MM-DD` (例如: 2024-01-29)
- 时间戳格式: ISO 8601 (例如: 2024-01-29T10:00:00Z)

---

## 示例

### 完整的工作流程

1. **注册用户**
```bash
curl -X POST http://localhost:3004/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin",
    "email": "admin@example.com",
    "password": "password123",
    "role": "admin"
  }'
```

2. **登录**
```bash
curl -X POST http://localhost:3004/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123"
  }'
```

3. **创建医院**
```bash
curl -X POST http://localhost:3004/api/v1/hospitals \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "上海长海医院",
    "province": "上海",
    "region": "上海地区"
  }'
```

4. **创建模块**
```bash
curl -X POST http://localhost:3004/api/v1/modules \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "hospital_id": "HOSPITAL_ID",
    "name": "慧检",
    "status": "运营中",
    "start_date": "2024-01-29"
  }'
```

5. **添加运营数据**
```bash
curl -X POST http://localhost:3004/api/v1/operational-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "module_id": "MODULE_ID",
    "hospital_id": "HOSPITAL_ID",
    "date": "2024-01-29",
    "yesterday_usage": 1250,
    "last_week_usage": 8420
  }'
```

---

**最后更新**: 2026-02-04
