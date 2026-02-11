# 医院运营状态编辑功能优化

## 优化日期
2026-02-09

## 问题描述

在医院详情页（ProjectDetail.tsx）中，存在以下问题：

1. **运营状态可以编辑，但没有真正保存**
   - 编辑对话框中有运营状态选择器
   - `handleSaveStatus` 函数只显示 toast，没有调用 API 保存
   - 数据库 Hospital 表中没有 `operation_status` 字段

2. **运营状态是自动计算的**
   - `getAggregatedStatus` 函数根据模块状态实时计算医院运营状态
   - 每次渲染都重新计算：`const aggStatus = getAggregatedStatus(project.modules || [])`

3. **逻辑矛盾**
   - 用户可以在对话框中修改运营状态
   - 但关闭对话框后，状态会被重新计算覆盖
   - 用户的修改实际上没有任何效果

## 解决方案

采用**方案1：删除运营状态编辑功能**

### 理由
- 运营状态应该由模块状态自动计算，保持数据一致性
- 与验收状态的处理方式一致（验收状态也是自动计算的）
- 避免用户困惑（修改了但没效果）
- 减少代码复杂度

## 修改内容

### 1. 删除运营状态相关的状态变量
**文件**: `src/pages/ProjectDetail.tsx`

**删除**:
```typescript
const [operationStatus, setOperationStatus] = useState<string>(
  project?.operationStatus || "运营中"
);
```

**修改后**:
```typescript
// 医院信息编辑
const [editStatusDialog, setEditStatusDialog] = useState(false);
const [editRegion, setEditRegion] = useState(project?.region || "");
const [editManager, setEditManager] = useState(project?.manager.name || "");
```

### 2. 更新 useEffect，移除运营状态初始化
**删除**:
```typescript
setOperationStatus(project.operationStatus || "运营中");
```

### 3. 修改编辑对话框
**文件**: `src/pages/ProjectDetail.tsx:1548-1597`

**删除**:
- 运营状态选择器（Select 组件）
- 对话框描述从"修改区域、负责人和运营状态"改为"修改区域和负责人"

**添加**:
- 运营状态说明文字（与验收状态说明一起显示）

```typescript
<div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md space-y-2">
  <div>
    <p className="font-medium mb-1">💡 关于运营状态</p>
    <p>医院的运营状态由所有模块的运营状态自动计算。请在模块详情中修改各模块的运营状态。</p>
  </div>
  <div>
    <p className="font-medium mb-1">💡 关于验收状态</p>
    <p>医院的验收状态由所有模块的验收状态自动计算。请在模块详情中修改各模块的验收状态。</p>
  </div>
</div>
```

### 4. 修改运营状态显示
**文件**: `src/pages/ProjectDetail.tsx:860-871`

**修改前**:
```typescript
const statusConfig = moduleStatusOptions.find(s => s.value === operationStatus || s.label === operationStatus);
const colorClass = statusConfig?.color || "bg-muted text-muted-foreground";
return (
  <Badge variant="outline" className={cn("text-xs", colorClass)}>
    {operationStatus || "未设置"}
  </Badge>
);
```

**修改后**:
```typescript
const statusConfig = statusColorMap[aggStatus];
return (
  <Badge
    variant="outline"
    className={cn(
      "text-xs",
      statusConfig.bg,
      statusConfig.text
    )}
  >
    {aggStatus}
  </Badge>
);
```

### 5. 移除不必要的导入
**文件**: `src/pages/ProjectDetail.tsx:8`

**删除**:
```typescript
import { operationStatusOptions, type OperationStatus, regionOptions } from "@/data/masterData";
```

**修改后**:
```typescript
import { regionOptions } from "@/data/masterData";
```

## 运营状态计算逻辑

运营状态由 `getAggregatedStatus` 函数自动计算（`src/utils/statusUtils.ts:19-69`）：

### 计算规则
1. **运营中**: 所有模块都在运营中（运营中、试运营、运营调试、日常运营）
2. **部分运营中**: 部分模块在运营中
3. **驳回/异常**: 有模块处于驳回状态（运营回复-回复商务、运营回复-回复实施）
4. **运营暂停**: 有模块处于暂停或挂起状态
5. **运营排期**: 有模块处于排期状态（期初排查、实施交付、已立项）
6. **未运营**: 默认状态

### 数据流
```
模块状态 → getAggregatedStatus() → 医院运营状态（实时计算）
```

## 验证

构建成功，无错误：
```bash
npm run build
✓ built in 3.34s
```

## 影响范围

- ✅ 用户无法再手动编辑医院级别的运营状态
- ✅ 运营状态完全由模块状态自动计算
- ✅ 与验收状态的处理方式保持一致
- ✅ 减少了代码复杂度和潜在的数据不一致问题

## 用户指引

如需修改医院的运营状态，请：
1. 进入"模块明细"标签页
2. 点击具体模块的"编辑"按钮
3. 修改模块的运营状态
4. 医院的运营状态会自动重新计算

## 相关文档

- [数据录入页面对比分析](./data-entry-vs-project-detail-analysis.md)
- [页面对比分析](./page-comparison-analysis.md)
