# 移除模块基线数据功能方案

## 📋 背景

### 当前问题

系统中存在两套基线数据：

1. **医院基线数据**（新实现）
   - 医院级别的基础运营数据
   - 47个字段，8个分类
   - 统一管理，数据不重复
   - 例如：`avg_daily_registration`（日均挂号量）、`avg_daily_outpatient`（日均门诊量）

2. **模块基线数据**（旧实现）
   - 模块级别的基线数据
   - 每个模块有独立的基线字段
   - 数据分散，存在重复
   - 例如：预问诊的`daily_registration`、分导诊的`daily_outpatient`

### 数据重复示例

| 医院基线数据 | 模块基线数据 | 说明 |
|-------------|-------------|------|
| avg_daily_registration | 预问诊: daily_registration | 日均挂号量重复 |
| avg_daily_outpatient | 分导诊: daily_outpatient | 日均门诊量重复 |
| avg_daily_outpatient | 门诊病历生成: daily_outpatient | 日均门诊量重复 |
| total_beds | 住院病历生成: daily_admission | 住院相关数据重复 |

---

## 🎯 改进方案

### 方案：移除模块基线数据功能

**描述**：
- 移除模块数据录入中的"基线数据"标签页
- 周数据录入直接使用医院基线数据进行自动计算
- 简化用户操作流程

**优势**：
- ✅ 消除数据重复
- ✅ 统一数据源
- ✅ 简化用户操作
- ✅ 降低维护成本

---

## 📝 实施步骤

### 第1步：修改 ModuleDataEntry 组件

**文件**: `src/components/projects/ModuleDataEntry.tsx`

**修改内容**:

1. **移除基线数据相关状态**
   ```typescript
   // 删除这些状态
   const [baselineData, setBaselineData] = useState<ModuleFieldData | null>(null);
   const [isInitialized, setIsInitialized] = useState(false);

   // 删除加载基线数据的函数
   const loadBaselineData = useCallback(async () => { ... }, []);
   ```

2. **移除基线数据标签页**
   ```typescript
   // 删除 TabsList 中的基线数据标签
   <TabsList className="grid w-full grid-cols-2"> {/* 从3列改为2列 */}
     {/* 删除基线数据 TabsTrigger */}
     <TabsTrigger value="weekly">
       <Calendar className="h-4 w-4 mr-2" />
       周数据录入
     </TabsTrigger>
     <TabsTrigger value="history">
       <TrendingUp className="h-4 w-4 mr-2" />
       历史数据
     </TabsTrigger>
   </TabsList>

   {/* 删除整个基线数据 TabsContent */}
   ```

3. **修改医院信息展示**
   ```typescript
   {preselectedHospital && hospitalName && (
     <Card className="p-4 bg-primary/5 border-primary/20">
       <div className="flex items-center gap-3">
         <span className="text-sm font-medium">当前医院:</span>
         <Badge variant="secondary" className="text-sm">{hospitalName}</Badge>
         {/* 删除初始化状态显示 */}
       </div>
     </Card>
   )}
   ```

4. **移除初始化提示**
   ```typescript
   // 删除周数据录入中的初始化提示
   {!isInitialized && (
     <div className="p-4 mb-4 bg-warning/10 border border-warning/30 rounded-lg">
       <p className="text-sm text-warning">
         请先完成基线数据初始化，部分自动计算字段需要基线数据作为参考。
       </p>
     </div>
   )}
   ```

### 第2步：修改 DynamicModuleForm 组件

**文件**: `src/components/modules/DynamicModuleForm.tsx`

**修改内容**:

1. **移除 baseline fieldType 支持**
   ```typescript
   // 修改 props 类型
   interface DynamicModuleFormProps {
     hospitalId: string;
     moduleName: string;
     fieldType: 'weekly'; // 移除 'baseline' 选项
     year?: number;
     weekNumber?: number;
     onSaved?: (data: ModuleFieldData) => void;
   }
   ```

2. **使用医院基线数据进行自动计算**
   ```typescript
   // 加载医院基线数据用于自动计算
   const [hospitalBaseline, setHospitalBaseline] = useState<Record<string, any>>({});

   useEffect(() => {
     const loadHospitalBaseline = async () => {
       try {
         const baseline = await apiClient.getHospitalBaselineData(hospitalId);
         setHospitalBaseline(baseline?.data || {});
       } catch (error) {
         console.error('Failed to load hospital baseline:', error);
       }
     };
     loadHospitalBaseline();
   }, [hospitalId]);
   ```

3. **修改自动计算逻辑**
   ```typescript
   // 使用医院基线数据进行计算
   const calculateAutoFields = (formData: Record<string, any>) => {
     const result = { ...formData };

     fieldConfigs.forEach(config => {
       if (config.isAutoCalculated && config.calculationFormula) {
         try {
           // 使用医院基线数据替换公式中的变量
           let formula = config.calculationFormula;

           // 替换医院基线数据变量（如 ${baseline.avg_daily_registration}）
           formula = formula.replace(/\$\{baseline\.(\w+)\}/g, (_, key) => {
             return hospitalBaseline[key] || 0;
           });

           // 替换表单数据变量（如 ${field_key}）
           formula = formula.replace(/\$\{(\w+)\}/g, (_, key) => {
             return formData[key] || 0;
           });

           // 计算结果
           result[config.fieldKey] = eval(formula);
         } catch (error) {
           console.error('Calculation error:', error);
         }
       }
     });

     return result;
   };
   ```

### 第3步：更新数据库迁移（可选）

如果需要清理旧的模块基线数据：

```sql
-- 删除模块基线字段配置
DELETE FROM module_field_configs WHERE field_type = 'baseline';

-- 删除模块基线数据（如果表存在）
-- DROP TABLE IF EXISTS module_field_data;
```

### 第4步：更新文档

更新以下文档：
- 用户使用手册
- API文档
- 数据字典

---

## 🔄 数据迁移

### 迁移策略

如果已有模块基线数据，需要迁移到医院基线数据：

```typescript
// 迁移脚本示例
async function migrateModuleBaselineToHospital() {
  // 1. 读取所有模块基线数据
  const moduleBaselines = await db('module_field_data')
    .where('field_type', 'baseline');

  // 2. 按医院分组
  const byHospital = groupBy(moduleBaselines, 'hospital_id');

  // 3. 合并到医院基线数据
  for (const [hospitalId, baselines] of Object.entries(byHospital)) {
    const hospitalData: Record<string, any> = {};

    // 映射字段
    baselines.forEach(baseline => {
      const data = baseline.data;
      if (data.daily_registration) {
        hospitalData.avg_daily_registration = data.daily_registration;
      }
      if (data.daily_outpatient) {
        hospitalData.avg_daily_outpatient = data.daily_outpatient;
      }
      // ... 其他字段映射
    });

    // 保存到医院基线数据
    await apiClient.saveHospitalBaselineData(hospitalId, hospitalData);
  }
}
```

---

## ✅ 验证清单

实施完成后需要验证：

- [ ] 模块数据录入页面只有2个标签页（周数据录入、历史数据）
- [ ] 移除了"基线数据"标签页
- [ ] 移除了初始化状态提示
- [ ] 周数据录入可以正常使用
- [ ] 自动计算字段使用医院基线数据
- [ ] 历史数据显示正常
- [ ] 没有报错或警告

---

## 📊 影响分析

### 用户体验改进

**改进前**:
```
1. 进入项目详情
2. 点击模块（如"预问诊"）
3. 点击"基线数据"标签
4. 填写模块基线数据（日均挂号量等）
5. 点击"周数据录入"标签
6. 填写周数据
```

**改进后**:
```
1. 进入项目详情
2. 点击"数据初始化"（一次性填写医院基线数据）
3. 点击模块（如"预问诊"）
4. 直接填写周数据（自动使用医院基线数据计算）
```

### 数据流程简化

**改进前**:
```
医院基线数据 (47个字段)
    ↓
模块基线数据 (每个模块独立)
    ↓
周数据录入 (使用模块基线数据)
```

**改进后**:
```
医院基线数据 (47个字段)
    ↓
周数据录入 (直接使用医院基线数据)
```

---

## 🎯 预期效果

1. **消除数据重复**
   - 不再需要在每个模块中重复填写相同的基线数据
   - 数据源统一，避免不一致

2. **简化用户操作**
   - 减少一个标签页
   - 减少重复填写
   - 降低学习成本

3. **降低维护成本**
   - 减少代码复杂度
   - 减少数据库表
   - 减少API端点

4. **提高数据质量**
   - 统一的数据源
   - 减少人为错误
   - 便于数据校验

---

## 📝 总结

**当前问题**:
- ❌ 医院基线数据和模块基线数据重复
- ❌ 用户需要在多个地方填写相同的数据
- ❌ 数据分散，难以管理

**改进方案**:
- ✅ 移除模块基线数据功能
- ✅ 统一使用医院基线数据
- ✅ 简化用户操作流程

**实施建议**:
- 立即实施，移除模块基线数据标签页
- 修改周数据录入逻辑，使用医院基线数据
- 更新相关文档

---

**最后更新**: 2026-02-08
**状态**: 待实施
