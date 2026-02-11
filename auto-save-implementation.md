# 自动保存草稿功能实现总结

## 实现范围

### ✅ 已实现自动保存的页面

1. **数据初始化页面** (ProjectDetail.tsx)
   - 位置: 项目详情 → 模块明细 → 数据初始化
   - 草稿键: `baseline_draft_${hospitalId}`
   - 功能: 医院基线数据的自动保存

2. **模块数据录入页面** (DynamicModuleForm.tsx)
   - 位置: 项目详情 → 模块明细 → 各个模块 → 周数据录入
   - 草稿键: `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`
   - 功能: 各模块周数据的自动保存

## 功能特性

### 1. 自动保存机制
- **防抖延迟**: 1秒防抖，避免频繁写入
- **智能保存**: 只保存有值的字段（非空、非undefined、非null）
- **实时更新**: 每次输入变化后自动触发保存

### 2. 草稿恢复
- **自动检测**: 页面加载时自动检测是否有草稿
- **合并策略**: 草稿数据优先于服务器数据
- **提示用户**: 恢复草稿时显示提示信息

### 3. 草稿清理
- **保存后清除**: 成功保存数据后自动清除草稿
- **手动清除**: 提供"清除草稿"按钮
- **重新加载**: 清除草稿后重新加载服务器数据

### 4. 用户提示
- **提示文本**: "💾 数据会自动保存为草稿，切换页面不会丢失"
- **恢复提示**: "已恢复未保存的草稿数据"
- **清除确认**: "草稿已清除"

## 技术实现

### 数据初始化页面 (ProjectDetail.tsx)

```typescript
// 1. 加载数据时恢复草稿
const loadBaselineData = async () => {
  const savedData = hospitalBaseline?.data || {};
  const draftKey = `baseline_draft_${id}`;
  const draftData = localStorage.getItem(draftKey);
  if (draftData) {
    const draft = JSON.parse(draftData);
    setBaselineData({ ...savedData, ...draft });
    toast.info("已恢复未保存的草稿数据");
  }
};

// 2. 自动保存草稿
useEffect(() => {
  const timer = setTimeout(() => {
    const draftKey = `baseline_draft_${id}`;
    const draftData = {};
    Object.entries(baselineData).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        draftData[key] = value;
      }
    });
    if (Object.keys(draftData).length > 0) {
      localStorage.setItem(draftKey, JSON.stringify(draftData));
    }
  }, 1000);
  return () => clearTimeout(timer);
}, [baselineData, id, showDataInit]);

// 3. 保存成功后清除草稿
const saveBaselineData = async () => {
  await apiClient.saveHospitalBaselineData(id, baselineData);
  const draftKey = `baseline_draft_${id}`;
  localStorage.removeItem(draftKey);
  toast.success("基线数据已保存");
};
```

### 模块数据录入页面 (DynamicModuleForm.tsx)

```typescript
// 1. 加载数据时恢复草稿
useEffect(() => {
  const savedData = result.data?.[0]?.data || {};
  const draftKey = `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`;
  const draftData = localStorage.getItem(draftKey);
  if (draftData) {
    const draft = JSON.parse(draftData);
    setFormData({ ...savedData, ...draft });
    toast.info("已恢复未保存的草稿数据");
  }
}, [hospitalId, moduleName, year, weekNumber]);

// 2. 自动保存草稿
useEffect(() => {
  const timer = setTimeout(() => {
    const draftKey = `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`;
    const draftData = {};
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        draftData[key] = value;
      }
    });
    if (Object.keys(draftData).length > 0) {
      localStorage.setItem(draftKey, JSON.stringify(draftData));
    }
  }, 1000);
  return () => clearTimeout(timer);
}, [formData, hospitalId, moduleName, year, weekNumber]);

// 3. 保存成功后清除草稿
const handleSave = async () => {
  await apiClient.saveModuleFieldWeeklyData(...);
  const draftKey = `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`;
  localStorage.removeItem(draftKey);
  toast.success('周数据保存成功');
};
```

## 草稿键命名规范

### 数据初始化
```
baseline_draft_${hospitalId}
```
- 示例: `baseline_draft_4b617b1b-4de4-4c91-a9c0-bd94f566eae4`

### 模块数据录入
```
module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}
```
- 示例: `module_draft_4b617b1b-4de4-4c91-a9c0-bd94f566eae4_住院病历质控_2026_6`

## 用户体验

### 使用场景
1. ✅ 用户填写数据时突然需要切换页面查看其他信息
2. ✅ 用户填写到一半需要暂时离开
3. ✅ 浏览器意外关闭或刷新
4. ✅ 用户想要分多次填写数据

### 操作流程
1. 用户开始填写数据
2. 系统自动保存草稿（1秒防抖）
3. 用户切换页面或关闭浏览器
4. 用户返回页面时自动恢复草稿
5. 用户完成填写并保存，草稿自动清除

### 注意事项
- ⚠️ 草稿存储在浏览器 localStorage 中，清除浏览器数据会丢失草稿
- ⚠️ 不同浏览器的草稿不共享
- ⚠️ 草稿不会自动过期，需要手动清除或保存后自动清除

## 测试建议

1. **基本功能测试**
   - 填写数据后切换页面，返回时检查是否恢复
   - 填写数据后刷新页面，检查是否恢复
   - 保存数据后检查草稿是否清除

2. **边界情况测试**
   - 只填写部分字段
   - 填写后清空某些字段
   - 多次切换不同模块

3. **性能测试**
   - 快速输入多个字段
   - 检查是否有性能问题
   - 检查 localStorage 大小

## 未来优化建议

1. **草稿过期机制**: 添加时间戳，自动清除过期草稿
2. **草稿列表**: 显示所有未保存的草稿
3. **草稿对比**: 显示草稿与服务器数据的差异
4. **云端草稿**: 将草稿保存到服务器，支持跨设备同步
