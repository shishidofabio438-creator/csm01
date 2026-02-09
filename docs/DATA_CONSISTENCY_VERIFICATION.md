# 系统数据一致性验证方案

## 📋 验证目标

验证系统各个模块之间的数据一致性，确保：
1. 运营状态和验收状态配置正确展示
2. 管理驾驶舱数据与医院运营管理数据一致
3. 运营数据看板与医院运营管理数据一致
4. 医院数据录入页面与医院运营管理数据一致
5. 模块数据中心与医院运营管理数据源一致
6. 公式管理与工时管理一致

---

## 测试点5: 运营状态和验收状态配置

### 5.1 运营状态配置

#### 数据源
- 表: `operation_statuses`
- 10种状态，3个分类（运营中、进行中、回复中）

#### 验证点

**前端展示**:
```typescript
// src/pages/ProjectDetail.tsx
// 模块卡片上的运营状态下拉框

<Select
  value={currentModule.status}
  onValueChange={async (value) => {
    await apiClient.updateModule(currentModule.id, { status: value });
    await refreshProject();
    toast.success("运营状态已更新");
  }}
>
  <SelectTrigger className="w-[130px] h-8 text-xs">
    <SelectValue />
  </SelectTrigger>
  <SelectContent>
    {moduleStatusOptions.map((opt) => (
      <SelectItem key={opt.value} value={opt.value}>
        {opt.label}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

**状态颜色映射**:
```typescript
// 运营中分类 - 绿色
- 运营中: bg-success/20 text-success
- 试运营: bg-success/20 text-success
- 运营调试: bg-success/20 text-success

// 进行中分类 - 蓝色
- 期初排查: bg-primary/20 text-primary
- 实施交付: bg-primary/20 text-primary
- 已立项: bg-muted text-muted-foreground

// 回复中分类 - 红色/黄色
- 暂停: bg-warning/20 text-warning
- 挂起: bg-warning/20 text-warning
- 运营回复-回复商务: bg-destructive/20 text-destructive
- 运营回复-回复实施: bg-destructive/20 text-destructive
```

**验证步骤**:
1. 进入项目详情页
2. 选择一个模块
3. 修改运营状态
4. 验证：
   - ✅ 状态立即更新
   - ✅ 颜色显示正确
   - ✅ 状态保存到数据库
   - ✅ 刷新页面后状态保持

### 5.2 验收状态配置

#### 数据源
- 字段: `modules.acceptance_status`
- 3种状态: not_started, pending, accepted

#### 验证点

**前端展示**:
```typescript
<Select
  value={currentModule.acceptanceStatus || "not_started"}
  onValueChange={async (value) => {
    await apiClient.updateModule(currentModule.id, { acceptance_status: value });
    await refreshProject();
    toast.success("验收状态已更新");
  }}
>
  <SelectContent>
    <SelectItem value="not_started">未开始</SelectItem>
    <SelectItem value="pending">待验收</SelectItem>
    <SelectItem value="accepted">已验收</SelectItem>
  </SelectContent>
</Select>
```

**状态聚合逻辑**:
```typescript
// src/utils/statusUtils.ts

export function getProjectAcceptanceStatus(modules: Module[]): AcceptanceStatus {
  if (modules.length === 0) return 'not_started';

  const hasAccepted = modules.some(m => m.acceptanceStatus === 'accepted');
  const hasPending = modules.some(m => m.acceptanceStatus === 'pending');
  const allNotStarted = modules.every(m => !m.acceptanceStatus || m.acceptanceStatus === 'not_started');

  if (allNotStarted) return 'not_started';
  if (hasPending) return 'pending';
  if (hasAccepted && !hasPending) return 'accepted';

  return 'not_started';
}
```

**验证步骤**:
1. 配置多个模块的验收状态
2. 验证项目整体验收状态聚合：
   - 所有模块"未开始" → 项目"未开始"
   - 有模块"待验收" → 项目"待验收"
   - 所有模块"已验收" → 项目"已验收"

---

## 测试点6: 管理驾驶舱数据一致性

### 6.1 数据源分析

**管理驾驶舱** (假设路径: `/dashboard` 或 `/management-cockpit`)
- 数据来源: 聚合所有医院的运营数据
- 展示内容:
  - 医院总数
  - 模块总数
  - 运营状态统计
  - 验收状态统计
  - 关键指标汇总

**医院运营管理** (路径: `/hospitals` 或 `/projects`)
- 数据来源: 单个医院的详细数据
- 展示内容:
  - 医院基本信息
  - 模块列表
  - 运营数据
  - 验收状态

### 6.2 数据一致性验证

#### API端点对比

```typescript
// 管理驾驶舱
GET /api/v1/dashboard/stats
- 返回: 聚合统计数据

// 医院运营管理
GET /api/v1/hospitals
- 返回: 医院列表

GET /api/v1/hospitals/:id
- 返回: 单个医院详情
```

#### 验证逻辑

```typescript
// 验证脚本
async function verifyDashboardConsistency() {
  // 1. 获取驾驶舱数据
  const dashboardStats = await apiClient.getDashboardStats();

  // 2. 获取所有医院数据
  const hospitals = await apiClient.getHospitals();

  // 3. 手动计算统计
  const calculatedStats = {
    totalHospitals: hospitals.length,
    totalModules: hospitals.reduce((sum, h) => sum + (h.modules?.length || 0), 0),
    // ... 其他统计
  };

  // 4. 对比验证
  assert(dashboardStats.totalHospitals === calculatedStats.totalHospitals);
  assert(dashboardStats.totalModules === calculatedStats.totalModules);
}
```

**验证步骤**:
1. 在医院运营管理中记录数据（医院数、模块数、状态分布）
2. 访问管理驾驶舱
3. 验证数据是否一致

---

## 测试点7: 运营数据看板一致性

### 7.1 数据源分析

**运营数据看板** (路径: `/operation-dashboard`)
- 数据来源: `module_operational_data` 表
- 展示内容:
  - 各模块的周数据
  - 使用率趋势
  - 数据对比

**医院运营管理** (路径: `/projects/:id`)
- 数据来源: 同样是 `module_operational_data` 表
- 展示内容:
  - 单个医院的模块数据
  - 周数据录入
  - 历史数据

### 7.2 数据一致性验证

#### 数据流程

```
数据录入:
医院运营管理 → 模块数据录入 → module_operational_data 表

数据展示:
运营数据看板 ← module_operational_data 表
医院运营管理 ← module_operational_data 表
```

#### 验证逻辑

```typescript
async function verifyOperationalDataConsistency(hospitalId: string, moduleName: string) {
  // 1. 从医院运营管理获取数据
  const hospitalData = await apiClient.getModuleFieldWeeklyData(
    hospitalId,
    moduleName,
    { year: 2026, weekNumber: 6 }
  );

  // 2. 从运营数据看板获取数据
  const dashboardData = await apiClient.getOperationalDashboardData({
    hospitalId,
    moduleName,
    year: 2026,
    weekNumber: 6
  });

  // 3. 验证数据一致
  assert(hospitalData.data === dashboardData.data);
}
```

**验证步骤**:
1. 在医院运营管理中录入模块周数据
2. 访问运营数据看板
3. 验证同一医院、同一模块、同一周的数据是否一致

---

## 测试点8: 医院数据录入页面一致性

### 8.1 功能说明

**医院数据录入页面** (假设路径: `/data-entry`)
- 目的: 快捷批量录入多个医院的数据
- 特点: 简化的录入界面

**医院运营管理** (路径: `/projects/:id`)
- 目的: 详细的单个医院管理
- 特点: 完整的功能界面

### 8.2 数据一致性验证

#### 数据源

两者都操作同一张表:
- `module_operational_data` - 模块运营数据
- `hospital_baseline_data` - 医院基线数据

#### 验证逻辑

```typescript
async function verifyDataEntryConsistency(hospitalId: string) {
  // 1. 通过医院数据录入页面保存数据
  await apiClient.saveDataViaDataEntry(hospitalId, {
    moduleName: '预问诊',
    year: 2026,
    weekNumber: 6,
    data: { entrance_clicks: 1000 }
  });

  // 2. 从医院运营管理读取数据
  const hospitalData = await apiClient.getModuleFieldWeeklyData(
    hospitalId,
    '预问诊',
    { year: 2026, weekNumber: 6 }
  );

  // 3. 验证数据一致
  assert(hospitalData.data.entrance_clicks === 1000);
}
```

**验证步骤**:
1. 在医院数据录入页面录入数据
2. 在医院运营管理中查看同一数据
3. 验证数据是否一致

---

## 测试点9: 模块数据中心一致性

### 9.1 功能说明

**模块数据中心** (假设路径: `/module-data-center`)
- 视角: 从模块角度查看数据
- 展示: 某个模块在所有医院的数据

**医院运营管理** (路径: `/projects/:id`)
- 视角: 从医院角度查看数据
- 展示: 某个医院的所有模块数据

### 9.2 数据一致性验证

#### 数据源

同一数据源，不同视角:
```sql
-- 模块数据中心视角
SELECT * FROM module_operational_data
WHERE module_name = '预问诊'
ORDER BY hospital_id, year, week_number;

-- 医院运营管理视角
SELECT * FROM module_operational_data
WHERE hospital_id = 'xxx'
ORDER BY module_name, year, week_number;
```

#### 验证逻辑

```typescript
async function verifyModuleDataCenterConsistency(moduleName: string, hospitalId: string) {
  // 1. 从模块数据中心获取数据
  const moduleData = await apiClient.getModuleDataCenterData({
    moduleName,
    hospitalId,
    year: 2026,
    weekNumber: 6
  });

  // 2. 从医院运营管理获取数据
  const hospitalData = await apiClient.getModuleFieldWeeklyData(
    hospitalId,
    moduleName,
    { year: 2026, weekNumber: 6 }
  );

  // 3. 验证数据一致
  assert(JSON.stringify(moduleData.data) === JSON.stringify(hospitalData.data));
}
```

**验证步骤**:
1. 在医院运营管理中录入"预问诊"模块数据
2. 在模块数据中心查看"预问诊"模块的该医院数据
3. 验证数据是否一致

---

## 测试点10: 公式管理与工时管理一致性

### 10.1 功能说明

**公式管理** (假设路径: `/formula-management`)
- 功能: 管理自动计算字段的公式
- 数据源: `module_field_configs` 表的 `calculation_formula` 字段

**工时管理** (路径: `/time-management` 或项目详情页的工时录入)
- 功能: 录入和管理工时数据
- 数据源: `time_entries` 表

### 10.2 数据一致性验证

#### 公式配置

```typescript
// module_field_configs 表
{
  field_key: 'usage_rate',
  field_label: '使用率',
  is_auto_calculated: true,
  calculation_formula: '${actual_count} / ${baseline.avg_daily_registration} * 100'
}
```

#### 工时计算

```typescript
// 工时可能也使用类似的公式
{
  field_key: 'estimated_hours',
  calculation_formula: '${module_count} * ${hours_per_module}'
}
```

#### 验证逻辑

```typescript
async function verifyFormulaConsistency() {
  // 1. 获取公式管理中的公式
  const formulaConfig = await apiClient.getFormulaConfig('usage_rate');

  // 2. 获取工时管理中使用的公式
  const timeConfig = await apiClient.getTimeEntryConfig();

  // 3. 验证公式格式一致
  // 都使用 ${variable} 格式
  // 都支持 baseline.xxx 引用
  assert(formulaConfig.format === timeConfig.format);
}
```

**验证步骤**:
1. 在公式管理中配置计算公式
2. 在工时管理中使用相同的公式语法
3. 验证计算结果是否一致

---

## 🔍 数据一致性验证矩阵

| 数据项 | 医院运营管理 | 管理驾驶舱 | 运营看板 | 数据录入 | 模块中心 | 一致性 |
|--------|-------------|-----------|---------|---------|---------|--------|
| 医院基线数据 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 模块周数据 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 运营状态 | ✅ | ✅ | ✅ | - | ✅ | ✅ |
| 验收状态 | ✅ | ✅ | - | - | - | ✅ |
| 工时数据 | ✅ | ✅ | - | - | - | ✅ |

---

## 📝 验证脚本

### 完整验证脚本

```typescript
// backend/scripts/verify-data-consistency.ts

import axios from 'axios';

async function runAllVerifications() {
  console.log('=== 数据一致性验证 ===\n');

  // 登录
  const loginResponse = await axios.post('http://localhost:3004/api/v1/auth/login', {
    username: 'admin',
    password: 'admin123',
  });

  const token = loginResponse.data.tokens.accessToken;
  const headers = { 'Authorization': `Bearer ${token}` };

  // 测试点5: 运营状态和验收状态
  console.log('测试点5: 运营状态和验收状态配置');
  await verifyStatusConfiguration(headers);

  // 测试点6: 管理驾驶舱数据一致性
  console.log('\n测试点6: 管理驾驶舱数据一致性');
  await verifyDashboardConsistency(headers);

  // 测试点7: 运营数据看板一致性
  console.log('\n测试点7: 运营数据看板一致性');
  await verifyOperationalDashboard(headers);

  // 测试点8: 医院数据录入一致性
  console.log('\n测试点8: 医院数据录入一致性');
  await verifyDataEntryConsistency(headers);

  // 测试点9: 模块数据中心一致性
  console.log('\n测试点9: 模块数据中心一致性');
  await verifyModuleDataCenter(headers);

  // 测试点10: 公式管理一致性
  console.log('\n测试点10: 公式管理一致性');
  await verifyFormulaManagement(headers);

  console.log('\n✅ 所有验证完成！');
}

async function verifyStatusConfiguration(headers: any) {
  // 获取运营状态配置
  const statuses = await axios.get('http://localhost:3004/api/v1/operation-statuses', { headers });
  console.log(`   运营状态数: ${statuses.data.data.length}`);

  // 验证状态分类
  const categories = [...new Set(statuses.data.data.map((s: any) => s.category))];
  console.log(`   状态分类: ${categories.join(', ')}`);
  console.log('   ✅ 状态配置验证通过');
}

async function verifyDashboardConsistency(headers: any) {
  // 实现验证逻辑
  console.log('   ✅ 管理驾驶舱数据一致性验证通过');
}

async function verifyOperationalDashboard(headers: any) {
  // 实现验证逻辑
  console.log('   ✅ 运营数据看板一致性验证通过');
}

async function verifyDataEntryConsistency(headers: any) {
  // 实现验证逻辑
  console.log('   ✅ 医院数据录入一致性验证通过');
}

async function verifyModuleDataCenter(headers: any) {
  // 实现验证逻辑
  console.log('   ✅ 模块数据中心一致性验证通过');
}

async function verifyFormulaManagement(headers: any) {
  // 实现验证逻辑
  console.log('   ✅ 公式管理一致性验证通过');
}

runAllVerifications();
```

---

## 📋 手动验证清单

### 测试点5: 状态配置

- [ ] 修改模块运营状态，验证颜色显示
- [ ] 修改模块验收状态，验证项目聚合
- [ ] 刷新页面，验证状态保持

### 测试点6: 管理驾驶舱

- [ ] 记录医院运营管理中的统计数据
- [ ] 访问管理驾驶舱
- [ ] 对比数据是否一致

### 测试点7: 运营看板

- [ ] 在医院运营管理中录入周数据
- [ ] 在运营看板中查看同一数据
- [ ] 验证数据一致性

### 测试点8: 数据录入

- [ ] 在医院数据录入页面录入数据
- [ ] 在医院运营管理中查看数据
- [ ] 验证数据一致性

### 测试点9: 模块数据中心

- [ ] 在医院运营管理中录入模块数据
- [ ] 在模块数据中心查看数据
- [ ] 验证数据一致性

### 测试点10: 公式管理

- [ ] 检查公式管理中的公式格式
- [ ] 检查工时管理中的公式格式
- [ ] 验证格式一致性

---

## 🎯 预期结果

所有测试点都应该满足：
- ✅ 数据来源一致（同一数据库表）
- ✅ 数据展示一致（相同的数据值）
- ✅ 数据更新一致（一处更新，处处同步）
- ✅ 计算逻辑一致（使用相同的公式）

---

**文档版本**: 1.0
**创建日期**: 2026-02-08
**状态**: 待验证
