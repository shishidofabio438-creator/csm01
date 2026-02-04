# 运营管理系统 - 后端

Node.js + Express + MySQL + Knex.js 后端实现

## 快速开始

### 前置要求

- Node.js 18+
- MySQL 8.0+
- Redis (可选，用于缓存)

### 安装

```bash
# 安装依赖
npm install

# 复制环境变量文件
cp .env.example .env

# 编辑 .env 文件，配置数据库连接
# 然后运行迁移
npm run db:migrate

# 启动开发服务器
npm run dev
```

### 环境变量

参考 `.env.example` 文件配置以下变量：

- `PORT` - 服务器端口 (默认: 3004)
- `NODE_ENV` - 环境 (development/production)
- `DATABASE_URL` - MySQL 数据库连接字符串
- `JWT_SECRET` - JWT 密钥
- `CORS_ORIGIN` - CORS 允许的源

### 数据库迁移

```bash
# 运行迁移
npm run db:migrate

# 回滚迁移
npm run db:rollback

# 运行种子数据
npm run db:seed
```

### 开发

```bash
# 启动开发服务器（自动重启）
npm run dev

# 运行测试
npm test

# 监听模式运行测试
npm run test:watch

# 代码检查
npm run lint
```

### 生产构建

```bash
# 构建
npm run build

# 启动生产服务器
npm start
```

## 项目结构

```
backend/
├── src/
│   ├── types/              # TypeScript 类型定义
│   ├── middleware/         # Express 中间件
│   ├── services/           # 业务逻辑服务
│   ├── routes/             # API 路由
│   ├── database/
│   │   ├── migrations/     # 数据库迁移
│   │   ├── seeds/          # 种子数据
│   │   └── connection.ts   # 数据库连接
│   ├── utils/              # 工具函数
│   ├── app.ts              # Express 应用
│   └── server.ts           # 服务器启动
├── tests/                  # 测试文件
├── docs/                   # 文档
├── .env.example            # 环境变量示例
├── knexfile.ts             # Knex 配置
├── package.json
├── tsconfig.json
└── README.md
```

## API 文档

### 认证

- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/refresh` - 刷新 token
- `GET /api/auth/me` - 获取当前用户

### 医院管理

- `GET /api/hospitals` - 获取医院列表
- `GET /api/hospitals/:id` - 获取医院详情
- `POST /api/hospitals` - 创建医院
- `PUT /api/hospitals/:id` - 更新医院
- `DELETE /api/hospitals/:id` - 删除医院

### 业务模块

- `GET /api/modules` - 获取模块列表
- `GET /api/hospitals/:hospitalId/modules` - 获取医院的模块
- `POST /api/modules` - 创建模块
- `PUT /api/modules/:id` - 更新模块
- `DELETE /api/modules/:id` - 删除模块

### 运营数据

- `GET /api/operational-data` - 获取运营数据
- `POST /api/operational-data` - 创建运营数据
- `POST /api/operational-data/batch` - 批量导入

### 其他 API

详见 `BACKEND_DESIGN.md`

## 权限控制

系统支持 4 种用户角色：

- **admin** - 管理员（完全权限）
- **manager** - 区域负责人（区域内医院）
- **csm** - 客户成功经理（自己负责的医院）
- **faq_reviewer** - FAQ 审核员（FAQ 内容）

所有 API 都需要 JWT 认证，权限检查基于用户角色。

## 测试

```bash
# 运行所有测试
npm test

# 运行特定测试文件
npm test -- auth.test.ts

# 监听模式
npm run test:watch

# 生成覆盖率报告
npm test -- --coverage
```

## 部署

### Docker

```bash
# 构建镜像
docker build -t hospital-backend .

# 运行容器
docker run -p 3004:3004 --env-file .env hospital-backend
```

### Docker Compose

```bash
# 启动所有服务
docker-compose up -d

# 停止服务
docker-compose down
```

## 故障排除

### 数据库连接失败

1. 检查 MySQL 是否运行
2. 检查 `.env` 中的数据库连接信息
3. 确保数据库存在

### 迁移失败

```bash
# 回滚到上一个版本
npm run db:rollback

# 重新运行迁移
npm run db:migrate
```

## 相关文档

- [API 文档](./API_DOCUMENTATION.md)

## 许可证

MIT
