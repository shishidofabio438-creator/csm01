# 周报功能优化

## 优化日期
2026-02-09

## 问题描述

用户反馈了两个关于周报功能的问题：

1. **周报不需要审核功能**
   - 当前系统中周报提交后需要区域负责人审核
   - 审核流程包括"通过"和"驳回"两个操作
   - 用户认为这个审核流程不必要

2. **缺少周报管理页面**
   - 管理者无法查看哪些医院已经提交周报，哪些没有提交
   - 没有统一的周报管理入口
   - 无法对所有医院的周报进行统一查看和管理

## 解决方案

### 1. 移除周报审核功能

#### 修改的文件

**`src/pages/ProjectDetail.tsx`**

删除的内容：
- 审核相关的状态变量：
  ```typescript
  const [reviewDialog, setReviewDialog] = useState(false);
  const [reviewingReport, setReviewingReport] = useState<...>(null);
  const [reviewComment, setReviewComment] = useState("");
  ```

- 审核相关的函数：
  ```typescript
  const canReviewWeeklyReport = () => {...}
  const handleOpenReview = (report: WeeklyReport) => {...}
  const handleApproveReport = async () => {...}
  const handleRejectReport = async () => {...}
  ```

- 周报列表中的审核按钮和审核信息显示
- 周报审核弹窗（Dialog）

修改的内容：
- 周报提交成功提示从"已提交，等待区域负责人审核"改为"已提交"
- 简化周报卡片显示，移除审核状态和审核信息

### 2. 创建周报管理页面

#### 新增文件

**`src/pages/WeeklyReportManagement.tsx`**

功能特性：
1. **统计卡片**
   - 总周报数
   - 本周已提交数
   - 待查看数

2. **筛选功能**
   - 搜索医院或提交人
   - 按周次筛选（支持选择本周或历史周次）
   - 按状态筛选

3. **周报列表**
   - 表格形式展示所有周报
   - 显示医院名称、周次、提交人、提交时间、状态
   - 支持查看周报详情

4. **查看详情**
   - 弹窗显示周报完整内容
   - 显示提交人、提交时间、周次等信息

5. **导出功能**
   - 支持导出周报数据（待实现）

#### 路由配置

**`src/App.tsx`**

添加路由：
```typescript
<Route
  path="/weekly-reports"
  element={
    <ProtectedRoute requiredRoles={['admin', 'manager']}>
      <WeeklyReportManagement />
    </ProtectedRoute>
  }
/>
```

权限：仅 admin 和 manager 角色可访问

#### 菜单配置

**`src/components/layout/Sidebar.tsx`**

添加菜单项：
```typescript
{ title: "周报管理", url: "/weekly-reports", icon: FileText }
```

位置：在"医院运营管理"和"工时管理"之间

#### 权限配置

**`src/utils/rolePermissions.ts`**

更新默认权限：
```typescript
export const DEFAULT_ROLE_PERMISSIONS: RolePermissions = {
  admin: ["/", "/operation-dashboard", "/projects", "/weekly-reports", "/time-statistics", "/faq", "/data-maintenance"],
  manager: ["/", "/operation-dashboard", "/projects", "/weekly-reports", "/time-statistics", "/faq"],
  csm: ["/", "/projects", "/time-statistics", "/faq"],
  faq_reviewer: ["/faq"],
};
```

**`src/features/admin/pages/RoleSettings.tsx`**

添加导航菜单选项：
```typescript
{ url: "/weekly-reports", label: "周报管理" }
```

## 功能对比

### 优化前

| 功能 | 状态 | 问题 |
|------|------|------|
| 周报提交 | ✅ 可用 | 提交后需要审核 |
| 周报审核 | ✅ 可用 | 不必要的流程 |
| 周报管理 | ❌ 缺失 | 无法统一查看 |
| 提交状态查看 | ❌ 缺失 | 管理者不知道谁提交了 |

### 优化后

| 功能 | 状态 | 说明 |
|------|------|------|
| 周报提交 | ✅ 可用 | 提交即完成，无需审核 |
| 周报审核 | ❌ 已移除 | 简化流程 |
| 周报管理 | ✅ 新增 | 统一管理入口 |
| 提交状态查看 | ✅ 新增 | 清晰展示所有医院周报 |

## 页面截图说明

### 周报管理页面布局

```
┌─────────────────────────────────────────────────────────┐
│ 周报管理                                                  │
│ 查看和管理所有医院的周报提交情况                            │
├─────────────────────────────────────────────────────────┤
│ [总周报数] [本周已提交] [待查看]                           │
├─────────────────────────────────────────────────────────┤
│ [搜索框] [周次筛选] [状态筛选] [导出按钮]                   │
├─────────────────────────────────────────────────────────┤
│ 医院 │ 周次 │ 提交人 │ 提交时间 │ 状态 │ 操作           │
│ ─────┼──────┼────────┼──────────┼──────┼────────        │
│ 上海 │ 第7周│ 张三   │ 2026-02-09│ 已提交│ [查看]       │
│ 北京 │ 第7周│ 李四   │ 2026-02-09│ 已提交│ [查看]       │
└─────────────────────────────────────────────────────────┘
```

## 数据流程

### 周报提交流程（优化后）

```
用户填写周报
    ↓
点击提交
    ↓
调用 API 保存
    ↓
显示"已提交"
    ↓
周报出现在管理页面
```

### 周报查看流程

```
管理者进入周报管理页面
    ↓
查看统计数据（本周提交情况）
    ↓
筛选/搜索周报
    ↓
点击"查看"按钮
    ↓
弹窗显示周报详情
```

## 技术实现

### 周报管理页面组件结构

```typescript
WeeklyReportManagement
├── 统计卡片区域
│   ├── 总周报数卡片
│   ├── 本周已提交卡片
│   └── 待查看卡片
├── 筛选操作区域
│   ├── 搜索框
│   ├── 周次选择器
│   ├── 状态选择器
│   └── 导出按钮
├── 周报列表表格
│   └── 周报行（医院、周次、提交人、时间、状态、操作）
└── 查看详情弹窗
    ├── 周报基本信息
    └── 周报内容
```

### 状态管理

```typescript
const [reports, setReports] = useState<WeeklyReportData[]>([]);
const [searchQuery, setSearchQuery] = useState("");
const [selectedWeek, setSelectedWeek] = useState<string>("all");
const [selectedStatus, setSelectedStatus] = useState<string>("all");
const [viewDialog, setViewDialog] = useState(false);
const [viewingReport, setViewingReport] = useState<WeeklyReportData | null>(null);
```

### 数据筛选逻辑

```typescript
const filteredReports = useMemo(() => {
  return reports.filter(r => {
    const matchSearch = r.hospitalName.includes(searchQuery) ||
                       r.authorName.includes(searchQuery);
    const matchWeek = selectedWeek === "all" ||
                     `${r.year}-W${r.weekNumber}` === selectedWeek;
    const matchStatus = selectedStatus === "all" ||
                       r.status === selectedStatus;
    return matchSearch && matchWeek && matchStatus;
  });
}, [reports, searchQuery, selectedWeek, selectedStatus]);
```

## 待完善功能

### 1. 数据源集成
当前使用模拟数据，需要：
- 连接后端 API 获取真实周报数据
- 实现周报数据的实时更新
- 添加加载状态和错误处理

### 2. 导出功能
- 实现 Excel 导出
- 支持按筛选条件导出
- 支持自定义导出字段

### 3. 统计功能增强
- 添加未提交医院列表
- 显示提交率趋势图
- 按区域统计提交情况

### 4. 提醒功能
- 周五提醒未提交周报的医院
- 管理者查看未提交列表
- 发送邮件或系统通知

## 验证结果

构建成功，无错误：
```bash
npm run build
✓ built in 3.08s
```

## 用户体验提升

1. **简化流程**
   - ✅ 移除不必要的审核环节
   - ✅ 周报提交即完成

2. **管理便捷**
   - ✅ 统一的周报管理入口
   - ✅ 清晰的提交状态展示
   - ✅ 灵活的筛选和搜索功能

3. **权限控制**
   - ✅ 仅 admin 和 manager 可访问周报管理
   - ✅ 所有角色可在项目详情中提交周报

## 相关文件

- [src/pages/WeeklyReportManagement.tsx](../src/pages/WeeklyReportManagement.tsx) - 新增周报管理页面
- [src/pages/ProjectDetail.tsx](../src/pages/ProjectDetail.tsx) - 移除审核功能
- [src/App.tsx](../src/App.tsx) - 添加路由
- [src/components/layout/Sidebar.tsx](../src/components/layout/Sidebar.tsx) - 添加菜单
- [src/utils/rolePermissions.ts](../src/utils/rolePermissions.ts) - 更新权限
- [src/features/admin/pages/RoleSettings.tsx](../src/features/admin/pages/RoleSettings.tsx) - 更新导航菜单
